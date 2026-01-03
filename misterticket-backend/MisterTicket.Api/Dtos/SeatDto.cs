namespace MisterTicket.Api.Dtos
{
    // DTO pour renvoyer un siège 
    public class SeatDto
    {
        public int Id { get; set; }
        public int VenueId { get; set; }
        public int Row { get; set; }
        public int Number { get; set; }
        public decimal Price { get; set; }
        public string State { get; set; } = "Free"; // Free, Temp, Paid

        // Catégorie du siège pour les zones tarifaires
        public string Category { get; set; }  // "VIP", "Standard", ou "Economy"
    }
}