using System.Text.Json.Serialization;

namespace MisterTicket.Api.Models
{
    // Enum pour représenter l'état du siège
    public enum SeatState
    {
        Free = 0,  // libre
        Temp = 1,  // temporairement réservé
        Paid = 2   // payé
    }

    // Enum pour les catégories de sièges (zones tarifaires)
    public enum SeatCategory
    {
        VIP = 0,      // Zone VIP - Prix le plus élevé
        Standard = 1, // Zone Standard - Prix moyen
        Economy = 2   // Zone Économique - Prix le plus bas
    }

    // Classe représentant un siège dans une salle
    public class Seat
    {
        // Identifiant du siège
        public int Id { get; set; }

        // Clé étrangère vers la salle (Venue)
        public int VenueId { get; set; }

        // Numéro de rangée
        public int Row { get; set; }

        // Numéro du siège dans la rangée
        public int Number { get; set; }

        // Prix du siège
        public decimal Price { get; set; }

        // État du siège (Libre, Temporairement réservé, Payé)
        public SeatState State { get; set; } = SeatState.Free;

        // NOUVEAU - Catégorie du siège (VIP / Standard / Economy)
        public SeatCategory Category { get; set; } = SeatCategory.Standard;

        // Navigation vers la salle - IGNORÉ DANS LE JSON
        [JsonIgnore]
        public Venue? Venue { get; set; }

        // Liste des réservations de ce siège - IGNORÉ DANS LE JSON
        [JsonIgnore]
        public ICollection<ReservationSeat> ReservationSeats { get; set; } = new List<ReservationSeat>();
    }
}