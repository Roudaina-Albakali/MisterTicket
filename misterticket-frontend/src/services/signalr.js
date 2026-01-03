import * as signalR from "@microsoft/signalr";
import { authService } from "./api";

// URL du Hub SignalR
const HUB_URL = "https://localhost:7157/hubs/reservation";

// Variable pour stocker la connexion
let connection = null;

// Callbacks pour les événements SignalR
const callbacks = {
  onSeatReserved: [],
  onSeatPaid: [],
  onSeatReleased: [],
};

// Créer et configurer la connexion SignalR
export const createConnection = () => {
  if (connection) {
    return connection;
  }

  const token = authService.getToken();

  // CORRIGÉ : Suppression de skipNegotiation et transport pour laisser SignalR choisir
  connection = new signalR.HubConnectionBuilder()
    .withUrl(HUB_URL, {
      accessTokenFactory: () => token || "",
    })
    .withAutomaticReconnect()
    .configureLogging(signalR.LogLevel.Information)
    .build();

  // Gérer la reconnexion automatique
  connection.onreconnecting((error) => {
    console.log("SignalR reconnecting:", error);
  });

  connection.onreconnected((connectionId) => {
    console.log("SignalR reconnected:", connectionId);
  });

  connection.onclose((error) => {
    console.log("SignalR connection closed:", error);
  });

  // Écouter les événements du serveur
  connection.on("SeatReserved", (data) => {
    console.log("Siège réservé:", data);
    callbacks.onSeatReserved.forEach((callback) => callback(data));
  });

  connection.on("SeatPaid", (data) => {
    console.log("Siège payé:", data);
    callbacks.onSeatPaid.forEach((callback) => callback(data));
  });

  connection.on("SeatReleased", (data) => {
    console.log("Siège libéré:", data);
    callbacks.onSeatReleased.forEach((callback) => callback(data));
  });

  return connection;
};

// Démarrer la connexion SignalR
export const startConnection = async () => {
  try {
    const conn = createConnection();

    if (conn.state === signalR.HubConnectionState.Disconnected) {
      await conn.start();
      console.log("SignalR connected successfully");
    }

    return conn;
  } catch (error) {
    console.error("Error starting SignalR connection:", error);
    throw error;
  }
};

// Arrêter la connexion SignalR
export const stopConnection = async () => {
  try {
    if (
      connection &&
      connection.state !== signalR.HubConnectionState.Disconnected
    ) {
      await connection.stop();
      console.log("SignalR disconnected");
    }
  } catch (error) {
    console.error("Error stopping SignalR connection:", error);
  }
};

// Rejoindre le groupe d'un événement
export const joinEventGroup = async (eventId) => {
  try {
    if (
      connection &&
      connection.state === signalR.HubConnectionState.Connected
    ) {
      await connection.invoke("JoinEventGroup", eventId);
      console.log("Joined event group:", eventId);
    }
  } catch (error) {
    console.error("Error joining event group:", error);
  }
};

// Quitter le groupe d'un événement
export const leaveEventGroup = async (eventId) => {
  try {
    if (
      connection &&
      connection.state === signalR.HubConnectionState.Connected
    ) {
      await connection.invoke("LeaveEventGroup", eventId);
      console.log("Left event group:", eventId);
    }
  } catch (error) {
    console.error("Error leaving event group:", error);
  }
};

// Enregistrer un callback pour les sièges réservés
export const onSeatReserved = (callback) => {
  callbacks.onSeatReserved.push(callback);

  // Retourner une fonction pour se désinscrire
  return () => {
    callbacks.onSeatReserved = callbacks.onSeatReserved.filter(
      (cb) => cb !== callback
    );
  };
};

// Enregistrer un callback pour les sièges payés
export const onSeatPaid = (callback) => {
  callbacks.onSeatPaid.push(callback);

  return () => {
    callbacks.onSeatPaid = callbacks.onSeatPaid.filter((cb) => cb !== callback);
  };
};

// Enregistrer un callback pour les sièges libérés
export const onSeatReleased = (callback) => {
  callbacks.onSeatReleased.push(callback);

  return () => {
    callbacks.onSeatReleased = callbacks.onSeatReleased.filter(
      (cb) => cb !== callback
    );
  };
};

// Obtenir l'état de la connexion
export const getConnectionState = () => {
  if (!connection) {
    return "Not initialized";
  }

  switch (connection.state) {
    case signalR.HubConnectionState.Connected:
      return "Connected";
    case signalR.HubConnectionState.Connecting:
      return "Connecting";
    case signalR.HubConnectionState.Disconnected:
      return "Disconnected";
    case signalR.HubConnectionState.Disconnecting:
      return "Disconnecting";
    case signalR.HubConnectionState.Reconnecting:
      return "Reconnecting";
    default:
      return "Unknown";
  }
};

// Export d'un objet avec des alias pour StadiumMap
const signalRService = {
  connect: startConnection,
  disconnect: stopConnection,
  createConnection,
  startConnection,
  stopConnection,
  joinEventGroup,
  leaveEventGroup,
  onSeatReserved,
  onSeatPaid,
  onSeatReleased,
  onSeatStateChanged: (callback) => {
    onSeatReserved(callback);
    onSeatPaid(callback);
    onSeatReleased(callback);
  },
  getConnectionState,
};

export default signalRService;
