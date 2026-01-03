using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MisterTicket.Api.Dtos;
using MisterTicket.Api.Services;
using System.Security.Claims;

namespace MisterTicket.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PaymentsController : ControllerBase
    {
        private readonly PaymentService _paymentService;
        private readonly ReservationService _reservationService;

        public PaymentsController(
            PaymentService paymentService,
            ReservationService reservationService)
        {
            _paymentService = paymentService;
            _reservationService = reservationService;
        }

        // POST api/payments - Traiter un paiement fictif
        [HttpPost]
        [Authorize]
        public async Task<ActionResult<PaymentResponseDto>> ProcessPayment([FromBody] PaymentRequestDto request)
        {
            // Validation des données reçues
            if (request == null)
            {
                return BadRequest(new { message = "Données invalides" });
            }

            if (request.ReservationId <= 0)
            {
                return BadRequest(new { message = "ID de réservation invalide" });
            }

            if (string.IsNullOrWhiteSpace(request.CardNumber))
            {
                return BadRequest(new { message = "Numéro de carte requis" });
            }

            // Récupérer l'ID de l'utilisateur connecté depuis le token JWT
            var userId = GetUserIdFromToken();
            if (userId == 0)
            {
                return Unauthorized(new { message = "Utilisateur non authentifié" });
            }

            // Récupérer la réservation pour vérifier qu'elle appartient à l'utilisateur
            var reservation = await _reservationService.GetReservationByIdAsync(request.ReservationId);

            if (reservation == null)
            {
                return NotFound(new { message = "Réservation introuvable" });
            }

            // Vérifier que la réservation appartient bien à l'utilisateur connecté
            if (reservation.UserId != userId)
            {
                return Forbid();
            }

            // Traiter le paiement via le service
            var result = await _paymentService.ProcessFakePaymentAsync(
                request.ReservationId,
                request.CardNumber
            );

            //  Retourner un PaymentResponseDto structuré
            return result.Success
                ? Ok(new PaymentResponseDto
                {
                    Success = true,
                    Message = result.Message,
                    Amount = result.Amount,
                    ReservationId = result.ReservationId
                })
                : BadRequest(new PaymentResponseDto
                {
                    Success = false,
                    Message = result.Message,
                    Amount = 0,
                    ReservationId = request.ReservationId
                });
        }

        // GET api/payments/can-pay/{reservationId} - Vérifier si une réservation peut être payée
        [HttpGet("can-pay/{reservationId}")]
        [Authorize]
        public async Task<ActionResult<CanPayResponseDto>> CanPay(int reservationId)
        {
            // Récupérer l'ID de l'utilisateur connecté
            var userId = GetUserIdFromToken();
            if (userId == 0)
            {
                return Unauthorized(new { message = "Utilisateur non authentifié" });
            }

            // Récupérer la réservation
            var reservation = await _reservationService.GetReservationByIdAsync(reservationId);

            if (reservation == null)
            {
                return NotFound(new { message = "Réservation introuvable" });
            }

            // Vérifier que la réservation appartient à l'utilisateur
            if (reservation.UserId != userId)
            {
                return Forbid();
            }

            // Vérifier si le paiement est possible
            var canPay = await _paymentService.CanPayReservationAsync(reservationId);

            return Ok(new CanPayResponseDto
            {
                CanPay = canPay,
                IsPaid = reservation.IsPaid,
                ExpireAt = reservation.ExpireAt,
                IsExpired = reservation.ExpireAt < DateTime.UtcNow
            });
        }

        // Récupérer l'ID de l'utilisateur depuis le token JWT
        // Méthode helper réutilisable pour éviter la duplication de code
        private int GetUserIdFromToken()
        {
            
            var claim = User.FindFirst("sub");

            // Si pas trouvé
            if (claim == null)
            {
                claim = User.FindFirst(ClaimTypes.NameIdentifier);
            }

            // Si toujours rien utilisateur non authentifié
            if (claim == null)
            {
                return 0;
            }

            // Convertir la valeur en int
            if (int.TryParse(claim.Value, out int userId))
            {
                return userId;
            }

           
            return 0;
        }
    }
}