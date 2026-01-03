import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { seatService, reservationService } from "../../services/api";
import signalRService from "../../services/signalr";

function StadiumMap() {
  const { eventId: rawEventId } = useParams();
  const eventId = parseInt(String(rawEventId).split(":")[0], 10);
  const navigate = useNavigate();

  // États
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [event, setEvent] = useState(null);
  const [showModal, setShowModal] = useState(false); // NOUVEAU - Afficher le modal
  const [selectedSeatInfo, setSelectedSeatInfo] = useState(null); // NOUVEAU - Info du siège

  useEffect(() => {
    if (isNaN(eventId)) {
      setError("ID d'événement invalide");
      setLoading(false);
      return;
    }

    loadSeats();
    setupSignalR();

    return () => {
      signalRService.disconnect();
    };
  }, [eventId]);

  const loadSeats = async () => {
    try {
      setLoading(true);
      console.log("Chargement des sièges pour l'événement:", eventId);

      const data = await seatService.getByEvent(eventId);
      console.log("Sièges reçus:", data);
      setSeats(data);

      if (data.length > 0 && data[0].venue) {
        setEvent({
          title: `Événement ${eventId}`,
          venueName: data[0].venue.name,
        });
      }
    } catch (err) {
      console.error("Erreur chargement sièges:", err);
      setError("Impossible de charger les sièges");
    } finally {
      setLoading(false);
    }
  };

  const setupSignalR = async () => {
    try {
      await signalRService.connect();
      await signalRService.joinEventGroup(eventId);
      console.log(`Rejoint le groupe de l'événement ${eventId}`);

      signalRService.onSeatReserved((data) => {
        console.log("Siège réservé reçu:", data);
        setSeats((prevSeats) =>
          prevSeats.map((seat) =>
            seat.id === data.seatId ? { ...seat, state: "Temp" } : seat
          )
        );
      });

      signalRService.onSeatPaid((data) => {
        console.log("Siège payé reçu:", data);
        setSeats((prevSeats) =>
          prevSeats.map((seat) =>
            seat.id === data.seatId ? { ...seat, state: "Paid" } : seat
          )
        );
      });

      signalRService.onSeatReleased((data) => {
        console.log("Siège libéré reçu:", data);
        setSeats((prevSeats) =>
          prevSeats.map((seat) =>
            seat.id === data.seatId ? { ...seat, state: "Free" } : seat
          )
        );
      });
    } catch (err) {
      console.error("Erreur SignalR:", err);
    }
  };

  // MODIFIÉ - Fonction pour sélectionner/désélectionner un siège
  const handleSeatClick = (seat, e) => {
    e.stopPropagation(); // Empêcher la propagation

    // Afficher le popup d'information
    setSelectedSeatInfo(seat);
    setShowModal(true);

    // Si le siège n'est pas libre, ne pas permettre la sélection
    if (seat.state !== "Free") {
      return;
    }

    // Vérifier si déjà sélectionné
    const isSelected = selectedSeats.find((s) => s.id === seat.id);

    if (isSelected) {
      setSelectedSeats(selectedSeats.filter((s) => s.id !== seat.id));
    } else {
      setSelectedSeats([...selectedSeats, seat]);
    }
  };

  // NOUVEAU - Fermer le modal
  const closeModal = () => {
    setShowModal(false);
    setSelectedSeatInfo(null);
  };

  // NOUVEAU - Fonction pour obtenir le nom de la zone
  const getCategoryName = (category) => {
    if (!category) return "Standard";
    if (typeof category === "string") return category;
    switch (category) {
      case 0:
        return "VIP";
      case 1:
        return "Standard";
      case 2:
        return "Economy";
      default:
        return "Standard";
    }
  };

  const handleReserve = async () => {
    if (selectedSeats.length === 0) {
      alert("Veuillez sélectionner au moins un siège");
      return;
    }

    try {
      const seatIds = selectedSeats.map((s) => s.id);

      const reservation = await reservationService.create({
        eventId: parseInt(eventId),
        seatIds: seatIds,
        customerName: "Client",
      });

      alert("Réservation créée avec succès ! Vous avez 15 minutes pour payer.");
      navigate(`/payment/${reservation.id}`);
    } catch (err) {
      console.error("Erreur réservation:", err);
      alert("Erreur lors de la réservation");
    }
  };

  const totalPrice = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);

  const seatsByRow = seats.reduce((acc, seat) => {
    if (!acc[seat.row]) {
      acc[seat.row] = [];
    }
    acc[seat.row].push(seat);
    return acc;
  }, {});

  const sortedRows = Object.keys(seatsByRow).sort((a, b) => a - b);

  const getSeatColor = (seat) => {
    const isSelected = selectedSeats.find((s) => s.id === seat.id);

    if (isSelected) {
      return "#3b82f6";
    }

    switch (seat.state) {
      case "Free":
        return "#22c55e";
      case "Temp":
        return "#eab308";
      case "Paid":
        return "#ef4444";
      default:
        return "#9ca3af";
    }
  };

  const getStateText = (state) => {
    switch (state) {
      case "Free":
        return "Libre";
      case "Temp":
        return "Réservé";
      case "Paid":
        return "Payé";
      default:
        return "Inconnu";
    }
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>
          <div style={styles.spinner}></div>
          <p>Chargement de la carte du stade...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.errorCard}>
          <h2>Erreur</h2>
          <p>{error}</p>
          <button onClick={loadSeats} style={styles.button}>
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container} onClick={closeModal}>
      {/* NOUVEAU - Modal popup */}
      {showModal && selectedSeatInfo && (
        <div style={styles.modalOverlay} onClick={closeModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Information du siège</h3>
              <button onClick={closeModal} style={styles.closeButton}>
                ✕
              </button>
            </div>
            <div style={styles.modalBody}>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Rangée :</span>
                <span style={styles.infoValue}>{selectedSeatInfo.row}</span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Siège :</span>
                <span style={styles.infoValue}>{selectedSeatInfo.number}</span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Zone :</span>
                <span style={styles.infoValue}>
                  {getCategoryName(selectedSeatInfo.category)}
                </span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Prix :</span>
                <span style={styles.infoValue}>{selectedSeatInfo.price}€</span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>État :</span>
                <span style={styles.infoValue}>
                  {getStateText(selectedSeatInfo.state)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={styles.header}>
        <button onClick={() => navigate("/events")} style={styles.backButton}>
          ← Retour aux événements
        </button>
        <h1 style={styles.title}>Sélection des places</h1>
        {event && <p style={styles.subtitle}>{event.venueName}</p>}
      </div>

      <div style={styles.content}>
        <div style={styles.legend}>
          <div style={styles.legendItem}>
            <div
              style={{ ...styles.legendBox, backgroundColor: "#22c55e" }}
            ></div>
            <span>Libre</span>
          </div>
          <div style={styles.legendItem}>
            <div
              style={{ ...styles.legendBox, backgroundColor: "#eab308" }}
            ></div>
            <span>Réservé</span>
          </div>
          <div style={styles.legendItem}>
            <div
              style={{ ...styles.legendBox, backgroundColor: "#ef4444" }}
            ></div>
            <span>Payé</span>
          </div>
          <div style={styles.legendItem}>
            <div
              style={{ ...styles.legendBox, backgroundColor: "#3b82f6" }}
            ></div>
            <span>Sélectionné</span>
          </div>
        </div>

        <div style={styles.stage}>SCÈNE / TERRAIN</div>

        <div style={styles.seatsContainer}>
          {sortedRows.map((row) => (
            <div key={row} style={styles.row}>
              <div style={styles.rowLabel}>Rangée {row}</div>
              <div style={styles.seatsRow}>
                {seatsByRow[row]
                  .sort((a, b) => a.number - b.number)
                  .map((seat) => (
                    <div
                      key={seat.id}
                      onClick={(e) => handleSeatClick(seat, e)}
                      style={{
                        ...styles.seat,
                        backgroundColor: getSeatColor(seat),
                        cursor: "pointer",
                      }}
                      title={`Cliquez pour plus d'infos`}
                    >
                      {seat.number}
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>

        {selectedSeats.length > 0 && (
          <div style={styles.cart}>
            <h3 style={styles.cartTitle}>
              Sièges sélectionnés ({selectedSeats.length})
            </h3>
            <div style={styles.cartItems}>
              {selectedSeats.map((seat) => (
                <div key={seat.id} style={styles.cartItem}>
                  <span>
                    Rangée {seat.row}, Siège {seat.number}
                  </span>
                  <span style={styles.price}>{seat.price}€</span>
                </div>
              ))}
            </div>
            <div style={styles.cartTotal}>
              <span style={styles.totalLabel}>Total:</span>
              <span style={styles.totalPrice}>{totalPrice}€</span>
            </div>
            <button onClick={handleReserve} style={styles.reserveButton}>
              Réserver maintenant
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    padding: "20px",
  },
  loading: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "60vh",
  },
  spinner: {
    width: "50px",
    height: "50px",
    border: "5px solid #f3f3f3",
    borderTop: "5px solid #e4c425",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
    marginBottom: "20px",
  },
  errorCard: {
    maxWidth: "400px",
    margin: "0 auto",
    backgroundColor: "white",
    padding: "40px",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    textAlign: "center",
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
  header: {
    textAlign: "center",
    marginBottom: "30px",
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
    fontSize: "18px",
    color: "#666",
  },
  content: {
    maxWidth: "1000px",
    margin: "0 auto",
  },
  legend: {
    display: "flex",
    justifyContent: "center",
    gap: "30px",
    marginBottom: "30px",
    flexWrap: "wrap",
  },
  legendItem: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "14px",
    color: "#333",
  },
  legendBox: {
    width: "20px",
    height: "20px",
    borderRadius: "4px",
  },
  stage: {
    backgroundColor: "#333",
    color: "white",
    padding: "20px",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: "18px",
    borderRadius: "8px",
    marginBottom: "30px",
  },
  seatsContainer: {
    backgroundColor: "white",
    padding: "30px",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    marginBottom: "30px",
  },
  row: {
    display: "flex",
    alignItems: "center",
    marginBottom: "15px",
  },
  rowLabel: {
    minWidth: "80px",
    fontWeight: "600",
    color: "#333",
    fontSize: "14px",
  },
  seatsRow: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },
  seat: {
    width: "45px",
    height: "45px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "6px",
    fontSize: "12px",
    fontWeight: "600",
    color: "white",
    transition: "all 0.2s ease",
    userSelect: "none",
  },
  cart: {
    backgroundColor: "white",
    padding: "30px",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
  },
  cartTitle: {
    fontSize: "20px",
    fontWeight: "bold",
    color: "#333",
    marginBottom: "20px",
  },
  cartItems: {
    marginBottom: "20px",
  },
  cartItem: {
    display: "flex",
    justifyContent: "space-between",
    padding: "12px 0",
    borderBottom: "1px solid #f0f0f0",
    color: "#333",
  },
  price: {
    fontWeight: "600",
    color: "#e4c425",
  },
  cartTotal: {
    display: "flex",
    justifyContent: "space-between",
    padding: "20px 0",
    borderTop: "2px solid #333",
    marginTop: "10px",
  },
  totalLabel: {
    fontSize: "18px",
    fontWeight: "bold",
    color: "#333",
  },
  totalPrice: {
    fontSize: "24px",
    fontWeight: "bold",
    color: "#e4c425",
  },
  reserveButton: {
    width: "100%",
    padding: "16px",
    backgroundColor: "#e4c425",
    color: "#000",
    border: "none",
    borderRadius: "4px",
    fontSize: "18px",
    fontWeight: "600",
    cursor: "pointer",
    marginTop: "20px",
  },
  // NOUVEAU - Styles du modal
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
  },
  modal: {
    backgroundColor: "white",
    borderRadius: "8px",
    padding: "0",
    width: "90%",
    maxWidth: "400px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
  },
  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "20px",
    borderBottom: "1px solid #e0e0e0",
  },
  modalTitle: {
    fontSize: "20px",
    fontWeight: "bold",
    color: "#333",
    margin: 0,
  },
  closeButton: {
    backgroundColor: "transparent",
    border: "none",
    fontSize: "24px",
    cursor: "pointer",
    color: "#666",
    padding: "0",
    width: "30px",
    height: "30px",
  },
  modalBody: {
    padding: "20px",
  },
  infoRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "12px 0",
    borderBottom: "1px solid #f0f0f0",
  },
  infoLabel: {
    fontSize: "16px",
    fontWeight: "600",
    color: "#666",
  },
  infoValue: {
    fontSize: "16px",
    fontWeight: "bold",
    color: "#333",
  },
};

export default StadiumMap;
