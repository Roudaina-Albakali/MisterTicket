using MisterTicket.Api.Data;
using MisterTicket.Api.Models;
using MisterTicket.Api.Hubs;  
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;  

namespace MisterTicket.Api.Services
{
    public class ReservationService
    {
        private readonly AppDbContext _context;
        private readonly IHubContext<ReservationHub> _hubContext;  

        public ReservationService(AppDbContext context, IHubContext<ReservationHub> hubContext)  
        {
            _context = context;
            _hubContext = hubContext;  
        }

        // Méthode pour ajouter une réservation 
        public async Task AddReservationAsync(Reservation reservation)
        {
            // je definit la date d'expiration (15 minutes par défaut)
            reservation.ExpireAt = DateTime.Now.AddMinutes(15);
            reservation.IsPaid = false; // pas encore payée

            // j'ajoute la réservation
            await _context.Reservations.AddAsync(reservation);

            // Pour chaque siège réservé je change son état à "Temp" temporaire
            foreach (var reservationSeat in reservation.Seats)
            {
                // je récupère le siège depuis la DB
                var seat = await _context.Seats
                    .Include(s => s.Venue)
                    .FirstOrDefaultAsync(s => s.Id == reservationSeat.SeatId);
                if (seat != null)
                {
                    // je passe le siège en état "Temp" (réservé temporairement)
                    seat.State = SeatState.Temp;

                    // je mémorise le prix au moment de la réservation
                    reservationSeat.UnitPrice = seat.Price;

                    // Notification SignalR en temps réel
                    await _hubContext.Clients.Group($"Event_{reservation.EventId}")
                        .SendAsync("SeatReserved", new
                        {
                        seatId = seat.Id,
                        venueId = seat.VenueId,
                        state = "Temp"
                        });
                }
            }

            // je sauvegarde tout 
            await _context.SaveChangesAsync();
        }

        // Méthode pour récupérer toutes les réservations 
        public async Task<List<Reservation>> GetAllReservationsAsync()
        {
            // On inclut les relations 
            return await _context.Reservations
                .Include(r => r.Event)           // je charge l'événement
                    .ThenInclude(e => e.Venue)   // et la salle de l'événement
                .Include(r => r.User)            // je charge l'utilisateur
                .Include(r => r.Seats)           // je charge les sièges réservés
                    .ThenInclude(rs => rs.Seat)  // et les détails de chaque siège
                .ToListAsync();
        }

        // Méthode pour récupérer UNE réservation par ID 
        public async Task<Reservation?> GetReservationByIdAsync(int id)
        {
            return await _context.Reservations
                .Include(r => r.Event)
                    .ThenInclude(e => e.Venue)
                .Include(r => r.User)
                .Include(r => r.Seats)
                    .ThenInclude(rs => rs.Seat)
                .FirstOrDefaultAsync(r => r.Id == id);
        }

        // Méthode pour récupérer les réservations d'un utilisateur
        public async Task<List<Reservation>> GetReservationsByUserIdAsync(int userId)
        {
            return await _context.Reservations
                .Include(r => r.Event)
                    .ThenInclude(e => e.Venue)
                .Include(r => r.Seats)
                    .ThenInclude(rs => rs.Seat)
                .Where(r => r.UserId == userId)
                .OrderByDescending(r => r.ExpireAt) // les plus récentes d'abord
                .ToListAsync();
        }

        // Méthode pour confirmer le paiement 
        public async Task<bool> ConfirmPaymentAsync(int reservationId)
        {
            // je récupère la réservation avec ses sièges
            var reservation = await _context.Reservations
                .Include(r => r.Seats)
                    .ThenInclude(rs => rs.Seat)
                .FirstOrDefaultAsync(r => r.Id == reservationId);

            if (reservation == null)
            {
                return false; // réservation pas trouvée
            }

            // je marque la réservation comme payée
            reservation.IsPaid = true;

            // je passe tous les sièges de "Temp" à "Paid"
            foreach (var reservationSeat in reservation.Seats)
            {
                if (reservationSeat.Seat != null)
                {
                    reservationSeat.Seat.State = SeatState.Paid;

                    // Notification SignalR en temps réel
                    await _hubContext.Clients.Group($"Event_{reservation.EventId}")
                        .SendAsync("SeatPaid", new
                        {
                        seatId = reservationSeat.Seat.Id,
                        venueId = reservationSeat.Seat.VenueId,
                        state = "Paid"
                        });
                }
            }

            // je sauvegarde
            await _context.SaveChangesAsync();
            return true;
        }

        // Méthode pour supprimer/annuler une réservation (libérer sièges)
        public async Task<bool> DeleteReservationAsync(int id)
        {
            // je récupère la réservation avec ses sièges
            var reservation = await _context.Reservations
                .Include(r => r.Seats)
                    .ThenInclude(rs => rs.Seat)
                .FirstOrDefaultAsync(r => r.Id == id);

            if (reservation == null)
            {
                return false; // pas trouvée
            }

            // Si la réservation n'est pas encore payée je libère les sièges
            if (!reservation.IsPaid)
            {
                foreach (var reservationSeat in reservation.Seats)
                {
                    if (reservationSeat.Seat != null)
                    {
                        // je remet le siège en état "Free" (libre)
                        reservationSeat.Seat.State = SeatState.Free;

                        // ← AJOUTÉ : Notification SignalR en temps réel
                        await _hubContext.Clients.Group($"Event_{reservation.EventId}")
                            .SendAsync("SeatReleased", new
                            {
                            seatId = reservationSeat.Seat.Id,
                            venueId = reservationSeat.Seat.VenueId,
                            state = "Free"
                            });
                    }
                }
            }

            // je supprime la réservation
            _context.Reservations.Remove(reservation);
            await _context.SaveChangesAsync();

            return true;
        }

        // Méthode pour libérer les réservations expirées 
        public async Task<int> ReleaseExpiredReservationsAsync()
        {
            // je récupère toutes les réservations expirées et non payées
            var expiredReservations = await _context.Reservations
                .Include(r => r.Seats)
                    .ThenInclude(rs => rs.Seat)
                .Where(r => !r.IsPaid && r.ExpireAt < DateTime.Now)
                .ToListAsync();

            int count = 0;

            // Pour chaque réservation expirée
            foreach (var reservation in expiredReservations)
            {
                // je libère les sièges
                foreach (var reservationSeat in reservation.Seats)
                {
                    if (reservationSeat.Seat != null)
                    {
                        // je remet le siège en état "Free"
                        reservationSeat.Seat.State = SeatState.Free;

                        // Notification SignalR en temps réel
                        await _hubContext.Clients.Group($"Event_{reservation.EventId}")
                            .SendAsync("SeatReleased", new

                            {
                            seatId = reservationSeat.Seat.Id,
                            venueId = reservationSeat.Seat.VenueId,
                            state = "Free"
                            });
                    }
                }

                // je supprime la réservation
                _context.Reservations.Remove(reservation);
                count++;
            }

            // je sauvegarde si on a libéré des réservations
            if (count > 0)
            {
                await _context.SaveChangesAsync();
            }

            return count; // je retourne le nombre de réservations libérées
        }
    }
}