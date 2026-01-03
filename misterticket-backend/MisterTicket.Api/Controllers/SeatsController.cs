using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MisterTicket.Api.Dtos;
using MisterTicket.Api.Models;
using MisterTicket.Api.Services;

namespace MisterTicket.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SeatsController : ControllerBase
    {
        private readonly SeatService _service;

        public SeatsController(SeatService service)
        {
            _service = service;
        }

        // GET api/seats - Récupérer tous les sièges
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<List<SeatDto>>> GetAll()
        {
            var data = await _service.GetAllSeatsAsync();
            return Ok(ConvertToDto(data)); // Conversion en DTO 
        }

        // GET api/seats/{id} - Récupérer un siège spécifique
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult<SeatDto>> GetById(int id)
        {
            var seat = await _service.GetSeatByIdAsync(id);

            if (seat == null)
            {
                return NotFound(new { message = "Siège non trouvé" });
            }

            return Ok(ConvertToDto(seat)); // Conversion en DTO 
        }

        // GET api/seats/venue/{venueId} - Récupérer tous les sièges d'une salle
        [HttpGet("venue/{venueId}")]
        [AllowAnonymous]
        public async Task<ActionResult<List<SeatDto>>> GetByVenue(int venueId)
        {
            var seats = await _service.GetSeatsByVenueIdAsync(venueId);
            return Ok(ConvertToDto(seats)); // Conversion en DTO 
        }

        // GET api/seats/event/{eventId} - Récupérer tous les sièges d'un événement
        [HttpGet("event/{eventId}")]
        [AllowAnonymous]
        public async Task<ActionResult<List<SeatDto>>> GetByEvent(int eventId)
        {
            var seats = await _service.GetSeatsByEventIdAsync(eventId);

            if (seats == null || seats.Count == 0)
            {
                return NotFound(new { message = "Aucun siège trouvé pour cet événement" });
            }

            return Ok(ConvertToDto(seats)); // Conversion en DTO 
        }

        // GET api/seats/venue/{venueId}/available - Récupérer les sièges disponibles d'une salle
        [HttpGet("venue/{venueId}/available")]
        [AllowAnonymous]
        public async Task<ActionResult<List<SeatDto>>> GetAvailableByVenue(int venueId)
        {
            var seats = await _service.GetAvailableSeatsByVenueIdAsync(venueId);
            return Ok(ConvertToDto(seats)); // Conversion en DTO 
        }

        // POST api/seats - Créer un siège (Admin uniquement)
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<SeatDto>> Create([FromBody] Seat seat)
        {
            await _service.AddSeatAsync(seat);

            // Recharger le siège pour obtenir toutes les données
            var createdSeat = await _service.GetSeatByIdAsync(seat.Id);

            if (createdSeat == null)
            {
                return BadRequest(new { message = "Erreur lors de la création du siège" });
            }

            return CreatedAtAction(nameof(GetById), new { id = seat.Id }, ConvertToDto(createdSeat));
        }

        // POST api/seats/generate - Générer plusieurs sièges automatiquement (Admin uniquement)
        [HttpPost("generate")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult> GenerateSeats([FromBody] GenerateSeatsRequest request)
        {
            // Validation des données
            if (request.Rows <= 0 || request.SeatsPerRow <= 0)
            {
                return BadRequest(new { message = "Nombre de rangées et sièges doit être > 0" });
            }

            if (request.Price < 0)
            {
                return BadRequest(new { message = "Le prix doit être >= 0" });
            }

            // Générer tous les sièges
            await _service.GenerateSeatsForVenueAsync(
                request.VenueId,
                request.Rows,
                request.SeatsPerRow,
                request.Price
            );

            var totalSeats = request.Rows * request.SeatsPerRow;

            return Ok(new
            {
                message = $"{totalSeats} sièges générés avec succès",
                venueId = request.VenueId,
                rows = request.Rows,
                seatsPerRow = request.SeatsPerRow,
                totalSeats = totalSeats
            });
        }

        // DELETE api/seats/{id} - Supprimer un siège (Admin uniquement)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult> Delete(int id)
        {
            var success = await _service.DeleteSeatAsync(id);

            if (!success)
            {
                return NotFound(new { message = "Siège non trouvé" });
            }

            return Ok(new { message = "Siège supprimé" });
        }

        // Convertir un Seat en SeatDto
        private SeatDto ConvertToDto(Seat seat)
        {
            return new SeatDto
            {
                Id = seat.Id,
                VenueId = seat.VenueId,
                Row = seat.Row,
                Number = seat.Number,
                Price = seat.Price,
                State = seat.State.ToString(),// Convertit l'enum en string (Free, Temp, Paid)
                Category = seat.Category.ToString()
            };
        }

        //  Convertir une liste de Seats en liste de SeatDto
        private List<SeatDto> ConvertToDto(List<Seat> seats)
        {
            return seats.Select(s => ConvertToDto(s)).ToList();
        }

        // DTO pour la génération de sièges
        public class GenerateSeatsRequest
        {
            public int VenueId { get; set; }
            public int Rows { get; set; }
            public int SeatsPerRow { get; set; }
            public decimal Price { get; set; }
        }
    }
}