namespace MisterTicket.Api.Dtos
{
    // DTO pour RENVOYER une réservation 
    public class ReservationDto
    {
        public int Id { get; set; }
        public int EventId { get; set; }
        public string EventTitle { get; set; } = ""; // Nom de l'événement
        public int UserId { get; set; }
        public string CustomerName { get; set; } = "";
        public DateTime ExpireAt { get; set; }
        public bool IsPaid { get; set; }

        public List<SeatInReservationDto> Seats { get; set; } = new();

        public decimal TotalPrice { get; set; }
    }

    // DTO pour les sièges DANS une réservation 
    public class SeatInReservationDto
    {
        public int SeatId { get; set; }
        public int Row { get; set; }
        public int Number { get; set; }
        public decimal UnitPrice { get; set; }
    }
}