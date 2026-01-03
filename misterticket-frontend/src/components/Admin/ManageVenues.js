import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Building2,
  Save,
  X,
  Users,
  CheckCircle,
} from "lucide-react";
import { venueService, authService } from "../../services/api";

function ManageVenues() {
  const navigate = useNavigate();

  // États
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    rows: "",
    seatsPerRow: "",
    defaultPrice: "", // CHANGÉ - prix par défaut (vide, l'admin doit le remplir)
    priceZones: [], // NOUVEAU - zones tarifaires (vide pour l'instant)
  });

  // Vérifier que l'utilisateur est admin
  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user || user.role !== "Admin") {
      alert("Accès réservé aux administrateurs");
      navigate("/events");
      return;
    }
    loadVenues();
  }, [navigate]);

  // Charger les stades
  const loadVenues = async () => {
    try {
      setLoading(true);
      const data = await venueService.getAll();
      setVenues(data);
    } catch (err) {
      console.error("Erreur chargement stades:", err);
      alert("Erreur lors du chargement des stades");
    } finally {
      setLoading(false);
    }
  };

  // Ouvrir le formulaire de création
  const handleCreate = () => {
    setFormData({
      name: "",
      rows: "",
      seatsPerRow: "",
      defaultPrice: "",
      priceZones: [],
    });
    setShowForm(true);
  };

  // Sauvegarder (créer un stade)
  const handleSave = async () => {
    // Validation
    if (
      !formData.name ||
      !formData.rows ||
      !formData.seatsPerRow ||
      !formData.defaultPrice
    ) {
      alert("Veuillez remplir tous les champs");
      return;
    }

    const rows = parseInt(formData.rows);
    const seatsPerRow = parseInt(formData.seatsPerRow);
    const defaultPrice = parseFloat(formData.defaultPrice);

    if (rows <= 0 || seatsPerRow <= 0 || defaultPrice <= 0) {
      alert("Les valeurs doivent être supérieures à 0");
      return;
    }

    try {
      const venueData = {
        name: formData.name,
        rows: rows,
        seatsPerRow: seatsPerRow,
        defaultPrice: defaultPrice, // CHANGÉ
        priceZones: formData.priceZones || [], // NOUVEAU - envoyer les zones (vide pour l'instant)
      };

      await venueService.create(venueData);
      alert(`Stade créé avec succès ! (${rows * seatsPerRow} sièges générés)`);
      setShowForm(false);
      loadVenues();
    } catch (err) {
      console.error("Erreur création stade:", err);
      alert("Erreur lors de la création du stade");
    }
  };

  // Supprimer un stade
  const handleDelete = async (venueId) => {
    if (
      !window.confirm(
        "Voulez-vous vraiment supprimer ce stade ? Tous les sièges associés seront également supprimés."
      )
    ) {
      return;
    }

    try {
      await venueService.delete(venueId);
      alert("Stade supprimé avec succès");
      loadVenues();
    } catch (err) {
      console.error("Erreur suppression:", err);
      alert("Erreur lors de la suppression");
    }
  };

  // Annuler
  const handleCancel = () => {
    setShowForm(false);
    setFormData({
      name: "",
      rows: "",
      seatsPerRow: "",
      defaultPrice: "",
      priceZones: [],
    });
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Chargement...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* En-tête */}
      <div style={styles.header}>
        <button onClick={() => navigate("/admin")} style={styles.backButton}>
          <ArrowLeft size={20} style={{ marginRight: "8px" }} />
          Retour au dashboard
        </button>
        <h1 style={styles.title}>Gestion des stades</h1>
        <button onClick={handleCreate} style={styles.createButton}>
          <Plus size={20} style={{ marginRight: "8px" }} />
          Créer un stade
        </button>
      </div>

      {/* Formulaire (modal) */}
      {showForm && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Créer un nouveau stade</h2>
              <button onClick={handleCancel} style={styles.closeButton}>
                <X size={24} />
              </button>
            </div>

            <div style={styles.modalBody}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Nom du stade</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Stade Municipal"
                  style={styles.input}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Nombre de rangées</label>
                <input
                  type="number"
                  value={formData.rows}
                  onChange={(e) =>
                    setFormData({ ...formData, rows: e.target.value })
                  }
                  placeholder="5"
                  min="1"
                  style={styles.input}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Sièges par rangée</label>
                <input
                  type="number"
                  value={formData.seatsPerRow}
                  onChange={(e) =>
                    setFormData({ ...formData, seatsPerRow: e.target.value })
                  }
                  placeholder="10"
                  min="1"
                  style={styles.input}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Prix par défaut (€)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.defaultPrice}
                  onChange={(e) =>
                    setFormData({ ...formData, defaultPrice: e.target.value })
                  }
                  placeholder="25.00"
                  min="0"
                  style={styles.input}
                />
              </div>

              {formData.rows && formData.seatsPerRow && (
                <div style={styles.infoBox}>
                  <CheckCircle size={20} color="#22c55e" />
                  <span>
                    Total de sièges qui seront créés :{" "}
                    <strong>
                      {parseInt(formData.rows || 0) *
                        parseInt(formData.seatsPerRow || 0)}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            <div style={styles.modalFooter}>
              <button onClick={handleCancel} style={styles.cancelButton}>
                Annuler
              </button>
              <button onClick={handleSave} style={styles.saveButton}>
                <Save size={20} style={{ marginRight: "8px" }} />
                Créer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Liste des stades */}
      <div style={styles.content}>
        {venues.length === 0 ? (
          <div style={styles.emptyState}>
            <Building2 size={64} color="#ccc" />
            <p style={styles.emptyText}>Aucun stade</p>
            <button onClick={handleCreate} style={styles.createButton}>
              <Plus size={20} style={{ marginRight: "8px" }} />
              Créer le premier stade
            </button>
          </div>
        ) : (
          <div style={styles.grid}>
            {venues.map((venue) => (
              <div key={venue.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <Building2 size={32} color="#22c55e" />
                  <button
                    onClick={() => handleDelete(venue.id)}
                    style={styles.deleteButton}
                    title="Supprimer"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

                <div style={styles.cardBody}>
                  <h3 style={styles.cardTitle}>{venue.name}</h3>

                  <div style={styles.statsRow}>
                    <div style={styles.stat}>
                      <Users size={20} color="#666" />
                      <div style={styles.statContent}>
                        <div style={styles.statValue}>{venue.totalSeats}</div>
                        <div style={styles.statLabel}>Sièges totaux</div>
                      </div>
                    </div>

                    <div style={styles.stat}>
                      <CheckCircle size={20} color="#22c55e" />
                      <div style={styles.statContent}>
                        <div style={styles.statValue}>
                          {venue.availableSeats}
                        </div>
                        <div style={styles.statLabel}>Disponibles</div>
                      </div>
                    </div>
                  </div>

                  <div style={styles.progressBar}>
                    <div
                      style={{
                        ...styles.progressFill,
                        width: `${
                          (venue.availableSeats / venue.totalSeats) * 100
                        }%`,
                      }}
                    />
                  </div>
                  <div style={styles.progressText}>
                    {((venue.availableSeats / venue.totalSeats) * 100).toFixed(
                      0
                    )}
                    % disponible
                  </div>
                </div>
              </div>
            ))}
          </div>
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
  loading: {
    textAlign: "center",
    padding: "50px",
    fontSize: "18px",
  },
  header: {
    maxWidth: "1200px",
    margin: "0 auto 30px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
  },
  backButton: {
    padding: "10px 20px",
    backgroundColor: "white",
    color: "#333",
    border: "1px solid #ddd",
    borderRadius: "4px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
  },
  title: {
    fontSize: "28px",
    fontWeight: "bold",
    color: "#333",
    margin: 0,
  },
  createButton: {
    padding: "12px 24px",
    backgroundColor: "#22c55e",
    color: "white",
    border: "none",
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
  },
  emptyState: {
    backgroundColor: "white",
    padding: "60px 40px",
    borderRadius: "8px",
    textAlign: "center",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
  },
  emptyText: {
    fontSize: "18px",
    color: "#666",
    margin: "20px 0",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))",
    gap: "20px",
  },
  card: {
    backgroundColor: "white",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    overflow: "hidden",
  },
  cardHeader: {
    padding: "20px",
    backgroundColor: "#f9f9f9",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  deleteButton: {
    padding: "8px",
    backgroundColor: "#ef4444",
    color: "white",
    border: "none",
    borderRadius: "4px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
  },
  cardBody: {
    padding: "20px",
  },
  cardTitle: {
    fontSize: "20px",
    fontWeight: "bold",
    color: "#333",
    marginBottom: "20px",
  },
  statsRow: {
    display: "flex",
    gap: "20px",
    marginBottom: "20px",
  },
  stat: {
    flex: 1,
    display: "flex",
    gap: "10px",
    alignItems: "center",
    padding: "15px",
    backgroundColor: "#f9f9f9",
    borderRadius: "4px",
  },
  statContent: {
    display: "flex",
    flexDirection: "column",
  },
  statValue: {
    fontSize: "24px",
    fontWeight: "bold",
    color: "#333",
  },
  statLabel: {
    fontSize: "12px",
    color: "#666",
  },
  progressBar: {
    width: "100%",
    height: "8px",
    backgroundColor: "#e0e0e0",
    borderRadius: "4px",
    overflow: "hidden",
    marginBottom: "5px",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#22c55e",
    transition: "width 0.3s ease",
  },
  progressText: {
    fontSize: "12px",
    color: "#666",
    textAlign: "center",
  },
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modal: {
    backgroundColor: "white",
    borderRadius: "8px",
    width: "90%",
    maxWidth: "500px",
    boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
  },
  modalHeader: {
    padding: "20px",
    borderBottom: "1px solid #f0f0f0",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: "20px",
    fontWeight: "bold",
    color: "#333",
    margin: 0,
  },
  closeButton: {
    padding: "5px",
    backgroundColor: "transparent",
    border: "none",
    cursor: "pointer",
    color: "#666",
  },
  modalBody: {
    padding: "20px",
  },
  formGroup: {
    marginBottom: "20px",
  },
  label: {
    display: "block",
    fontSize: "14px",
    fontWeight: "600",
    color: "#333",
    marginBottom: "8px",
  },
  input: {
    width: "100%",
    padding: "12px",
    fontSize: "14px",
    border: "1px solid #ddd",
    borderRadius: "4px",
    boxSizing: "border-box",
  },
  infoBox: {
    padding: "15px",
    backgroundColor: "#f0fdf4",
    border: "1px solid #22c55e",
    borderRadius: "4px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "14px",
    color: "#15803d",
  },
  modalFooter: {
    padding: "20px",
    borderTop: "1px solid #f0f0f0",
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
  },
  cancelButton: {
    padding: "10px 20px",
    backgroundColor: "white",
    color: "#666",
    border: "1px solid #ddd",
    borderRadius: "4px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },
  saveButton: {
    padding: "10px 20px",
    backgroundColor: "#22c55e",
    color: "white",
    border: "none",
    borderRadius: "4px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
  },
};

export default ManageVenues;
