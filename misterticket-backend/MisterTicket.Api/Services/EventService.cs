using MisterTicket.Api.Data;
using MisterTicket.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace MisterTicket.Api.Services
{
    public class EventService
    {
        private readonly AppDbContext _context;

        public EventService(AppDbContext context)
        {
            _context = context;
        }

        // Méthode pour ajouter un événement 
        public async Task AddEventAsync(Event ev)
        {
            await _context.Events.AddAsync(ev);
            await _context.SaveChangesAsync();
        }

        // Méthode pour récupérer tous les événements 
        public async Task<List<Event>> GetAllEventsAsync()
        {
            // j' inclut la Venue (salle) pour chaque événement (cours EF Relations)
            return await _context.Events
                .Include(e => e.Venue)           // ← charge la salle
                    .ThenInclude(v => v.Seats)   // ← et les sièges de la salle
                .OrderBy(e => e.Date)            // ← tri par date
                .ToListAsync();
        }

        // Méthode pour récupérer UN événement par ID 
        public async Task<Event?> GetEventByIdAsync(int id)
        {
            return await _context.Events
                .Include(e => e.Venue)
                    .ThenInclude(v => v.Seats)
                .Include(e => e.Reservations)    // charge aussi les réservations
                    .ThenInclude(r => r.User)    //  et les utilisateurs
                .FirstOrDefaultAsync(e => e.Id == id);
        }

        // Méthode pour récupérer les événements à venir
        public async Task<List<Event>> GetUpcomingEventsAsync()
        {
            // On filtre les événements futurs 
            return await _context.Events
                .Include(e => e.Venue)
                .Where(e => e.Date >= DateTime.UtcNow) // événements futurs uniquement
                .OrderBy(e => e.Date)                  // tri par date
                .ToListAsync();
        }

        // Méthode pour modifier un événement
        public async Task<bool> UpdateEventAsync(Event updatedEvent)
        {
            var existing = await _context.Events.FindAsync(updatedEvent.Id);

            if (existing == null)
            {
                return false; // événement pas trouvé
            }

            // je met à jour les propriétés
            existing.Title = updatedEvent.Title;
            existing.Date = updatedEvent.Date;
            existing.VenueId = updatedEvent.VenueId;

            await _context.SaveChangesAsync();
            return true;
        }

        // Méthode pour supprimer un événement 
        public async Task<bool> DeleteEventAsync(int id)
        {
            var ev = await _context.Events.FindAsync(id);

            if (ev == null)
            {
                return false; // pas trouvé
            }

            _context.Events.Remove(ev);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}