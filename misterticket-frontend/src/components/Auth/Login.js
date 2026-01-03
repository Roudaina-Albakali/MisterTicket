import { useState } from "react";
import { authService } from "../../services/api";
import { useNavigate } from "react-router-dom";

function Login() {
  // États pour gérer les champs du formulaire
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // État pour afficher les erreurs
  const [error, setError] = useState("");

  // État pour afficher le chargement
  const [loading, setLoading] = useState(false);

  // Hook pour la navigation entre les pages
  const navigate = useNavigate();

  // Fonction appelée quand le formulaire est soumis
  const handleSubmit = async (e) => {
    e.preventDefault(); // Empêche le rechargement de la page
    setError(""); // Réinitialise les erreurs
    setLoading(true); // Active l'état de chargement

    try {
      // Appel API pour se connecter
      const response = await authService.login(email, password);
      console.log("Login successful:", response);

      // SAUVEGARDER LE TOKEN dans localStorage
      if (response.token) {
        localStorage.setItem("token", response.token);
        console.log("Token sauvegardé:", response.token);
      }

      // Redirection vers la page des événements
      navigate("/events");
    } catch (err) {
      console.error("Login error:", err);
      setError("Email ou mot de passe incorrect");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        {/* Titre principal */}
        <h1 style={styles.title}>MisterTicket</h1>
        <h2 style={styles.subtitle}>Connexion</h2>

        {/* Affichage du message d'erreur si présent */}
        {error && <div style={styles.error}>{error}</div>}

        {/* Formulaire de connexion */}
        <form onSubmit={handleSubmit} style={styles.form}>
          {/* Champ Email */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)} // Met à jour l'état à chaque frappe
              required // Champ obligatoire
              style={styles.input}
              placeholder="votre@email.com"
            />
          </div>

          {/* Champ Mot de passe */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)} // Met à jour l'état à chaque frappe
              required // Champ obligatoire
              style={styles.input}
              placeholder="••••••••"
            />
          </div>

          {/* Bouton de soumission */}
          <button
            type="submit"
            disabled={loading} // Désactive le bouton pendant le chargement
            style={
              loading
                ? { ...styles.button, ...styles.buttonDisabled }
                : styles.button
            }
          >
            {/* Texte du bouton change selon l'état de chargement */}
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </form>

        {/* Lien vers la page d'inscription */}
        <p style={styles.register}>
          Pas encore de compte ?{" "}
          <a href="/register" style={styles.link}>
            S'inscrire
          </a>
        </p>
      </div>
    </div>
  );
}

// Styles CSS en JavaScript
const styles = {
  // Conteneur principal - centré et pleine hauteur
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
    padding: "20px",
  },
  // Carte blanche contenant le formulaire
  card: {
    backgroundColor: "#f9f5f5ff",
    padding: "40px",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(28, 77, 49, 0.1)",
    width: "100%",
    maxWidth: "400px",
  },
  // Titre principal "MisterTicket"
  title: {
    fontSize: "32px",
    fontWeight: "bold",
    color: "rgba(51, 51, 51, 1)",
    marginBottom: "8px",
    textAlign: "center",
  },
  // Sous-titre "Connexion"
  subtitle: {
    fontSize: "24px",
    color: "#666",
    marginBottom: "24px",
    textAlign: "center",
  },
  // Message d'erreur (rouge)
  error: {
    backgroundColor: "#fee",
    color: "#c33",
    padding: "12px",
    borderRadius: "4px",
    marginBottom: "16px",
    border: "1px solid #fcc",
  },
  // Conteneur du formulaire
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  // Groupe label + input
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  // Label des champs
  label: {
    fontSize: "14px",
    fontWeight: "500",
    color: "#333",
  },
  // Style des inputs
  input: {
    padding: "12px",
    fontSize: "16px",
    border: "1px solid #ddd",
    borderRadius: "4px",
    outline: "none",
  },
  // Bouton principal (bleu)
  button: {
    padding: "12px",
    fontSize: "16px",
    fontWeight: "600",
    color: "white",
    backgroundColor: "#e4c425ff",
    border: "none",
    borderRadius: "4px",
    cursor: "pointer",
    marginTop: "8px",
  },
  // Bouton désactivé (gris)
  buttonDisabled: {
    backgroundColor: "#ccc",
    cursor: "not-allowed",
  },
  // Texte "Pas encore de compte ?"
  register: {
    textAlign: "center",
    marginTop: "24px",
    color: "#666",
    fontSize: "14px",
  },
  // Lien "S'inscrire"
  link: {
    color: "#e4c425ff",
    textDecoration: "none",
    fontWeight: "500",
  },
};

export default Login;
