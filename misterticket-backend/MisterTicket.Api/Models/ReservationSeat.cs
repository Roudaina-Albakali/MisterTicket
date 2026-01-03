using System.Text.Json.Serialization;

namespace MisterTicket.Api.Models
{
    // Classe représentant la liaison entre une réservation et les sièges associés
    public class ReservationSeat
    {
        // Identifiant
        public int Id { get; set; }

        // Clé étrangère vers la réservation
        public int ReservationId { get; set; }

        // Réservation associée
        [JsonIgnore]
        public Reservation? Reservation { get; set; }

        // Clé étrangère vers le siège
        public int SeatId { get; set; }

        // Siège associé
        public Seat? Seat { get; set; }

        // Prix unitaire du siège à la réservation
        public decimal UnitPrice { get; set; }
    }
}
