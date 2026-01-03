using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MisterTicket.Api.Dtos;
using MisterTicket.Api.Models;
using MisterTicket.Api.Services;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;

namespace MisterTicket.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReservationsController : ControllerBase
    {
        private readonly ReservationService _service;
        private readonly TicketService _ticketService; 

        //  Ajout du TicketService dans le constructeur
        public ReservationsController(ReservationService service, TicketService ticketService)
        {
            _service = service;
            _ticketService = ticketService;
        }

        // GET api/reservations - Récupérer toutes les réservations (Admin uniquement)
        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<List<ReservationDto>>> GetAll()
        {
            var data = await _service.GetAllReservationsAsync();
            return Ok(ConvertToDto(data));
        }

        // GET api/reservations/{id} - Récupérer une réservation spécifique
        [HttpGet("{id}")]
        [Authorize]
        public async Task<ActionResult<ReservationDto>> GetById(int id)
        {
            var reservation = await _service.GetReservationByIdAsync(id);

            if (reservation == null)
            {
                return NotFound(new { message = "Réservation non trouvée" });
            }

            // Vérification que l'utilisateur est le propriétaire ou un Admin
            var userId = GetUserIdFromToken();
            var userRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;

            if (reservation.UserId != userId && userRole != "Admin")
            {
                return Forbid();
            }

            return Ok(ConvertToDto(reservation));
        }

        // GET api/reservations/my - Récupérer l'historique des réservations de l'utilisateur connecté
        [HttpGet("my")]
        [Authorize]
        public async Task<ActionResult<List<ReservationDto>>> GetMyReservations()
        {
            var userId = GetUserIdFromToken();

            if (userId == 0)
            {
                return Unauthorized();
            }

            var reservations = await _service.GetReservationsByUserIdAsync(userId);
            return Ok(ConvertToDto(reservations));
        }

        // POST api/reservations - Créer une nouvelle réservation
        [HttpPost]
        [Authorize]
        public async Task<ActionResult<ReservationDto>> Create([FromBody] CreateReservationDto dto)
        {
            var userId = GetUserIdFromToken();

            if (userId == 0)
            {
                return Unauthorized();
            }

            // Créer l'objet Reservation à partir du DTO
            var reservation = new Reservation
            {
                EventId = dto.EventId,
                UserId = userId,
                CustomerName = dto.CustomerName,
                Seats = dto.SeatIds.Select(seatId => new ReservationSeat
                {
                    SeatId = seatId
                }).ToList()
            };

            // Enregistrer via le service
            await _service.AddReservationAsync(reservation);

            // Recharger la réservation complète
            var createdReservation = await _service.GetReservationByIdAsync(reservation.Id);

            if (createdReservation == null)
            {
                return BadRequest(new { message = "Erreur lors de la création de la réservation" });
            }

            return CreatedAtAction(
                nameof(GetById),
                new { id = createdReservation.Id },
                ConvertToDto(createdReservation)
            );
        }

        // POST api/reservations/{id}/confirm-payment - Confirmer le paiement d'une réservation
        [HttpPost("{id}/confirm-payment")]
        [Authorize]
        public async Task<ActionResult> ConfirmPayment(int id)
        {
            var reservation = await _service.GetReservationByIdAsync(id);

            if (reservation == null)
            {
                return NotFound(new { message = "Réservation non trouvée" });
            }

            var userId = GetUserIdFromToken();
            if (reservation.UserId != userId)
            {
                return Forbid();
            }

            var success = await _service.ConfirmPaymentAsync(id);

            if (!success)
            {
                return BadRequest(new { message = "Erreur lors de la confirmation du paiement" });
            }

            return Ok(new { message = "Paiement confirmé, sièges réservés définitivement" });
        }

        // DELETE api/reservations/{id} - Annuler une réservation
        [HttpDelete("{id}")]
        [Authorize]
        public async Task<ActionResult> Delete(int id)
        {
            var reservation = await _service.GetReservationByIdAsync(id);

            if (reservation == null)
            {
                return NotFound(new { message = "Réservation non trouvée" });
            }

            var userId = GetUserIdFromToken();
            if (reservation.UserId != userId)
            {
                return Forbid();
            }

            if (reservation.IsPaid)
            {
                return BadRequest(new { message = "Impossible d'annuler une réservation déjà payée" });
            }

            var success = await _service.DeleteReservationAsync(id);

            if (!success)
            {
                return BadRequest(new { message = "Erreur lors de l'annulation" });
            }

            return Ok(new { message = "Réservation annulée, sièges libérés" });
        }

        // GET api/reservations/{id}/ticket - Télécharger le billet PDF d'une réservation payée
        [HttpGet("{id}/ticket")]
        [Authorize]
        public async Task<IActionResult> DownloadTicket(int id)
        {
            try
            {
                // Récupérer l'ID de l'utilisateur depuis le token
                var userId = GetUserIdFromToken();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Utilisateur non authentifié" });
                }

                //  Utiliser _service au lieu de _reservationService
                var reservation = await _service.GetReservationByIdAsync(id);

                if (reservation == null)
                {
                    return NotFound(new { message = "Réservation introuvable" });
                }

                // Vérifier que la réservation appartient à l'utilisateur (ou que c'est un admin)
                if (reservation.UserId != userId && !User.IsInRole("Admin"))
                {
                    return Forbid();
                }

                // Vérifier que la réservation est payée
                if (!reservation.IsPaid)
                {
                    return BadRequest(new { message = "Cette réservation n'est pas encore payée" });
                }

                // Générer le PDF
                var pdfBytes = await _ticketService.GenerateTicketPdfAsync(id);

                // Retourner le fichier PDF
                return File(pdfBytes, "application/pdf", $"Billet-Reservation-{id}.pdf");
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Erreur lors de la génération du billet", error = ex.Message });
            }
        }

        // Convertir une Reservation en ReservationDto
        private ReservationDto ConvertToDto(Reservation reservation)
        {
            return new ReservationDto
            {
                Id = reservation.Id,
                EventId = reservation.EventId,
                EventTitle = reservation.Event?.Title ?? "",
                UserId = reservation.UserId,
                CustomerName = reservation.CustomerName,
                ExpireAt = reservation.ExpireAt,
                IsPaid = reservation.IsPaid,
                Seats = reservation.Seats.Select(rs => new SeatInReservationDto
                {
                    SeatId = rs.SeatId,
                    Row = rs.Seat?.Row ?? 0,
                    Number = rs.Seat?.Number ?? 0,
                    UnitPrice = rs.UnitPrice
                }).ToList(),
                TotalPrice = reservation.Seats.Sum(rs => rs.UnitPrice)
            };
        }

        // Convertir une liste de Reservations en liste de ReservationDto
        private List<ReservationDto> ConvertToDto(List<Reservation> reservations)
        {
            return reservations.Select(r => ConvertToDto(r)).ToList();
        }

        // Méthode helper pour récupérer l'userId depuis le token JWT
        private int GetUserIdFromToken()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier);

            if (claim == null)
            {
                claim = User.FindFirst(JwtRegisteredClaimNames.Sub);
            }

            if (claim == null)
            {
                return 0;
            }

            if (int.TryParse(claim.Value, out int userId))
            {
                return userId;
            }

            return 0;
        }
    }
}