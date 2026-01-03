namespace MisterTicket.Api.Models
{
    public class User
    {
        public int Id { get; set; }

        public string Name { get; set; } = string.Empty;

        public string Email { get; set; } = string.Empty;

        public string PasswordHash { get; set; } = string.Empty;

        // Rôle : "Admin", "Organisateur", "Client"
        public string Role { get; set; } = "Client";

        // Historique des réservations
        public List<Reservation> Reservations { get; set; } = new List<Reservation>();
    }
}
