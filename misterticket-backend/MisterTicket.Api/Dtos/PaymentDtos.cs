namespace MisterTicket.Api.Dtos
{
    // DTO pour recevoir les données de paiement depuis le frontend
    public class PaymentRequestDto
    {
        public int ReservationId { get; set; }
        public string CardNumber { get; set; } = string.Empty;
    }

    // DTO pour la réponse après traitement du paiement
    public class PaymentResponseDto
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public int ReservationId { get; set; }
    }

    // DTO pour vérifier si une réservation peut être payée
    public class CanPayResponseDto
    {
        public bool CanPay { get; set; }
        public bool IsPaid { get; set; }
        public DateTime ExpireAt { get; set; }
        public bool IsExpired { get; set; }
    }
}