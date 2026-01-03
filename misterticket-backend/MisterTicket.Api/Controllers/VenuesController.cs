using Microsoft.AspNetCore.Mvc;
using MisterTicket.Api.Dtos;
using MisterTicket.Api.Models;
using MisterTicket.Api.Services;
using Microsoft.AspNetCore.Authorization;

namespace MisterTicket.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class VenuesController : ControllerBase
    {
        private readonly VenueService _service;

        public VenuesController(VenueService service)
        {
            _service = service;
        }

        // GET api/venues - Récupérer toutes les salles
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<List<VenueDto>>> GetAll()
        {
            var data = await _service.GetAllVenuesAsync();
            return Ok(ConvertToDto(data));
        }

        // GET api/venues/{id} - Récupérer une salle spécifique avec tous ses sièges
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult<VenueDto>> GetById(int id)
        {
            var venue = await _service.GetVenueByIdAsync(id);
            if (venue == null)
            {
                return NotFound(new { message = "Salle non trouvée" });
            }
            return Ok(ConvertToDto(venue));
        }

        // GET api/venues/{id}/stats - Statistiques d'une salle pour le dashboard admin/organisateur
        [HttpGet("{id}/stats")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult> GetStats(int id)
        {
            var stats = await _service.GetVenueWithStatsAsync(id);
            if (stats == null)
            {
                return NotFound(new { message = "Salle non trouvée" });
            }
            return Ok(stats);
        }

        // POST api/venues - Créer une salle avec zones tarifaires (Admin uniquement)
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<VenueDto>> Create([FromBody] CreateVenueDto dto)
        {
            // CORRECTION - Utiliser les nouveaux paramètres avec zones tarifaires
            var createdVenue = await _service.AddVenueAsync(
                dto.Name,
                dto.Rows,
                dto.SeatsPerRow,
                dto.DefaultPrice,      // CHANGÉ
                dto.PriceZones ?? new List<PriceZoneDto>()  // AJOUTÉ
            );

            // Recharger la salle pour obtenir tous les sièges générés
            var venueWithSeats = await _service.GetVenueByIdAsync(createdVenue.Id);

            if (venueWithSeats == null)
            {
                return BadRequest(new { message = "Erreur lors de la création de la salle" });
            }

            return CreatedAtAction(
                nameof(GetById),
                new { id = createdVenue.Id },
                ConvertToDto(venueWithSeats)
            );
        }

        // DELETE api/venues/{id} - Supprimer une salle (Admin uniquement)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult> Delete(int id)
        {
            var success = await _service.DeleteVenueAsync(id);
            if (!success)
            {
                return NotFound(new { message = "Salle non trouvée" });
            }
            return Ok(new { message = "Salle supprimée" });
        }

        // Convertir une Venue en VenueDto
        private VenueDto ConvertToDto(Venue venue)
        {
            return new VenueDto
            {
                Id = venue.Id,
                Name = venue.Name,
                Seats = venue.Seats.Select(s => new SeatDto
                {
                    Id = s.Id,
                    VenueId = s.VenueId,
                    Row = s.Row,
                    Number = s.Number,
                    Price = s.Price,
                    State = s.State.ToString(),
                    Category = s.Category.ToString()  // AJOUTÉ
                }).ToList(),
                TotalSeats = venue.Seats.Count,
                AvailableSeats = venue.Seats.Count(s => s.State == SeatState.Free)
            };
        }

        // Convertir une liste de Venues en liste de VenueDto
        private List<VenueDto> ConvertToDto(List<Venue> venues)
        {
            return venues.Select(v => ConvertToDto(v)).ToList();
        }
    }
}