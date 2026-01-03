using MisterTicket.Api.Data;
using MisterTicket.Api.Models;
using MisterTicket.Api.Dtos;
using Microsoft.EntityFrameworkCore;

namespace MisterTicket.Api.Services
{
    public class VenueService
    {
        private readonly AppDbContext _context;

        public VenueService(AppDbContext context)
        {
            _context = context;
        }

        // Méthode pour créer une nouvelle salle avec génération automatique des sièges
        public async Task<Venue> AddVenueAsync(string name, int rows, int seatsPerRow, decimal defaultPrice, List<PriceZoneDto> priceZones)
        {
            // Créer le venue
            var venue = new Venue
            {
                Name = name
            };

            await _context.Venues.AddAsync(venue);
            await _context.SaveChangesAsync(); // Sauvegarder pour obtenir l'ID

            // Générer les sièges automatiquement
            var seatService = new SeatService(_context);
            await seatService.GenerateSeatsForVenueAsync(
                venue.Id,
                rows,
                seatsPerRow,
                defaultPrice
            );

            return venue;
        }

        // Méthode pour récupérer toutes les salles avec leurs sièges
        public async Task<List<Venue>> GetAllVenuesAsync()
        {
            return await _context.Venues
                .Include(v => v.Seats)
                .ToListAsync();
        }

        // Méthode pour récupérer UNE salle par ID avec ses sièges
        public async Task<Venue?> GetVenueByIdAsync(int id)
        {
            return await _context.Venues
                .Include(v => v.Seats)
                .FirstOrDefaultAsync(v => v.Id == id);
        }

        // Méthode pour récupérer une salle avec statistiques détaillées
        // MODIFIE : Ajout du calcul des revenus pour le dashboard admin
        public async Task<object?> GetVenueWithStatsAsync(int id)
        {
            // Récupérer la salle avec tous ses sièges
            var venue = await _context.Venues
                .Include(v => v.Seats)
                .FirstOrDefaultAsync(v => v.Id == id);

            if (venue == null)
            {
                return null;
            }

            // Compter les sièges par état
            var totalSeats = venue.Seats.Count;
            var freeSeats = venue.Seats.Count(s => s.State == SeatState.Free);
            var tempSeats = venue.Seats.Count(s => s.State == SeatState.Temp);
            var paidSeats = venue.Seats.Count(s => s.State == SeatState.Paid);

            // NOUVEAU : Calculer les revenus actuels (sièges payés uniquement)
            var currentRevenue = venue.Seats
                .Where(s => s.State == SeatState.Paid)
                .Sum(s => s.Price);

            // NOUVEAU : Calculer les revenus potentiels (si tous les sièges étaient vendus)
            var potentialRevenue = venue.Seats.Sum(s => s.Price);

            // Retourner les statistiques complètes
            return new
            {
                Id = venue.Id,
                Name = venue.Name,
                TotalSeats = totalSeats,
                FreeSeats = freeSeats,
                TempSeats = tempSeats,
                PaidSeats = paidSeats,
                OccupancyRate = totalSeats > 0 ? (paidSeats * 100.0 / totalSeats) : 0,
                CurrentRevenue = currentRevenue,      // AJOUTE : Revenus actuels
                PotentialRevenue = potentialRevenue   // AJOUTE : Revenus potentiels
            };
        }

        // Méthode pour supprimer une salle
        public async Task<bool> DeleteVenueAsync(int id)
        {
            var venue = await _context.Venues.FindAsync(id);
            if (venue == null)
            {
                return false;
            }

            _context.Venues.Remove(venue);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}