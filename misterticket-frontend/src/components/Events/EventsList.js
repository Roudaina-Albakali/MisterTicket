import { useState, useEffect } from "react";
import { eventService, authService } from "../../services/api";
import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react"; // NOUVEAU - Icône admin

function EventsList() {
  // États pour gérer les données et l'interface
  const [events, setEvents] = useState([]); // Liste des événements
  const [loading, setLoading] = useState(true); // État de chargement
  const [error, setError] = useState(""); // Message d'erreur
  const navigate = useNavigate(); // Hook pour la navigation

  // NOUVEAU - Vérifier si l'utilisateur est admin
  const [isAdmin, setIsAdmin] = useState(false);

  // Charger les événements au montage du composant
  useEffect(() => {
    loadEvents();
    checkUserRole(); // NOUVEAU - Vérifier le rôle
  }, []);

  // NOUVEAU - Fonction pour vérifier si l'utilisateur est admin
  const checkUserRole = () => {
    const user = authService.getCurrentUser();
    if (user && user.role === "Admin") {
      setIsAdmin(true);
    }
  };

  // Fonction pour récupérer les événements depuis l'API
  const loadEvents = async () => {
    try {
      setLoading(true);
      const data = await eventService.getUpcoming();
      setEvents(data);
    } catch (err) {
      console.error("Erreur chargement evenements:", err);
      setError("Impossible de charger les evenements");
    } finally {
      setLoading(false);
    }
  };

  // Déconnexion
  const handleLogout = () => {
    authService.logout();
    navigate("/login");
  };

  // Fonction pour naviguer vers la page de réservation
  const handleReserve = (eventId) => {
    const cleanId = parseInt(String(eventId).split(":")[0], 10);

    if (isNaN(cleanId)) {
      console.error("ID d'événement invalide:", eventId);
      alert("Erreur : ID d'événement invalide");
      return;
    }

    console.log("Navigation vers l'événement:", cleanId);
    navigate(`/event/${cleanId}/seats`);
  };

  // Fonction pour formater la date en français
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Affichage pendant le chargement
  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>
          <div style={styles.spinner}></div>
          <p style={styles.loadingText}>Chargement des evenements...</p>
        </div>
      </div>
    );
  }

  // Affichage en cas d'erreur
  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.errorCard}>
          <h2 style={styles.errorTitle}>Erreur</h2>
          <p style={styles.errorText}>{error}</p>
          <button onClick={loadEvents} style={styles.retryButton}>
            Reessayer
          </button>
        </div>
      </div>
    );
  }

  // Affichage principal de la liste des événements
  return (
    <div style={styles.container}>
      {/* Barre de navigation en haut */}
      <div style={styles.navbar}>
        <div style={styles.navbarContent}>
          <h2 style={styles.navbarTitle}>MisterTicket</h2>
          <div style={styles.navbarButtons}>
            {/* NOUVEAU - Bouton Admin (visible uniquement pour les admins) */}
            {isAdmin && (
              <button
                onClick={() => navigate("/admin")}
                style={styles.adminButton}
              >
                <Shield size={16} style={{ marginRight: "8px" }} />
                Admin
              </button>
            )}

            <button
              onClick={() => navigate("/my-reservations")}
              style={styles.navButton}
            >
              Mes réservations
            </button>
            <button onClick={handleLogout} style={styles.logoutButton}>
              Déconnexion
            </button>
          </div>
        </div>
      </div>

      {/* En-tête de la page */}
      <div style={styles.header}>
        <h1 style={styles.title}>Evénements à venir</h1>
        <p style={styles.subtitle}>
          Réservez vos places pour les meilleurs événements
        </p>
      </div>

      {/* Si aucun événement, affiche un message */}
      {events.length === 0 ? (
        <div style={styles.noEventsCard}>
          <p style={styles.noEventsText}>
            Aucun événement disponible pour le moment
          </p>
        </div>
      ) : (
        /* Grille des événements */
        <div style={styles.eventsGrid}>
          {events.map((event) => (
            <div
              key={event.id}
              style={styles.eventCard}
              onClick={() => handleReserve(event.id)}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-5px)";
                e.currentTarget.style.boxShadow = "0 8px 20px rgba(0,0,0,0.2)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,0.1)";
              }}
            >
              {/* Bannière de l'événement */}
              <div style={styles.eventHeader}>
                <h2 style={styles.eventHeaderTitle}>{event.title}</h2>
              </div>

              {/* Contenu de la carte */}
              <div style={styles.eventContent}>
                <h3 style={styles.eventTitle}>{event.title}</h3>

                {/* Informations de l'événement */}
                <div style={styles.eventInfo}>
                  <div style={styles.infoItem}>
                    <span style={styles.label}>Date:</span>
                    <span style={styles.value}>{formatDate(event.date)}</span>
                  </div>

                  <div style={styles.infoItem}>
                    <span style={styles.label}>Lieu:</span>
                    <span style={styles.value}>
                      {event.venueName || "Salle non definie"}
                    </span>
                  </div>

                  <div style={styles.infoItem}>
                    <span style={styles.label}>Places:</span>
                    <span style={styles.value}>
                      {event.seats?.length || 0} disponibles
                    </span>
                  </div>
                </div>

                {/* Bouton de réservation */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleReserve(event.id);
                  }}
                  style={styles.reserveButton}
                >
                  Réserver maintenant
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============ STYLES CSS EN JAVASCRIPT ============

const styles = {
  container: {
    minHeight: "100vh",
    paddingTop: "80px",
    paddingBottom: "40px",
    paddingLeft: "20px",
    paddingRight: "20px",
  },

  navbar: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "#333",
    padding: "15px 20px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    zIndex: 1000,
  },

  navbarContent: {
    maxWidth: "1200px",
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  navbarTitle: {
    color: "#e4c425",
    fontSize: "24px",
    fontWeight: "bold",
    margin: 0,
  },

  navbarButtons: {
    display: "flex",
    gap: "10px",
  },

  // NOUVEAU - Style du bouton Admin
  adminButton: {
    padding: "10px 20px",
    backgroundColor: "#e4c425",
    color: "#121111ff",
    border: "none",
    borderRadius: "4px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    transition: "opacity 0.3s ease",
  },

  navButton: {
    padding: "10px 20px",
    backgroundColor: "#e4c425",
    color: "#000",
    border: "none",
    borderRadius: "4px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "opacity 0.3s ease",
  },

  logoutButton: {
    padding: "10px 20px",
    backgroundColor: "transparent",
    color: "#fff",
    border: "1px solid #fff",
    borderRadius: "4px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "all 0.3s ease",
  },

  header: {
    textAlign: "center",
    marginBottom: "40px",
  },

  title: {
    fontSize: "36px",
    fontWeight: "bold",
    color: "#f1bc0eff",
    fontFamily: "Georgia, 'Times New Roman', serif",
    marginBottom: "12px",
  },

  subtitle: {
    fontSize: "18px",
    color: "#666",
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

  loadingText: {
    color: "#333",
    fontSize: "18px",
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

  errorTitle: {
    color: "#c33",
    marginBottom: "16px",
  },

  errorText: {
    color: "#666",
    marginBottom: "24px",
  },

  retryButton: {
    padding: "12px 24px",
    backgroundColor: "#e4c425",
    color: "#000",
    border: "none",
    borderRadius: "4px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
  },

  noEventsCard: {
    maxWidth: "600px",
    margin: "0 auto",
    backgroundColor: "white",
    padding: "60px 40px",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    textAlign: "center",
  },

  noEventsText: {
    color: "#666",
    fontSize: "18px",
  },

  eventsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))",
    gap: "30px",
    maxWidth: "1200px",
    margin: "0 auto",
  },

  eventCard: {
    backgroundColor: "white",
    borderRadius: "8px",
    overflow: "hidden",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    transition: "transform 0.3s ease, box-shadow 0.3s ease",
    cursor: "pointer",
  },

  eventHeader: {
    height: "150px",
    background: "#e4c425",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
  },

  eventHeaderTitle: {
    fontSize: "28px",
    fontWeight: "bold",
    color: "#ffffff",
    textAlign: "center",
  },

  eventContent: {
    padding: "24px",
  },

  eventTitle: {
    fontSize: "24px",
    fontWeight: "bold",
    color: "#333",
    marginBottom: "16px",
  },

  eventInfo: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    marginBottom: "24px",
  },

  infoItem: {
    display: "flex",
    gap: "10px",
    fontSize: "14px",
  },

  label: {
    fontWeight: "600",
    minWidth: "60px",
    color: "#333",
  },

  value: {
    color: "#666",
  },

  reserveButton: {
    width: "100%",
    padding: "14px",
    backgroundColor: "#333",
    color: "#fcfafaff",
    border: "none",
    borderRadius: "4px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "all 0.3s ease",
  },
};

export default EventsList;
