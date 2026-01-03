import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { reservationService } from "../../services/api";

function MyReservations() {
  const navigate = useNavigate();

  // États
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null); // AJOUT - ID du billet en cours de téléchargement

  // Charger les réservations au montage
  useEffect(() => {
    loadReservations();
  }, []);

  // Fonction pour charger les réservations
  const loadReservations = async () => {
    try {
      setLoading(true);
      const data = await reservationService.getMy();
      console.log("Réservations reçues:", data);
      setReservations(data);
    } catch (err) {
      console.error("Erreur chargement réservations:", err);
      setError("Impossible de charger vos réservations");
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour annuler une réservation
  const handleCancel = async (reservationId) => {
    if (!window.confirm("Voulez-vous vraiment annuler cette réservation ?")) {
      return;
    }

    try {
      await reservationService.cancel(reservationId);
      alert("Réservation annulée avec succès");

      // Recharger la liste
      loadReservations();
    } catch (err) {
      console.error("Erreur annulation:", err);
      alert("Impossible d'annuler cette réservation");
    }
  };

  const handleDownloadTicket = async (reservationId) => {
    try {
      setDownloadingId(reservationId);
      await reservationService.downloadTicket(reservationId);
      alert("Billet téléchargé avec succès !"); // AJOUTÉ
    } catch (err) {
      console.error("Erreur téléchargement billet:", err);
      alert("Impossible de télécharger le billet. Veuillez réessayer.");
    } finally {
      setDownloadingId(null);
    }
  };

  // Fonction pour formater la date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Fonction pour vérifier si une réservation est expirée
  const isExpired = (reservation) => {
    return new Date(reservation.expireAt) < new Date() && !reservation.isPaid;
  };

  // Fonction pour obtenir le statut en texte
  const getStatus = (reservation) => {
    if (reservation.isPaid) {
      return { text: "Payée", color: "#22c55e" }; // CORRECTION - Vert pour payée
    }
    if (isExpired(reservation)) {
      return { text: "Expirée", color: "#ef4444" };
    }
    return { text: "En attente de paiement", color: "#eab308" }; // CORRECTION - Jaune pour en attente
  };

  // Affichage pendant le chargement
  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Chargement de vos réservations...</div>
      </div>
    );
  }

  // Affichage si erreur
  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.errorCard}>
          <h2>Erreur</h2>
          <p>{error}</p>
          <button onClick={() => navigate("/events")} style={styles.button}>
            Retour aux événements
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* En-tête */}
      <div style={styles.header}>
        <button onClick={() => navigate("/events")} style={styles.backButton}>
          ← Retour aux événements
        </button>
        <h1 style={styles.title}>Mes réservations</h1>
        <p style={styles.subtitle}>
          {reservations.length} réservation(s) au total
        </p>
      </div>

      {/* Liste des réservations */}
      <div style={styles.content}>
        {reservations.length === 0 ? (
          <div style={styles.emptyState}>
            <p style={styles.emptyText}>Vous n'avez aucune réservation</p>
            <button
              onClick={() => navigate("/events")}
              style={styles.primaryButton}
            >
              Découvrir les événements
            </button>
          </div>
        ) : (
          reservations.map((reservation) => {
            const status = getStatus(reservation);
            const expired = isExpired(reservation);
            const isDownloading = downloadingId === reservation.id; // Vérifier si ce billet est en cours de téléchargement

            return (
              <div key={reservation.id} style={styles.card}>
                {/* En-tête de la carte */}
                <div style={styles.cardHeader}>
                  <div>
                    <h3 style={styles.eventTitle}>{reservation.eventTitle}</h3>
                    <p style={styles.reservationId}>
                      Réservation #{reservation.id}
                    </p>
                  </div>
                  <div
                    style={{
                      ...styles.statusBadge,
                      backgroundColor: status.color,
                    }}
                  >
                    {status.text}
                  </div>
                </div>

                {/* Détails de la réservation */}
                <div style={styles.cardBody}>
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Client :</span>
                    <span style={styles.value}>{reservation.customerName}</span>
                  </div>

                  {!reservation.isPaid && !expired && (
                    <div style={styles.infoRow}>
                      <span style={styles.label}>Expire le :</span>
                      <span style={styles.value}>
                        {formatDate(reservation.expireAt)}
                      </span>
                    </div>
                  )}

                  <div style={styles.divider}></div>

                  {/* Sièges */}
                  <h4 style={styles.seatsTitle}>Sièges réservés</h4>
                  <div style={styles.seatsList}>
                    {reservation.seats.map((seat, index) => (
                      <div key={index} style={styles.seatItem}>
                        <span>
                          Rangée {seat.row}, Siège {seat.number}
                        </span>
                        <span style={styles.price}>{seat.unitPrice}€</span>
                      </div>
                    ))}
                  </div>

                  {/* Total */}
                  <div style={styles.totalRow}>
                    <span style={styles.totalLabel}>Total :</span>
                    <span style={styles.totalAmount}>
                      {reservation.totalPrice}€
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div style={styles.cardFooter}>
                  {reservation.isPaid ? (
                    <button
                      onClick={() => handleDownloadTicket(reservation.id)}
                      disabled={isDownloading}
                      style={{
                        ...styles.downloadButton,
                        opacity: isDownloading ? 0.6 : 1,
                        cursor: isDownloading ? "not-allowed" : "pointer",
                      }}
                    >
                      {isDownloading
                        ? " Téléchargement..."
                        : " Télécharger le billet"}
                    </button>
                  ) : expired ? (
                    <button
                      onClick={() => handleCancel(reservation.id)}
                      style={styles.deleteButton}
                    >
                      Supprimer
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => navigate(`/payment/${reservation.id}`)}
                        style={styles.payButton}
                      >
                        Payer maintenant
                      </button>
                      <button
                        onClick={() => handleCancel(reservation.id)}
                        style={styles.cancelButton}
                      >
                        Annuler
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    backgroundColor: "#f5f5f5",
    padding: "20px",
  },
  content: {
    maxWidth: "900px",
    margin: "0 auto",
  },
  loading: {
    textAlign: "center",
    padding: "50px",
    fontSize: "18px",
  },
  errorCard: {
    backgroundColor: "white",
    padding: "40px",
    borderRadius: "8px",
    textAlign: "center",
    maxWidth: "400px",
    margin: "50px auto",
  },
  header: {
    textAlign: "center",
    marginBottom: "30px",
    maxWidth: "900px",
    margin: "0 auto 30px",
  },
  backButton: {
    padding: "10px 20px",
    backgroundColor: "white",
    color: "#333",
    border: "1px solid #ddd",
    borderRadius: "4px",
    fontSize: "14px",
    cursor: "pointer",
    marginBottom: "20px",
  },
  title: {
    fontSize: "32px",
    fontWeight: "bold",
    color: "#333",
    marginBottom: "8px",
  },
  subtitle: {
    fontSize: "16px",
    color: "#666",
  },
  emptyState: {
    backgroundColor: "white",
    padding: "60px 40px",
    borderRadius: "8px",
    textAlign: "center",
  },
  emptyText: {
    fontSize: "18px",
    color: "#666",
    marginBottom: "20px",
  },
  primaryButton: {
    padding: "12px 24px",
    backgroundColor: "#e4c425",
    color: "#000",
    border: "none",
    borderRadius: "4px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
  },
  card: {
    backgroundColor: "white",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    marginBottom: "20px",
    overflow: "hidden",
  },
  cardHeader: {
    padding: "20px",
    borderBottom: "1px solid #f0f0f0",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  eventTitle: {
    fontSize: "20px",
    fontWeight: "bold",
    color: "#333",
    marginBottom: "5px",
  },
  reservationId: {
    fontSize: "14px",
    color: "#999",
  },
  statusBadge: {
    padding: "6px 12px",
    borderRadius: "20px",
    color: "white",
    fontSize: "14px",
    fontWeight: "600",
  },
  cardBody: {
    padding: "20px",
  },
  infoRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "8px 0",
  },
  label: {
    color: "#666",
    fontWeight: "500",
  },
  value: {
    color: "#333",
    fontWeight: "600",
  },
  divider: {
    height: "1px",
    backgroundColor: "#e0e0e0",
    margin: "15px 0",
  },
  seatsTitle: {
    fontSize: "16px",
    fontWeight: "bold",
    color: "#333",
    marginBottom: "10px",
  },
  seatsList: {
    marginBottom: "15px",
  },
  seatItem: {
    display: "flex",
    justifyContent: "space-between",
    padding: "8px 0",
    color: "#333",
  },
  price: {
    fontWeight: "600",
    color: "#e4c425",
  },
  totalRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: "15px",
    borderTop: "2px solid #333",
  },
  totalLabel: {
    fontSize: "18px",
    fontWeight: "bold",
    color: "#333",
  },
  totalAmount: {
    fontSize: "24px",
    fontWeight: "bold",
    color: "#e4c425",
  },
  cardFooter: {
    padding: "20px",
    backgroundColor: "#f9f9f9",
    display: "flex",
    gap: "10px",
    justifyContent: "flex-end",
  },
  payButton: {
    padding: "12px 24px",
    backgroundColor: "#e4c425",
    color: "#000",
    border: "none",
    borderRadius: "4px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },
  cancelButton: {
    padding: "12px 24px",
    backgroundColor: "white",
    color: "#555252ff",
    border: "1px solid #555252ff",
    borderRadius: "4px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },
  deleteButton: {
    padding: "12px 24px",
    backgroundColor: "#ef4444",
    color: "white",
    border: "none",
    borderRadius: "4px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },
  downloadButton: {
    padding: "12px 24px",
    backgroundColor: "#22c55e",
    color: "white",
    border: "none",
    borderRadius: "4px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },
  button: {
    padding: "12px 24px",
    backgroundColor: "#e4c425",
    color: "#000",
    border: "none",
    borderRadius: "4px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    marginTop: "20px",
  },
};

export default MyReservations;
