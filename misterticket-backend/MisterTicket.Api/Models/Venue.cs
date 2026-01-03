using System.Text.Json.Serialization;

namespace MisterTicket.Api.Models
{
    // Classe représentant une salle ou un lieu
    public class Venue
    {
        // Identifiant unique de la salle
        public int Id { get; set; }

        // Nom de la salle 
        public string Name { get; set; } = string.Empty;

        // Liste des sièges de la salle 
        public ICollection<Seat> Seats { get; set; } = new List<Seat>();

        // Liste des événements dans cette salle 
        [JsonIgnore]
        public ICollection<Event> Events { get; set; } = new List<Event>();
    }
}