using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using QRCoder;
using MisterTicket.Api.Data;
using MisterTicket.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace MisterTicket.Api.Services
{
    public class TicketService
    {
        private readonly AppDbContext _context;

        public TicketService(AppDbContext context)
        {
            _context = context;

            // Configuration QuestPDF 
            QuestPDF.Settings.License = LicenseType.Community;
        }

        // Méthode pour générer le billet PDF
        public async Task<byte[]> GenerateTicketPdfAsync(int reservationId)
        {
            // Récupérer la réservation avec toutes les infos
            var reservation = await _context.Reservations
                .Include(r => r.Event)
                .Include(r => r.User)
                .Include(r => r.Seats)
                    .ThenInclude(rs => rs.Seat)
                .FirstOrDefaultAsync(r => r.Id == reservationId);

            if (reservation == null)
            {
                throw new Exception("Réservation non trouvée");
            }

            if (!reservation.IsPaid)
            {
                throw new Exception("La réservation n'est pas payée");
            }

            // Générer le QR Code
            var qrCodeBytes = GenerateQRCode($"RESERVATION-{reservation.Id}");

            // Créer le document PDF
            var document = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(2, Unit.Centimetre);
                    page.PageColor(Colors.White);
                    page.DefaultTextStyle(x => x.FontSize(12));

                    // En-tête du billet
                    page.Header()
                        .Height(100)
                        .Background(Colors.Grey.Lighten3)
                        .Padding(20)
                        .Column(column =>
                        {
                            column.Item().Text("MisterTicket")
                                .FontSize(28)
                                .Bold()
                                .FontColor(Colors.Orange.Medium);

                            column.Item().Text("Billet Électronique")
                                .FontSize(16)
                                .FontColor(Colors.Grey.Darken2);
                        });

                    // Contenu principal
                    page.Content()
                        .PaddingVertical(20)
                        .Column(column =>
                        {
                            // Titre de l'événement
                            column.Item().PaddingBottom(10).Text(reservation.Event.Title)
                                .FontSize(24)
                                .Bold()
                                .FontColor(Colors.Blue.Darken2);

                            column.Item().PaddingBottom(20).LineHorizontal(2)
                                .LineColor(Colors.Orange.Medium);

                            // Informations de l'événement
                            column.Item().PaddingBottom(20).Row(row =>
                            {
                                row.RelativeItem().Column(col =>
                                {
                                    col.Item().Text("Date de l'événement")
                                        .FontSize(10)
                                        .FontColor(Colors.Grey.Medium);
                                    col.Item().Text(reservation.Event.Date.ToString("dddd dd MMMM yyyy à HH:mm"))
                                        .FontSize(14)
                                        .Bold();
                                });

                                row.RelativeItem().Column(col =>
                                {
                                    col.Item().Text("Numéro de réservation")
                                        .FontSize(10)
                                        .FontColor(Colors.Grey.Medium);
                                    col.Item().Text($"#{reservation.Id}")
                                        .FontSize(14)
                                        .Bold();
                                });
                            });

                            // Informations du client
                            column.Item().PaddingBottom(20).Column(col =>
                            {
                                col.Item().Text("Nom du client")
                                    .FontSize(10)
                                    .FontColor(Colors.Grey.Medium);
                                col.Item().Text(reservation.CustomerName)
                                    .FontSize(14)
                                    .Bold();
                            });

                            column.Item().PaddingBottom(10).LineHorizontal(1)
                                .LineColor(Colors.Grey.Lighten2);

                            // Tableau des sièges
                            column.Item().PaddingTop(10).Text("Sièges réservés")
                                .FontSize(16)
                                .Bold();

                            column.Item().PaddingTop(10).Table(table =>
                            {
                                // Définir les colonnes
                                table.ColumnsDefinition(columns =>
                                {
                                    columns.RelativeColumn(2);
                                    columns.RelativeColumn(1);
                                });

                                // En-tête du tableau
                                table.Header(header =>
                                {
                                    header.Cell().Background(Colors.Grey.Lighten3)
                                        .Padding(5).Text("Siège").Bold();
                                    header.Cell().Background(Colors.Grey.Lighten3)
                                        .Padding(5).Text("Prix").Bold();
                                });

                                // Lignes du tableau
                                foreach (var seat in reservation.Seats)
                                {
                                    table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2)
                                        .Padding(5).Text($"Rangée {seat.Seat.Row}, Siège {seat.Seat.Number}");
                                    table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten2)
                                        .Padding(5).Text($"{seat.UnitPrice:F2}€");
                                }

                                // Total
                                table.Cell().Background(Colors.Grey.Lighten3)
                                    .Padding(5).Text("TOTAL").Bold();
                                table.Cell().Background(Colors.Grey.Lighten3)
                                    .Padding(5).Text($"{reservation.Seats.Sum(s => s.UnitPrice):F2}€").Bold();
                            });

                            // QR Code
                            column.Item().PaddingTop(30).AlignCenter().Column(col =>
                            {
                                col.Item().Text("Scannez ce code à l'entrée")
                                    .FontSize(12)
                                    .FontColor(Colors.Grey.Medium);

                                col.Item().PaddingTop(10).Image(qrCodeBytes)
                                    .FitWidth();
                            });
                        });

                    // CORRECTION - Pied de page
                    page.Footer()
                        .AlignCenter()
                        .Text("Merci d'avoir choisi MisterTicket - Ce billet est personnel et non remboursable")
                        .FontSize(10)
                        .Italic()
                        .FontColor(Colors.Grey.Medium);
                });
            });

            // Générer le PDF en bytes
            return document.GeneratePdf();
        }

        // Méthode pour générer un QR Code
        private byte[] GenerateQRCode(string text)
        {
            using (var qrGenerator = new QRCodeGenerator())
            {
                var qrCodeData = qrGenerator.CreateQrCode(text, QRCodeGenerator.ECCLevel.Q);
                using (var qrCode = new PngByteQRCode(qrCodeData))
                {
                    return qrCode.GetGraphic(20);
                }
            }
        }
    }
}