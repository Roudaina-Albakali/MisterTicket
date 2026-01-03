import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Calendar,
  MapPin,
  Save,
  X,
} from "lucide-react";
import { eventService, venueService, authService } from "../../services/api";

function ManageEvents() {
  const navigate = useNavigate();

  // États
  const [events, setEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    date: "",
    venueId: "",
  });

  // Vérifier que l'utilisateur est admin
  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user || user.role !== "Admin") {
      alert("Accès réservé aux administrateurs");
      navigate("/events");
      return;
    }
    loadData();
  }, [navigate]);

  // Charger les événements et les stades
  const loadData = async () => {
    try {
      setLoading(true);
      const [eventsData, venuesData] = await Promise.all([
        eventService.getAll(),
        venueService.getAll(),
      ]);
      setEvents(eventsData);
      setVenues(venuesData);
    } catch (err) {
      console.error("Erreur chargement données:", err);
      alert("Erreur lors du chargement des données");
    } finally {
      setLoading(false);
    }
  };

  // Ouvrir le formulaire de création
  const handleCreate = () => {
    setEditingEvent(null);
    setFormData({ title: "", date: "", venueId: "" });
    setShowForm(true);
  };

  // Ouvrir le formulaire d'édition
  const handleEdit = (event) => {
    setEditingEvent(event);
    setFormData({
      title: event.title,
      date: event.date.substring(0, 16), // Format: YYYY-MM-DDTHH:mm
      venueId: event.venueId.toString(),
    });
    setShowForm(true);
  };

  // Sauvegarder (créer ou modifier)
  const handleSave = async () => {
    // Validation
    if (!formData.title || !formData.date || !formData.venueId) {
      alert("Veuillez remplir tous les champs");
      return;
    }

    try {
      const eventData = {
        id: editingEvent ? editingEvent.id : 0,
        title: formData.title,
        date: new Date(formData.date).toISOString(),
        venueId: parseInt(formData.venueId),
      };

      if (editingEvent) {
        // Modification
        await eventService.update(editingEvent.id, eventData);
        alert("Événement modifié avec succès");
      } else {
        // Création
        await eventService.create(eventData);
        alert("Événement créé avec succès");
      }

      setShowForm(false);
      loadData();
    } catch (err) {
      console.error("Erreur sauvegarde:", err);
      alert("Erreur lors de la sauvegarde");
    }
  };

  // Supprimer un événement
  const handleDelete = async (eventId) => {
    if (!window.confirm("Voulez-vous vraiment supprimer cet événement ?")) {
      return;
    }

    try {
      await eventService.delete(eventId);
      alert("Événement supprimé avec succès");
      loadData();
    } catch (err) {
      console.error("Erreur suppression:", err);
      alert("Erreur lors de la suppression");
    }
  };

  // Annuler
  const handleCancel = () => {
    setShowForm(false);
    setEditingEvent(null);
    setFormData({ title: "", date: "", venueId: "" });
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
        <h1 style={styles.title}>Gestion des événements</h1>
        <button onClick={handleCreate} style={styles.createButton}>
          <Plus size={20} style={{ marginRight: "8px" }} />
          Créer un événement
        </button>
      </div>

      {/* Formulaire (modal) */}
      {showForm && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>
                {editingEvent ? "Modifier l'événement" : "Créer un événement"}
              </h2>
              <button onClick={handleCancel} style={styles.closeButton}>
                <X size={24} />
              </button>
            </div>

            <div style={styles.modalBody}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Titre de l'événement</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="Match FC Lions vs Tigers"
                  style={styles.input}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Date et heure</label>
                <input
                  type="datetime-local"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  style={styles.input}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Stade / Salle</label>
                <select
                  value={formData.venueId}
                  onChange={(e) =>
                    setFormData({ ...formData, venueId: e.target.value })
                  }
                  style={styles.select}
                >
                  <option value="">Sélectionner un stade</option>
                  {venues.map((venue) => (
                    <option key={venue.id} value={venue.id}>
                      {venue.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={styles.modalFooter}>
              <button onClick={handleCancel} style={styles.cancelButton}>
                Annuler
              </button>
              <button onClick={handleSave} style={styles.saveButton}>
                <Save size={20} style={{ marginRight: "8px" }} />
                {editingEvent ? "Modifier" : "Créer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Liste des événements */}
      <div style={styles.content}>
        {events.length === 0 ? (
          <div style={styles.emptyState}>
            <Calendar size={64} color="#ccc" />
            <p style={styles.emptyText}>Aucun événement</p>
            <button onClick={handleCreate} style={styles.createButton}>
              <Plus size={20} style={{ marginRight: "8px" }} />
              Créer le premier événement
            </button>
          </div>
        ) : (
          <div style={styles.grid}>
            {events.map((event) => (
              <div key={event.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <h3 style={styles.cardTitle}>{event.title}</h3>
                  <div style={styles.cardActions}>
                    <button
                      onClick={() => handleEdit(event)}
                      style={styles.editButton}
                      title="Modifier"
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(event.id)}
                      style={styles.deleteButton}
                      title="Supprimer"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div style={styles.cardBody}>
                  <div style={styles.infoRow}>
                    <Calendar size={16} color="#666" />
                    <span style={styles.infoText}>
                      {new Date(event.date).toLocaleString("fr-FR")}
                    </span>
                  </div>

                  <div style={styles.infoRow}>
                    <MapPin size={16} color="#666" />
                    <span style={styles.infoText}>
                      {event.venueName || "Stade non défini"}
                    </span>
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
  cardTitle: {
    fontSize: "18px",
    fontWeight: "bold",
    color: "#333",
    margin: 0,
  },
  cardActions: {
    display: "flex",
    gap: "10px",
  },
  editButton: {
    padding: "8px",
    backgroundColor: "#3b82f6",
    color: "white",
    border: "none",
    borderRadius: "4px",
    cursor: "pointer",
    display: "flex",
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
  infoRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "10px",
  },
  infoText: {
    fontSize: "14px",
    color: "#666",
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
  select: {
    width: "100%",
    padding: "12px",
    fontSize: "14px",
    border: "1px solid #ddd",
    borderRadius: "4px",
    boxSizing: "border-box",
    backgroundColor: "white",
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

export default ManageEvents;
