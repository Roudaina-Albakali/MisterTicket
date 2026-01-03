import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { reservationService } from "../../services/api";

function Payment() {
  const { reservationId } = useParams();
  const navigate = useNavigate();

  // États
  const [reservation, setReservation] = useState(null);
  const [cardNumber, setCardNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(null);

  // Charger la réservation au montage du composant
  useEffect(() => {
    loadReservation();
  }, [reservationId]);

  // Timer pour le compte à rebours
  useEffect(() => {
    if (reservation && !reservation.isPaid) {
      const expiresAt = new Date(reservation.expireAt);

      // Mettre à jour le timer chaque seconde
      const timer = setInterval(() => {
        const now = new Date();
        const diff = expiresAt - now;

        // Si le temps est écoulé
        if (diff <= 0) {
          clearInterval(timer);
          setTimeLeft(0);
          alert("Temps écoulé ! Votre réservation a expiré.");
          navigate("/events");
        } else {
          // Calculer les secondes restantes
          setTimeLeft(Math.floor(diff / 1000));
        }
      }, 1000);

      // Nettoyer le timer quand le composant est démonté
      return () => clearInterval(timer);
    }
  }, [reservation, navigate]);

  // Fonction pour charger la réservation
  const loadReservation = async () => {
    try {
      setLoading(true);
      const data = await reservationService.getById(reservationId);
      console.log("Réservation reçue:", data);
      setReservation(data);

      // Si déjà payée, rediriger
      if (data.isPaid) {
        alert("Cette réservation est déjà payée.");
        navigate("/events");
      }

      // Si expirée, rediriger
      if (new Date(data.expireAt) < new Date()) {
        alert("Cette réservation a expiré.");
        navigate("/events");
      }
    } catch (err) {
      console.error("Erreur chargement réservation:", err);
      setError("Impossible de charger la réservation");
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour traiter le paiement
  const handlePayment = async () => {
    // Validation du numéro de carte
    if (!cardNumber || cardNumber.length < 13) {
      alert("Veuillez entrer un numéro de carte valide (minimum 13 chiffres)");
      return;
    }

    if (!cardNumber.startsWith("4")) {
      alert("Utilisez une carte commençant par 4 (Visa test)");
      return;
    }

    setProcessing(true);
    setError("");

    try {
      // Appeler l'API de paiement
      const response = await reservationService.processPayment({
        reservationId: parseInt(reservationId),
        cardNumber: cardNumber,
      });

      // Si le paiement est réussi
      if (response.success) {
        alert(
          `Paiement réussi ! Montant payé : ${response.amount}€\n\nVos billets sont disponibles dans "Mes réservations".`
        );
        navigate("/events");
      } else {
        setError(response.message || "Erreur lors du paiement");
      }
    } catch (err) {
      console.error("Erreur paiement:", err);
      setError(
        err.response?.data?.message ||
          "Erreur lors du paiement. Veuillez réessayer."
      );
    } finally {
      setProcessing(false);
    }
  };

  // Fonction pour formater le temps restant
  const formatTime = (seconds) => {
    if (seconds === null) return "...";
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, "0")}`;
  };

  // Calculer le montant total
  // CORRECTION: utilise unitPrice directement (pas seat.unitPrice)
  const totalAmount = reservation?.seats.reduce(
    (sum, rs) => sum + rs.unitPrice,
    0
  );

  // Affichage pendant le chargement
  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Chargement...</div>
      </div>
    );
  }

  // Affichage si erreur
  if (error && !reservation) {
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
      <div style={styles.content}>
        {/* En-tête */}
        <div style={styles.header}>
          <button onClick={() => navigate("/events")} style={styles.backButton}>
            ← Retour aux événements
          </button>
          <h1 style={styles.title}>Paiement</h1>
        </div>

        {/* Timer d'expiration */}
        {timeLeft !== null && timeLeft > 0 && (
          <div style={styles.timer}>
            <span style={styles.timerIcon}>⏱</span>
            <span style={styles.timerText}>
              Temps restant : {formatTime(timeLeft)}
            </span>
          </div>
        )}

        {/* Récapitulatif de la réservation */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Récapitulatif de votre réservation</h2>

          {/* CORRECTION: utilise eventTitle au lieu de event.title */}
          <div style={styles.infoRow}>
            <span style={styles.label}>Événement :</span>
            <span style={styles.value}>{reservation?.eventTitle || "N/A"}</span>
          </div>

          <div style={styles.infoRow}>
            <span style={styles.label}>Réservation ID :</span>
            <span style={styles.value}>#{reservation?.id}</span>
          </div>

          <div style={styles.divider}></div>

          <h3 style={styles.sectionTitle}>Sièges réservés</h3>
          {/* CORRECTION: utilise rs.row et rs.number au lieu de rs.seat.row */}
          {reservation?.seats.map((rs, index) => (
            <div key={index} style={styles.seatRow}>
              <span>
                Rangée {rs.row}, Siège {rs.number}
              </span>
              <span style={styles.price}>{rs.unitPrice}€</span>
            </div>
          ))}

          <div style={styles.divider}></div>

          <div style={styles.totalRow}>
            <span style={styles.totalLabel}>Total à payer :</span>
            <span style={styles.totalAmount}>{totalAmount}€</span>
          </div>
        </div>

        {/* Formulaire de paiement */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Informations de paiement</h2>

          <div style={styles.hint}>
            <p style={styles.hintTitle}>Paiement fictif</p>
            <p style={styles.hintText}>
              Utilisez une carte bancaire commençant par <strong>4</strong>
            </p>
            <p style={styles.hintExample}>
              Exemple : <code>4111111111111111</code>
            </p>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.formLabel}>Numéro de carte bancaire</label>
            <input
              type="text"
              placeholder="4111111111111111"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value.replace(/\s/g, ""))}
              maxLength="16"
              style={styles.input}
              disabled={processing}
            />
          </div>

          {error && <div style={styles.errorMessage}>{error}</div>}

          <button
            onClick={handlePayment}
            disabled={processing || !cardNumber}
            style={{
              ...styles.payButton,
              opacity: processing || !cardNumber ? 0.5 : 1,
              cursor: processing || !cardNumber ? "not-allowed" : "pointer",
            }}
          >
            {processing ? "Traitement en cours..." : `Payer ${totalAmount}€`}
          </button>
        </div>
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
    maxWidth: "700px",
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
    textAlign: "center",
    fontFamily: "Georgia, 'Times New Roman', serif",
  },
  timer: {
    backgroundColor: "#e4c425",
    padding: "15px",
    borderRadius: "8px",
    textAlign: "center",
    marginBottom: "20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
  },
  timerIcon: {
    fontSize: "24px",
  },
  timerText: {
    fontSize: "20px",
    fontWeight: "bold",
    color: "#f8f7f6ff",
  },
  card: {
    backgroundColor: "white",
    padding: "30px",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    marginBottom: "20px",
  },
  cardTitle: {
    fontSize: "20px",
    fontWeight: "bold",
    color: "#333",
    marginBottom: "20px",
  },
  infoRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "10px 0",
    borderBottom: "1px solid #f0f0f0",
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
    margin: "20px 0",
  },
  sectionTitle: {
    fontSize: "16px",
    fontWeight: "bold",
    color: "#333",
    marginBottom: "15px",
  },
  seatRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "10px 0",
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
  },
  totalLabel: {
    fontSize: "18px",
    fontWeight: "bold",
    color: "#333",
  },
  totalAmount: {
    fontSize: "28px",
    fontWeight: "bold",
    color: "#e4c425",
  },
  hint: {
    backgroundColor: "#e7f3ff",
    padding: "15px",
    borderRadius: "6px",
    marginBottom: "20px",
  },
  hintTitle: {
    fontSize: "16px",
    fontWeight: "600",
    color: "#004085",
    marginBottom: "5px",
  },
  hintText: {
    fontSize: "14px",
    color: "#004085",
    marginBottom: "5px",
  },
  hintExample: {
    fontSize: "14px",
    color: "#004085",
  },
  formGroup: {
    marginBottom: "20px",
  },
  formLabel: {
    display: "block",
    fontSize: "14px",
    fontWeight: "600",
    color: "#333",
    marginBottom: "8px",
  },
  input: {
    width: "100%",
    padding: "12px",
    fontSize: "16px",
    border: "1px solid #ddd",
    borderRadius: "4px",
    boxSizing: "border-box",
  },
  errorMessage: {
    backgroundColor: "#f8d7da",
    color: "#721c24",
    padding: "12px",
    borderRadius: "4px",
    marginBottom: "20px",
    border: "1px solid #f5c6cb",
  },
  payButton: {
    width: "100%",
    padding: "16px",
    backgroundColor: "#e4c425",
    color: "#fef6f6ff",
    border: "none",
    borderRadius: "4px",
    fontSize: "18px",
    fontWeight: "bold",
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

export default Payment;
