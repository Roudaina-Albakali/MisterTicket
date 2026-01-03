using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MisterTicket.Api.Dtos;
using MisterTicket.Api.Models;
using MisterTicket.Api.Services;
using MisterTicket.Api.Data;

namespace MisterTicket.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class EventsController : ControllerBase
    {
        private readonly EventService _service;
        private readonly AppDbContext _context;

        public EventsController(EventService service, AppDbContext context)
        {
            _service = service;
            _context = context;
        }

        // GET api/events - Récupérer tous les événements
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<List<EventDto>>> GetAll()
        {
            var events = await _service.GetAllEventsAsync();
            return Ok(ConvertToDto(events)); // Conversion en DTO 
        }

        // GET api/events/{id} - Récupérer un événement spécifique avec tous les détails
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult<EventDetailDto>> GetById(int id)
        {
            var ev = await _service.GetEventByIdAsync(id);
            if (ev == null)
            {
                return NotFound(new { message = "Événement non trouvé" });
            }
            return Ok(ConvertToDetailDto(ev)); // Conversion en DTO 
        }

        // GET api/events/upcoming - Récupérer les événements à venir avec tous les sièges
        [HttpGet("upcoming")]
        [AllowAnonymous]
        public async Task<ActionResult<List<EventDetailDto>>> GetUpcoming()
        {
            var upcomingEvents = await _context.Events
                .Include(e => e.Venue)           // Charge la Venue
                    .ThenInclude(v => v.Seats)   // Charge les Seats
                .Where(e => e.Date > DateTime.Now)
                .OrderBy(e => e.Date)
                .ToListAsync();

            return Ok(ConvertToDetailDto(upcomingEvents));
        }

        // POST api/events - Créer un événement (Admin uniquement)
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<EventDto>> Create([FromBody] Event newEvent)
        {
            if (newEvent == null)
            {
                return BadRequest(new { message = "Données invalides" });
            }

            await _service.AddEventAsync(newEvent);

            // Recharger l'événement pour obtenir toutes les données
            var createdEvent = await _service.GetEventByIdAsync(newEvent.Id);

            if (createdEvent == null)
            {
                return BadRequest(new { message = "Erreur lors de la création de l'événement" });
            }

            return CreatedAtAction(nameof(GetById), new { id = newEvent.Id }, ConvertToDto(createdEvent));
        }

        // PUT api/events/{id} - Modifier un événement (Admin uniquement)
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult> Update(int id, [FromBody] Event updatedEvent)
        {
            if (updatedEvent == null || id != updatedEvent.Id)
            {
                return BadRequest(new { message = "Données invalides" });
            }

            var success = await _service.UpdateEventAsync(updatedEvent);

            if (!success)
            {
                return NotFound(new { message = "Événement non trouvé" });
            }

            return Ok(new { message = "Événement mis à jour" });
        }

        // DELETE api/events/{id} - Supprimer un événement (Admin uniquement)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult> Delete(int id)
        {
            var success = await _service.DeleteEventAsync(id);

            if (!success)
            {
                return NotFound(new { message = "Événement non trouvé" });
            }

            return Ok(new { message = "Événement supprimé" });
        }

        //  Convertir un Event en EventDto (sans les sièges)
        private EventDto ConvertToDto(Event ev)
        {
            return new EventDto
            {
                Id = ev.Id,
                Title = ev.Title,
                Date = ev.Date,
                VenueId = ev.VenueId,
                VenueName = ev.Venue?.Name ?? string.Empty
            };
        }

        //  Convertir une liste d'Events en liste de EventDto
        private List<EventDto> ConvertToDto(List<Event> events)
        {
            return events.Select(e => ConvertToDto(e)).ToList();
        }

        //  Convertir un Event en EventDetailDto (avec tous les sièges)
        private EventDetailDto ConvertToDetailDto(Event ev)
        {
            return new EventDetailDto
            {
                Id = ev.Id,
                Title = ev.Title,
                Date = ev.Date,
                VenueId = ev.VenueId,
                VenueName = ev.Venue?.Name ?? string.Empty,
                Seats = ev.Venue?.Seats.Select(s => new SeatDto
                {
                    Id = s.Id,
                    VenueId = s.VenueId,
                    Row = s.Row,
                    Number = s.Number,
                    Price = s.Price,
                    State = s.State.ToString(),
                    Category = s.Category.ToString()
                }).ToList() ?? new List<SeatDto>()
            };
        }

        // Convertir une liste d'Events en liste de EventDetailDto
        private List<EventDetailDto> ConvertToDetailDto(List<Event> events)
        {
            return events.Select(e => ConvertToDetailDto(e)).ToList();
        }
    }
}