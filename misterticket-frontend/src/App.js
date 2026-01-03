import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Auth/Login";
import Register from "./components/Auth/Register";
import EventsList from "./components/Events/EventsList";
import StadiumMap from "./components/Stadium/StadiumMap.js";
import Payment from "./components/Payment/Payment";
import MyReservations from "./components/Reservation/MyReservations";
import AdminDashboard from "./components/Admin/AdminDashboard";
import ManageEvents from "./components/Admin/ManageEvents";
import ManageVenues from "./components/Admin/ManageVenues";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Route par defaut - redirige vers login */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Route de connexion */}
        <Route path="/login" element={<Login />} />

        {/* Route d'inscription */}
        <Route path="/register" element={<Register />} />

        {/* Route des evenements - affiche la liste */}
        <Route path="/events" element={<EventsList />} />

        {/* Route de la carte du stade - selection de sieges */}
        <Route path="/event/:eventId/seats" element={<StadiumMap />} />

        {/* Route de paiement */}
        <Route path="/payment/:reservationId" element={<Payment />} />

        {/* Route - Mes réservations */}
        <Route path="/my-reservations" element={<MyReservations />} />

        {/*  - Admin */}
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/events" element={<ManageEvents />} />
        <Route path="/admin/venues" element={<ManageVenues />} />

        {/* Route 404 - page non trouvee */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
