namespace MisterTicket.Api.Dtos
{
    // DTO pour créer une réservation depuis le frontend
    public class CreateReservationDto
    {
        public int EventId { get; set; }
        public List<int> SeatIds { get; set; } = new List<int>();
        public string CustomerName { get; set; } = string.Empty;
    }
}