using Microsoft.EntityFrameworkCore;
using MisterTicket.Api.Models;

namespace MisterTicket.Api.Data
{
   
    // Elle représente la base de données dans notre application.
    // Chaque propriété DbSet correspond à une table SQL.
  
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        // Les DbSet : chaque table de db
        public DbSet<Venue> Venues { get; set; }
        public DbSet<Seat> Seats { get; set; }
        public DbSet<Event> Events { get; set; }
        public DbSet<Reservation> Reservations { get; set; }
        public DbSet<ReservationSeat> ReservationSeats { get; set; }
        public DbSet<User> Users { get; set; }

        // Configuration du modèle (relations, types, clés étrangères…)
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Appel à la méthode de base (obligatoire)
            base.OnModelCreating(modelBuilder);

            // Prix sur 6 chiffres dont 2 décimales
            modelBuilder.Entity<Seat>()
                .Property(s => s.Price)
                .HasColumnType("decimal(6,2)");

            modelBuilder.Entity<ReservationSeat>()
                .Property(rs => rs.UnitPrice)
                .HasColumnType("decimal(6,2)");

            // Relation : Venue (1) -> (N) Seats
            modelBuilder.Entity<Venue>()
                .HasMany(v => v.Seats)
                .WithOne(s => s.Venue)
                .HasForeignKey(s => s.VenueId)
                .OnDelete(DeleteBehavior.Cascade);
            // Si on supprime une salle, ses sièges sont supprimés aussi.

            // Relation : Event (N) -> (1) Venue
            modelBuilder.Entity<Event>()
                .HasOne(e => e.Venue)
                .WithMany(v => v.Events)
                .HasForeignKey(e => e.VenueId)
                .OnDelete(DeleteBehavior.Restrict);
            // On ne peut pas supprimer une salle si un event existe encore.

            
            // Relation : Reservation (N) -> (1) Event
            modelBuilder.Entity<Reservation>()
                .HasOne(r => r.Event)
                .WithMany(e => e.Reservations)
                .HasForeignKey(r => r.EventId)
                .OnDelete(DeleteBehavior.Cascade);

            // Relation : ReservationSeat (N) -> (1) Reservation
            modelBuilder.Entity<ReservationSeat>()
                .HasOne(rs => rs.Reservation)
                .WithMany(r => r.Seats)
                .HasForeignKey(rs => rs.ReservationId)
                .OnDelete(DeleteBehavior.Cascade);

            // Relation : ReservationSeat (N) -> (1) Seat
            modelBuilder.Entity<ReservationSeat>()
                .HasOne(rs => rs.Seat)
                .WithMany(s => s.ReservationSeats)
                .HasForeignKey(rs => rs.SeatId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
