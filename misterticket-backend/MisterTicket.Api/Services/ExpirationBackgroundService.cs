using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace MisterTicket.Api.Services
{
    // Service en arrière-plan qui s'exécute toutes les X secondes
    public class ExpirationBackgroundService : BackgroundService
    {
        private readonly ILogger<ExpirationBackgroundService> _logger;
        private readonly IServiceProvider _serviceProvider;

        public ExpirationBackgroundService(
            ILogger<ExpirationBackgroundService> logger,
            IServiceProvider serviceProvider)
        {
            _logger = logger;
            _serviceProvider = serviceProvider;
        }

        // Méthode principale qui s'exécute en boucle 
        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Service d'expiration des réservations démarré");

            // Boucle infinie tant que l'application tourne
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    // j'appelle la méthode qui libère les réservations expirées
                    await CheckAndReleaseExpiredReservations();

                    // j' attend 30 secondes avant de vérifier à nouveau
                    // (c Task.Delay ne bloque pas le thread)
                    await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Erreur lors de la vérification des réservations expirées");

                    // En cas d'erreur, on attend quand même avant de réessayer
                    await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken);
                }
            }

            _logger.LogInformation("Service d'expiration des réservations arrêté");
        }

        // Méthode qui vérifie et libère les réservations expirées
        private async Task CheckAndReleaseExpiredReservations()
        {
            // je crée un scope pour avoir accès au DbContext
            // (car BackgroundService est un Singleton, mais DbContext est Scoped)
            using (var scope = _serviceProvider.CreateScope())
            {
                // je récupère le ReservationService depuis le scope
                var reservationService = scope.ServiceProvider
                    .GetRequiredService<ReservationService>();

                // j' appelle la méthode qui libère les réservations expirées
                var count = await reservationService.ReleaseExpiredReservationsAsync();

                // je log le résultat seulement si des réservations ont été libérées
                if (count > 0)
                {
                    _logger.LogInformation($"{count} réservation(s) expirée(s) libérée(s)");
                }
            }
        }
    }
}