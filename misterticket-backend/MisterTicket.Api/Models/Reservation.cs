using System.Text.Json.Serialization;

namespace MisterTicket.Api.Models
{
    public class Reservation
    {
        public int Id { get; set; }

        public int EventId { get; set; }

        [JsonIgnore]             // Ignoré dans le JSON envoyé par le client
        public Event? Event { get; set; }

        public int UserId { get; set; }

        [JsonIgnore]             // Ignoré dans le JSON envoyé par le client
        public User? User { get; set; }

        public string CustomerName { get; set; } = string.Empty;

        public DateTime ExpireAt { get; set; }

        public bool IsPaid { get; set; } = false;

        public ICollection<ReservationSeat> Seats { get; set; } = new List<ReservationSeat>();
    }
}
