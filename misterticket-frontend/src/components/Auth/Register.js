import { useState } from "react";
import { authService } from "../../services/api";
import { useNavigate } from "react-router-dom";

function Register() {
  // États pour gérer les champs du formulaire
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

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

    // Validation : vérifier que les mots de passe correspondent
    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }

    // Validation : vérifier la longueur du mot de passe
    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères");
      return;
    }

    setLoading(true); // Active l'état de chargement
    try {
      // Appel API pour créer le compte
      await authService.register(name, email, password);
      console.log("Registration successful");

      // Connecter automatiquement l'utilisateur après l'inscription
      const loginResponse = await authService.login(email, password); // ← AJOUTÉ const
      if (loginResponse.token) {
        localStorage.setItem("token", loginResponse.token);
        console.log("Token sauvegardé:", loginResponse.token);
      }

      // Redirection vers la page des événements
      navigate("/events");
    } catch (err) {
      // En cas d'erreur, on affiche un message
      console.error("Registration error:", err);
      setError(err.response?.data || "Erreur lors de l'inscription");
    } finally {
      // On désactive le chargement dans tous les cas
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        {/* Titre principal */}
        <h1 style={styles.title}>MisterTicket</h1>
        <h2 style={styles.subtitle}>Créer un compte</h2>

        {/* Affichage du message d'erreur si présent */}
        {error && <div style={styles.error}>{error}</div>}

        {/* Formulaire d'inscription */}
        <form onSubmit={handleSubmit} style={styles.form}>
          {/* Champ Nom complet */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>Nom complet</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)} // Met à jour l'état à chaque frappe
              required // Champ obligatoire
              style={styles.input}
              placeholder="Jean Dupont"
            />
          </div>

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
              minLength={6} // Minimum 6 caractères
            />
          </div>

          {/* Champ Confirmation mot de passe */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>Confirmer le mot de passe</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)} // Met à jour l'état à chaque frappe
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
            {loading ? "Inscription..." : "S'inscrire"}
          </button>
        </form>

        {/* Lien vers la page de connexion */}
        <p style={styles.login}>
          Déjà un compte ?{" "}
          <a href="/login" style={styles.link}>
            Se connecter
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
    padding: "40px",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    width: "100%",
    maxWidth: "400px",
  },
  // Titre principal "MisterTicket"
  title: {
    fontSize: "32px",
    fontWeight: "bold",
    color: "#333",
    marginBottom: "8px",
    textAlign: "center",
  },
  // Sous-titre "Créer un compte"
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
  // Bouton principal (vert pour inscription)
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
  // Texte "Déjà un compte ?"
  login: {
    textAlign: "center",
    marginTop: "24px",
    color: "#666",
    fontSize: "14px",
  },
  // Lien "Se connecter"
  link: {
    color: "#e4c425ff",
    textDecoration: "none",
    fontWeight: "500",
  },
};

export default Register;
