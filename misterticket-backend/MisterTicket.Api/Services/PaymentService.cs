using MisterTicket.Api.Data;
using MisterTicket.Api.Models;
using MisterTicket.Api.Hubs;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;

namespace MisterTicket.Api.Services
{
    public class PaymentService
    {
        private readonly AppDbContext _context;
        private readonly IHubContext<ReservationHub> _hubContext;

        public PaymentService(AppDbContext context, IHubContext<ReservationHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        // Méthode pour traiter un paiement fictif
        public async Task<PaymentResult> ProcessFakePaymentAsync(int reservationId, string cardNumber)
        {
            // VALI1: Vérifier que le numéro de carte est valide 
            // On accepte uniquement les cartes qui commencent par 4 (Visa test)
            if (string.IsNullOrEmpty(cardNumber) || !cardNumber.StartsWith("4"))
            {
                return new PaymentResult
                {
                    Success = false,
                    Message = "Numéro de carte invalide. Utilisez une carte commençant par 4."
                };
            }

            // VALIDATION 2 : Vérifier que le numéro fait au moins 13 chiffres
            if (cardNumber.Length < 13)
            {
                return new PaymentResult
                {
                    Success = false,
                    Message = "Numéro de carte trop court."
                };
            }

            // Récupérer la réservation avec toutes ses relations
            var reservation = await _context.Reservations
                .Include(r => r.Seats)
                    .ThenInclude(rs => rs.Seat)
                .FirstOrDefaultAsync(r => r.Id == reservationId);

            // VALIDATION 3 : Vérifier que la réservation existe
            if (reservation == null)
            {
                return new PaymentResult
                {
                    Success = false,
                    Message = "Réservation introuvable."
                };
            }

            // VALIDATION 4 : Vérifier que la réservation n'est pas déjà payée
            if (reservation.IsPaid)
            {
                return new PaymentResult
                {
                    Success = false,
                    Message = "Cette réservation est déjà payée."
                };
            }

            // VALIDATION 5 : Vérifier que la réservation n'est pas expirée
            if (reservation.ExpireAt < DateTime.UtcNow)
            {
                return new PaymentResult
                {
                    Success = false,
                    Message = "Cette réservation a expiré."
                };
            }

            // TRAITEMENT DU PAIEMENT
            // Marquer la réservation comme payée
            reservation.IsPaid = true;

            // Calculer le montant total
            decimal totalAmount = 0;

            // Passer tous les sièges de l'état Temp à Paid
            foreach (var reservationSeat in reservation.Seats)
            {
                if (reservationSeat.Seat != null)
                {
                    // Changer l'état du siège
                    reservationSeat.Seat.State = SeatState.Paid;

                    // Ajouter au montant total
                    totalAmount += reservationSeat.UnitPrice;

                    // Envoyer notification SignalR en temps réel
                    // Notifier uniquement les clients qui regardent cet événement
                    await _hubContext.Clients.Group($"Event_{reservation.EventId}")
                        .SendAsync("SeatPaid", new
                        {
                            seatId = reservationSeat.Seat.Id,
                            venueId = reservationSeat.Seat.VenueId,
                            state = "Paid"
                        });
                }
            }

            // Sauvegarder tous les changements dans la base de données
            await _context.SaveChangesAsync();

            // Retourner le résultat du paiement
            return new PaymentResult
            {
                Success = true,
                Message = "Paiement effectué avec succès !",
                Amount = totalAmount,
                ReservationId = reservationId
            };
        }

        // Méthode pour vérifier si une réservation peut être payée
        public async Task<bool> CanPayReservationAsync(int reservationId)
        {
            var reservation = await _context.Reservations
                .FirstOrDefaultAsync(r => r.Id == reservationId);

            if (reservation == null)
            {
                return false;
            }

            // Vérifier que la réservation n'est pas payée et n'est pas expirée
            return !reservation.IsPaid && reservation.ExpireAt > DateTime.UtcNow;
        }
    }

    // Classe pour représenter le résultat d'un paiement
    public class PaymentResult
    {
        // Indique si le paiement a réussi
        public bool Success { get; set; }

        // Message de résultat (succès ou erreur)
        public string Message { get; set; } = string.Empty;

        // Montant payé (si succès)
        public decimal Amount { get; set; }

        // ID de la réservation (si succès)
        public int ReservationId { get; set; }
    }
}