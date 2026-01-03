namespace MisterTicket.Api.Dtos
{
    // DTO pour renvoyer une salle avec ses sièges (sans références circulaires)
    public class VenueDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public List<SeatDto> Seats { get; set; } = new List<SeatDto>();

        // Statistiques 
        public int TotalSeats { get; set; }
        public int AvailableSeats { get; set; }
    }

    // NOUVEAU - DTO pour définir une zone tarifaire lors de la création d'un stade
    public class PriceZoneDto
    {
        public string Category { get; set; } = "Standard"; // "VIP", "Standard", ou "Economy"
        public int StartRow { get; set; }  // Rangée de début (inclusive)
        public int EndRow { get; set; }    // Rangée de fin (inclusive)
        public decimal Price { get; set; } // Prix pour cette zone
    }

    // DTO pour créer une nouvelle salle avec zones tarifaires
    public class CreateVenueDto
    {
        public string Name { get; set; } = string.Empty;
        public int Rows { get; set; }
        public int SeatsPerRow { get; set; }

        // NOUVEAU - Liste des zones tarifaires (optionnel)
        // Si vide, tous les sièges auront le prix par défaut
        public List<PriceZoneDto> PriceZones { get; set; } = new List<PriceZoneDto>();

        // Prix par défaut si aucune zone n'est définie
        public decimal DefaultPrice { get; set; } = 25.00m;
    }
}