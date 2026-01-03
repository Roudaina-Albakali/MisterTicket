using MisterTicket.Api.Data;
using MisterTicket.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace MisterTicket.Api.Services
{
    public class SeatService
    {
        private readonly AppDbContext _context;

        public SeatService(AppDbContext context)
        {
            _context = context;
        }

        public async Task AddSeatAsync(Seat seat)
        {
            await _context.Seats.AddAsync(seat);
            await _context.SaveChangesAsync();
        }

        public async Task<List<Seat>> GetAllSeatsAsync()
        {
            return await _context.Seats
                .Include(s => s.Venue)
                .ToListAsync();
        }

        public async Task<List<Seat>> GetSeatsByVenueIdAsync(int venueId)
        {
            return await _context.Seats
                .Where(s => s.VenueId == venueId)
                .OrderBy(s => s.Row)
                .ThenBy(s => s.Number)
                .ToListAsync();
        }

        public async Task<List<Seat>> GetSeatsByEventIdAsync(int eventId)
        {
            var eventEntity = await _context.Events
                .FirstOrDefaultAsync(e => e.Id == eventId);

            if (eventEntity == null)
            {
                return new List<Seat>();
            }

            return await _context.Seats
                .Where(s => s.VenueId == eventEntity.VenueId)
                .OrderBy(s => s.Row)
                .ThenBy(s => s.Number)
                .ToListAsync();
        }

        public async Task<List<Seat>> GetAvailableSeatsByVenueIdAsync(int venueId)
        {
            return await _context.Seats
                .Where(s => s.VenueId == venueId && s.State == SeatState.Free)
                .OrderBy(s => s.Row)
                .ThenBy(s => s.Number)
                .ToListAsync();
        }

        public async Task<Seat?> GetSeatByIdAsync(int id)
        {
            return await _context.Seats
                .Include(s => s.Venue)
                .FirstOrDefaultAsync(s => s.Id == id);
        }

        public async Task<bool> DeleteSeatAsync(int id)
        {
            var seat = await _context.Seats.FindAsync(id);
            if (seat == null)
            {
                return false;
            }

            _context.Seats.Remove(seat);
            await _context.SaveChangesAsync();
            return true;
        }

        //   Génère des sièges avec zones automatiques
        public async Task GenerateSeatsForVenueAsync(int venueId, int rows, int seatsPerRow, decimal basePrice)
        {
            var seats = new List<Seat>();

            for (int row = 1; row <= rows; row++)
            {
                // Déterminer la catégorie selon la rangée
                SeatCategory category;
                decimal price;

                if (row <= 2)
                {
                    // Rangées 1-2 = VIP
                    category = SeatCategory.VIP;
                    price = basePrice * 2; // Prix x2
                }
                else if (row <= 4)
                {
                    // Rangées 3-4 = Standard
                    category = SeatCategory.Standard;
                    price = basePrice * 1.5m; // Prix x1.5
                }
                else
                {
                    // Rangées 5+ = Economy
                    category = SeatCategory.Economy;
                    price = basePrice; // Prix de base
                }

                for (int number = 1; number <= seatsPerRow; number++)
                {
                    seats.Add(new Seat
                    {
                        VenueId = venueId,
                        Row = row,
                        Number = number,
                        Price = price,
                        State = SeatState.Free,
                        Category = category
                    });
                }
            }

            await _context.Seats.AddRangeAsync(seats);
            await _context.SaveChangesAsync();
        }
    }
}