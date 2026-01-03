import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  Building2,
  Receipt,
  DollarSign,
  Home,
  LogOut,
  TrendingUp,
  BarChart3,
} from "lucide-react";
import {
  eventService,
  venueService,
  reservationService,
  authService,
} from "../../services/api";

function AdminDashboard() {
  const navigate = useNavigate();

  // États pour les statistiques globales
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalVenues: 0,
    totalReservations: 0,
    totalRevenue: 0,
  });

  // État pour les statistiques détaillées par stade
  const [venueStats, setVenueStats] = useState([]);

  const [recentReservations, setRecentReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Vérifier que l'utilisateur est admin
  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user || user.role !== "Admin") {
      alert("Accès réservé aux administrateurs");
      navigate("/events");
      return;
    }
    loadDashboardData();
  }, [navigate]);

  // Charger les données du dashboard
  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // Charger les données en parallèle
      const [events, venues, reservations] = await Promise.all([
        eventService.getAll(),
        venueService.getAll(),
        reservationService.getAll(),
      ]);

      // Calculer les statistiques globales
      const totalRevenue = reservations
        .filter((r) => r.isPaid)
        .reduce((sum, r) => sum + r.totalPrice, 0);

      setStats({
        totalEvents: events.length,
        totalVenues: venues.length,
        totalReservations: reservations.length,
        totalRevenue: totalRevenue,
      });

      // Charger les statistiques détaillées pour chaque stade
      await loadVenueStats(venues);

      // Garder les 5 dernières réservations
      setRecentReservations(
        reservations
          .sort((a, b) => new Date(b.expireAt) - new Date(a.expireAt))
          .slice(0, 5)
      );
    } catch (err) {
      console.error("Erreur chargement dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour charger les stats détaillées de chaque stade
  const loadVenueStats = async (venues) => {
    try {
      // Pour chaque stade, récupérer ses statistiques détaillées
      const statsPromises = venues.map((venue) =>
        venueService.getStats(venue.id)
      );

      const allStats = await Promise.all(statsPromises);
      setVenueStats(allStats);
    } catch (err) {
      console.error("Erreur chargement stats venues:", err);
    }
  };

  // Déconnexion
  const handleLogout = () => {
    authService.logout();
    navigate("/login");
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Chargement du dashboard...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Navbar */}
      <div style={styles.navbar}>
        <div style={styles.navbarContent}>
          <h2 style={styles.navbarTitle}>MisterTicket - Admin</h2>
          <div style={styles.navbarButtons}>
            <button
              onClick={() => navigate("/events")}
              style={styles.navButton}
            >
              <Home size={16} style={{ marginRight: "8px" }} />
              Accueil
            </button>
            <button onClick={handleLogout} style={styles.logoutButton}>
              <LogOut size={16} style={{ marginRight: "8px" }} />
              Déconnexion
            </button>
          </div>
        </div>
      </div>

      {/* Contenu principal */}
      <div style={styles.content}>
        <h1 style={styles.title}>Tableau de bord Administrateur</h1>

        {/* Cartes de statistiques globales */}
        <div style={styles.statsGrid}>
          <div style={{ ...styles.statCard, ...styles.statCardBlue }}>
            <Calendar size={48} color="#3b82f6" style={styles.statIcon} />
            <div style={styles.statValue}>{stats.totalEvents}</div>
            <div style={styles.statLabel}>Événements</div>
          </div>

          <div style={{ ...styles.statCard, ...styles.statCardGreen }}>
            <Building2 size={48} color="#22c55e" style={styles.statIcon} />
            <div style={styles.statValue}>{stats.totalVenues}</div>
            <div style={styles.statLabel}>Stades / Salles</div>
          </div>

          <div style={{ ...styles.statCard, ...styles.statCardOrange }}>
            <Receipt size={48} color="#f97316" style={styles.statIcon} />
            <div style={styles.statValue}>{stats.totalReservations}</div>
            <div style={styles.statLabel}>Réservations</div>
          </div>

          <div style={{ ...styles.statCard, ...styles.statCardYellow }}>
            <DollarSign size={48} color="#e4c425" style={styles.statIcon} />
            <div style={styles.statValue}>{stats.totalRevenue.toFixed(2)}€</div>
            <div style={styles.statLabel}>Revenus</div>
          </div>
        </div>

        {/* Boutons d'action */}
        <div style={styles.actionsGrid}>
          <button
            onClick={() => navigate("/admin/events")}
            style={styles.actionButton}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-5px)";
              e.currentTarget.style.boxShadow = "0 8px 20px rgba(0,0,0,0.2)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,0.1)";
            }}
          >
            <Calendar
              size={48}
              color="#3b82f6"
              style={styles.actionIconStyle}
            />
            <span style={styles.actionTitle}>Gérer les événements</span>
            <span style={styles.actionDesc}>Créer, modifier, supprimer</span>
          </button>

          <button
            onClick={() => navigate("/admin/venues")}
            style={styles.actionButton}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-5px)";
              e.currentTarget.style.boxShadow = "0 8px 20px rgba(0,0,0,0.2)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,0.1)";
            }}
          >
            <Building2
              size={48}
              color="#22c55e"
              style={styles.actionIconStyle}
            />
            <span style={styles.actionTitle}>Gérer les stades</span>
            <span style={styles.actionDesc}>Créer, supprimer des stades</span>
          </button>
        </div>

        {/* Statistiques détaillées par stade */}
        {venueStats.length > 0 && (
          <div style={styles.venueStatsSection}>
            <div style={styles.sectionHeader}>
              <BarChart3 size={24} color="#333" />
              <h2 style={styles.sectionTitle}>
                Statistiques détaillées par stade
              </h2>
            </div>

            <div style={styles.venueStatsGrid}>
              {venueStats.map((venue) => (
                <div key={venue.id} style={styles.venueStatCard}>
                  {/* En-tête de la carte */}
                  <div style={styles.venueStatHeader}>
                    <Building2 size={20} color="#22c55e" />
                    <h3 style={styles.venueStatTitle}>{venue.name}</h3>
                  </div>

                  {/* Statistiques des sièges */}
                  <div style={styles.venueStatBody}>
                    <div style={styles.statRow}>
                      <span style={styles.statRowLabel}>Capacité totale :</span>
                      <span style={styles.statRowValue}>
                        {venue.totalSeats} sièges
                      </span>
                    </div>

                    <div style={styles.statRow}>
                      <span style={styles.statRowLabel}>Sièges libres :</span>
                      <span
                        style={{ ...styles.statRowValue, color: "#22c55e" }}
                      >
                        {venue.freeSeats} sièges (
                        {venue.totalSeats > 0
                          ? (
                              (venue.freeSeats / venue.totalSeats) *
                              100
                            ).toFixed(0)
                          : 0}
                        %)
                      </span>
                    </div>

                    <div style={styles.statRow}>
                      <span style={styles.statRowLabel}>Sièges réservés :</span>
                      <span
                        style={{ ...styles.statRowValue, color: "#eab308" }}
                      >
                        {venue.tempSeats} sièges (
                        {venue.totalSeats > 0
                          ? (
                              (venue.tempSeats / venue.totalSeats) *
                              100
                            ).toFixed(0)
                          : 0}
                        %)
                      </span>
                    </div>

                    <div style={styles.statRow}>
                      <span style={styles.statRowLabel}>Sièges payés :</span>
                      <span
                        style={{ ...styles.statRowValue, color: "#3b82f6" }}
                      >
                        {venue.paidSeats} sièges (
                        {venue.totalSeats > 0
                          ? (
                              (venue.paidSeats / venue.totalSeats) *
                              100
                            ).toFixed(0)
                          : 0}
                        %)
                      </span>
                    </div>

                    {/* Barre de progression du taux de remplissage */}
                    <div style={styles.progressSection}>
                      <div style={styles.progressLabel}>
                        <span>Taux de remplissage :</span>
                        <span style={styles.progressValue}>
                          {venue.occupancyRate.toFixed(1)}%
                        </span>
                      </div>
                      <div style={styles.progressBar}>
                        <div
                          style={{
                            ...styles.progressFill,
                            width: `${venue.occupancyRate}%`,
                            backgroundColor:
                              venue.occupancyRate >= 80
                                ? "#22c55e"
                                : venue.occupancyRate >= 50
                                ? "#eab308"
                                : "#f97316",
                          }}
                        />
                      </div>
                    </div>

                    {/* Revenus */}
                    <div style={styles.revenueSection}>
                      <div style={styles.revenueRow}>
                        <span style={styles.revenueLabel}>
                          Revenus actuels :
                        </span>
                        <span style={styles.revenueValueCurrent}>
                          {venue.currentRevenue.toFixed(2)}€
                        </span>
                      </div>
                      <div style={styles.revenueRow}>
                        <span style={styles.revenueLabel}>
                          Revenus potentiels :
                        </span>
                        <span style={styles.revenueValuePotential}>
                          {venue.potentialRevenue.toFixed(2)}€
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dernières réservations */}
        <div style={styles.recentSection}>
          <div style={styles.sectionHeader}>
            <TrendingUp size={24} color="#333" />
            <h2 style={styles.sectionTitle}>Dernières réservations</h2>
          </div>
          {recentReservations.length === 0 ? (
            <p style={styles.emptyText}>Aucune réservation</p>
          ) : (
            <div style={styles.table}>
              <div style={styles.tableHeader}>
                <div style={styles.tableCell}>ID</div>
                <div style={styles.tableCell}>Événement</div>
                <div style={styles.tableCell}>Client</div>
                <div style={styles.tableCell}>Prix</div>
                <div style={styles.tableCell}>Statut</div>
              </div>
              {recentReservations.map((reservation) => (
                <div key={reservation.id} style={styles.tableRow}>
                  <div style={styles.tableCell}>#{reservation.id}</div>
                  <div style={styles.tableCell}>{reservation.eventTitle}</div>
                  <div style={styles.tableCell}>{reservation.customerName}</div>
                  <div style={styles.tableCell}>{reservation.totalPrice}€</div>
                  <div style={styles.tableCell}>
                    <span
                      style={{
                        ...styles.badge,
                        backgroundColor: reservation.isPaid
                          ? "#22c55e"
                          : "#eab308",
                      }}
                    >
                      {reservation.isPaid ? "Payée" : "En attente"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    backgroundColor: "#f5f5f5",
    paddingTop: "80px",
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
  navButton: {
    padding: "10px 20px",
    backgroundColor: "#e4c425",
    color: "#000",
    border: "none",
    borderRadius: "4px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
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
    display: "flex",
    alignItems: "center",
  },
  content: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "20px",
  },
  loading: {
    textAlign: "center",
    padding: "50px",
    fontSize: "18px",
  },
  title: {
    fontSize: "32px",
    fontWeight: "bold",
    color: "#333",
    marginBottom: "30px",
    textAlign: "center",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "20px",
    marginBottom: "40px",
  },
  statCard: {
    backgroundColor: "white",
    padding: "30px",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    textAlign: "center",
  },
  statCardBlue: {
    borderTop: "4px solid #3b82f6",
  },
  statCardGreen: {
    borderTop: "4px solid #22c55e",
  },
  statCardOrange: {
    borderTop: "4px solid #f97316",
  },
  statCardYellow: {
    borderTop: "4px solid #e4c425",
  },
  statIcon: {
    marginBottom: "10px",
  },
  statValue: {
    fontSize: "36px",
    fontWeight: "bold",
    color: "#333",
    marginBottom: "5px",
  },
  statLabel: {
    fontSize: "16px",
    color: "#666",
  },
  actionsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: "20px",
    marginBottom: "40px",
  },
  actionButton: {
    backgroundColor: "white",
    padding: "30px",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    border: "none",
    cursor: "pointer",
    textAlign: "left",
    transition: "transform 0.2s, box-shadow 0.2s",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  actionIconStyle: {
    marginBottom: "10px",
  },
  actionTitle: {
    fontSize: "20px",
    fontWeight: "bold",
    color: "#333",
  },
  actionDesc: {
    fontSize: "14px",
    color: "#666",
  },
  venueStatsSection: {
    backgroundColor: "white",
    padding: "30px",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    marginBottom: "40px",
  },
  venueStatsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
    gap: "20px",
  },
  venueStatCard: {
    backgroundColor: "#f9f9f9",
    border: "1px solid #e0e0e0",
    borderRadius: "8px",
    overflow: "hidden",
  },
  venueStatHeader: {
    backgroundColor: "#22c55e",
    color: "white",
    padding: "15px 20px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  venueStatTitle: {
    fontSize: "18px",
    fontWeight: "bold",
    margin: 0,
  },
  venueStatBody: {
    padding: "20px",
  },
  statRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "8px 0",
    borderBottom: "1px solid #e0e0e0",
  },
  statRowLabel: {
    fontSize: "14px",
    color: "#666",
  },
  statRowValue: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#333",
  },
  progressSection: {
    marginTop: "20px",
    padding: "15px 0",
    borderTop: "2px solid #e0e0e0",
  },
  progressLabel: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "10px",
    fontSize: "14px",
    fontWeight: "600",
  },
  progressValue: {
    color: "#3b82f6",
  },
  progressBar: {
    width: "100%",
    height: "20px",
    backgroundColor: "#e0e0e0",
    borderRadius: "10px",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    transition: "width 0.3s ease",
    borderRadius: "10px",
  },
  revenueSection: {
    marginTop: "20px",
    padding: "15px",
    backgroundColor: "#fff",
    borderRadius: "8px",
    border: "2px solid #3b82f6",
  },
  revenueRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "8px 0",
  },
  revenueLabel: {
    fontSize: "14px",
    color: "#666",
    fontWeight: "600",
  },
  revenueValueCurrent: {
    fontSize: "16px",
    fontWeight: "bold",
    color: "#22c55e",
  },
  revenueValuePotential: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#666",
  },
  recentSection: {
    backgroundColor: "white",
    padding: "30px",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
  },
  sectionHeader: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "20px",
  },
  sectionTitle: {
    fontSize: "24px",
    fontWeight: "bold",
    color: "#333",
    margin: 0,
  },
  emptyText: {
    textAlign: "center",
    color: "#666",
    padding: "20px",
  },
  table: {
    width: "100%",
  },
  tableHeader: {
    display: "grid",
    gridTemplateColumns: "80px 1fr 1fr 100px 120px",
    padding: "15px",
    backgroundColor: "#f9f9f9",
    fontWeight: "bold",
    borderRadius: "4px",
    marginBottom: "10px",
  },
  tableRow: {
    display: "grid",
    gridTemplateColumns: "80px 1fr 1fr 100px 120px",
    padding: "15px",
    borderBottom: "1px solid #f0f0f0",
    alignItems: "center",
  },
  tableCell: {
    padding: "5px",
  },
  badge: {
    padding: "4px 12px",
    borderRadius: "20px",
    color: "white",
    fontSize: "12px",
    fontWeight: "600",
    display: "inline-block",
  },
};

export default AdminDashboard;
