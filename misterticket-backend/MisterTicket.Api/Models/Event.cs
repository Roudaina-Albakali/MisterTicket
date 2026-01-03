using System.Text.Json.Serialization;

namespace MisterTicket.Api.Models
{
    // Classe représentant un événement
    public class Event
    {
        // Identifiant de l'événement
        public int Id { get; set; }

        // Titre ou nom de l'événement
        public string Title { get; set; } = string.Empty;

        // Date et heure de l'événement
        public DateTime Date { get; set; }

        // Clé étrangère vers la salle
        public int VenueId { get; set; }

        // Lieu de l'événement
        public Venue? Venue { get; set; }

        // Liste des réservations liées à cet événement 
        [JsonIgnore]
        public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
    }
}