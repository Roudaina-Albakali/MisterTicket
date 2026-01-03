import axios from "axios";

const API_URL = "https://localhost:7157/api";

// Instance axios avec configuration de base
const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Intercepteur pour ajouter automatiquement le token JWT à chaque requête
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ============ AUTHENTIFICATION ============

export const authService = {
  // Inscription - Utilise RegisterDto
  register: async (name, email, password) => {
    const response = await api.post("/Auth/register", {
      name,
      email,
      password,
    });
    return response.data;
  },

  // Connexion - Utilise LoginDto et reçoit LoginResponseDto
  login: async (email, password) => {
    const response = await api.post("/Auth/login", {
      email,
      password,
    });

    // Le backend renvoie maintenant { token: "...", user: {...} }
    if (response.data.token) {
      localStorage.setItem("token", response.data.token);

      // AJOUT: Sauvegarder aussi les infos de l'utilisateur
      if (response.data.user) {
        localStorage.setItem("user", JSON.stringify(response.data.user));
      }
    }

    return response.data;
  },

  // Déconnexion
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user"); // AJOUT: Supprimer aussi les infos user
  },

  // Vérifier si l'utilisateur est connecté
  isAuthenticated: () => {
    return !!localStorage.getItem("token");
  },

  // Récupérer le token
  getToken: () => {
    return localStorage.getItem("token");
  },

  // AJOUT: Récupérer les infos de l'utilisateur connecté
  getCurrentUser: () => {
    const userJson = localStorage.getItem("user");
    return userJson ? JSON.parse(userJson) : null;
  },
};

// ============ ÉVÉNEMENTS ============
// Reçoit maintenant EventDto ou EventDetailDto

export const eventService = {
  // Récupérer tous les événements - Retourne List<EventDto>
  getAll: async () => {
    const response = await api.get("/Events");
    return response.data;
  },

  // Récupérer un événement par ID - Retourne EventDetailDto (avec sièges)
  getById: async (id) => {
    const response = await api.get(`/Events/${id}`);
    return response.data;
  },

  // Récupérer les événements à venir - Retourne List<EventDetailDto>
  getUpcoming: async () => {
    const response = await api.get("/Events/upcoming");
    return response.data;
  },

  // Créer un événement (admin uniquement) - Retourne EventDto
  create: async (event) => {
    const response = await api.post("/Events", event);
    return response.data;
  },

  // Modifier un événement (admin uniquement)
  update: async (id, event) => {
    const response = await api.put(`/Events/${id}`, event);
    return response.data;
  },

  // Supprimer un événement (admin uniquement)
  delete: async (id) => {
    const response = await api.delete(`/Events/${id}`);
    return response.data;
  },
};

// ============ SALLES (VENUES) ============

export const venueService = {
  // Récupérer toutes les salles - Retourne List<VenueDto>
  getAll: async () => {
    const response = await api.get("/Venues");
    return response.data;
  },

  // Récupérer une salle par ID - Retourne VenueDto (avec sièges et stats)
  getById: async (id) => {
    const response = await api.get(`/Venues/${id}`);
    return response.data;
  },

  // Récupérer les stats d'une salle (admin uniquement)
  getStats: async (id) => {
    const response = await api.get(`/Venues/${id}/stats`);
    return response.data;
  },

  // Créer une salle (admin uniquement) - Retourne VenueDto
  create: async (venue) => {
    const response = await api.post("/Venues", venue);
    return response.data;
  },

  // Supprimer une salle (admin uniquement)
  delete: async (id) => {
    const response = await api.delete(`/Venues/${id}`);
    return response.data;
  },
};

// ============ SIÈGES (SEATS) ============
// Reçoit maintenant SeatDto (avec state en string: "Free", "Temp", "Paid")

export const seatService = {
  // Récupérer tous les sièges - Retourne List<SeatDto>
  getAll: async () => {
    const response = await api.get("/Seats");
    return response.data;
  },

  // Récupérer un siège par ID - Retourne SeatDto
  getById: async (id) => {
    const response = await api.get(`/Seats/${id}`);
    return response.data;
  },

  // Récupérer les sièges d'une salle - Retourne List<SeatDto>
  getByVenue: async (venueId) => {
    const response = await api.get(`/Seats/venue/${venueId}`);
    return response.data;
  },

  // Récupérer les sièges d'un événement - Retourne List<SeatDto>
  // IMPORTANT: state est maintenant une string ("Free", "Temp", "Paid")
  getByEvent: async (eventId) => {
    const response = await api.get(`/Seats/event/${eventId}`);
    return response.data;
  },

  // Récupérer les sièges disponibles d'une salle - Retourne List<SeatDto>
  getAvailableByVenue: async (venueId) => {
    const response = await api.get(`/Seats/venue/${venueId}/available`);
    return response.data;
  },

  // Créer un siège (admin uniquement) - Retourne SeatDto
  create: async (seat) => {
    const response = await api.post("/Seats", seat);
    return response.data;
  },

  // Générer des sièges automatiquement (admin uniquement)
  generate: async (venueId, rows, seatsPerRow, price) => {
    const response = await api.post("/Seats/generate", {
      venueId,
      rows,
      seatsPerRow,
      price,
    });
    return response.data;
  },

  // Supprimer un siège (admin uniquement)
  delete: async (id) => {
    const response = await api.delete(`/Seats/${id}`);
    return response.data;
  },
};

// ============ RÉSERVATIONS ============
// Reçoit maintenant ReservationDto

export const reservationService = {
  // Récupérer toutes les réservations (admin uniquement) - Retourne List<ReservationDto>
  getAll: async () => {
    const response = await api.get("/Reservations");
    return response.data;
  },

  // Récupérer une réservation par ID - Retourne ReservationDto
  getById: async (id) => {
    const response = await api.get(`/Reservations/${id}`);
    return response.data;
  },

  // Récupérer mes réservations - Retourne List<ReservationDto>
  getMy: async () => {
    const response = await api.get("/Reservations/my");
    return response.data;
  },

  // Créer une réservation - Envoie CreateReservationDto, reçoit ReservationDto
  create: async (reservation) => {
    const response = await api.post("/Reservations", reservation);
    return response.data;
  },

  // Confirmer le paiement d'une réservation
  confirmPayment: async (id) => {
    const response = await api.post(`/Reservations/${id}/confirm-payment`);
    return response.data;
  },

  // Annuler une réservation
  cancel: async (id) => {
    const response = await api.delete(`/Reservations/${id}`);
    return response.data;
  },

  // Traiter le paiement d'une réservation - Envoie PaymentRequestDto, reçoit PaymentResponseDto
  processPayment: async (paymentData) => {
    const response = await api.post("/Payments", paymentData);
    return response.data;
  },
  //  - Télécharger le billet PDF d'une réservation payée
  downloadTicket: async (reservationId) => {
    try {
      const response = await api.get(`/Reservations/${reservationId}/ticket`, {
        responseType: "blob", // Important pour recevoir le fichier binaire
      });

      // Créer un lien de téléchargement temporaire
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Billet-Reservation-${reservationId}.pdf`);
      document.body.appendChild(link);
      link.click();

      // Nettoyer
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);

      return true;
    } catch (error) {
      console.error("Erreur téléchargement billet:", error);
      throw error;
    }
  },
};

export default api;
