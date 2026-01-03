namespace MisterTicket.Api.Dtos
{
    // DTO simple pour renvoyer un événement (sans les détails des sièges)
    public class EventDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public int VenueId { get; set; }
        public string VenueName { get; set; } = string.Empty;
    }

    // DTO détaillé pour renvoyer un événement avec tous les sièges de la salle
    public class EventDetailDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public int VenueId { get; set; }
        public string VenueName { get; set; } = string.Empty;
        public List<SeatDto> Seats { get; set; } = new List<SeatDto>();
    }
}