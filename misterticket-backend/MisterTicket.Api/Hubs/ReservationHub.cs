using Microsoft.AspNetCore.SignalR;

namespace MisterTicket.Api.Hubs
{
    // Hub SignalR pour les notifications en temps réel
    public class ReservationHub : Hub
    {
        // Méthode appelée automatiquement quand un client se connecte
        public override async Task OnConnectedAsync()
        {
            await base.OnConnectedAsync();
            Console.WriteLine($"Client connecté : {Context.ConnectionId}");
        }

        // Méthode appelée automatiquement quand un client se déconnecte
        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            await base.OnDisconnectedAsync(exception);
            Console.WriteLine($"Client déconnecté : {Context.ConnectionId}");
        }

        // Méthode pour qu'un client rejoigne le "groupe" d'un événement spécifique
        public async Task JoinEventGroup(int eventId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"Event_{eventId}");
            Console.WriteLine($"Client {Context.ConnectionId} a rejoint l'événement {eventId}");
        }

        // Méthode pour qu'un client quitte le "groupe" d'un événement
        public async Task LeaveEventGroup(int eventId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"Event_{eventId}");
            Console.WriteLine($"Client {Context.ConnectionId} a quitté l'événement {eventId}");
        }
    }
}