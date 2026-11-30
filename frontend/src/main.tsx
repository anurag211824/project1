import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AppProvider } from "./context/AppContext.tsx";
import "leaflet/dist/leaflet.css";
import { SocketProvider } from "./context/SocketContext.tsx";

// Every request goes through the API gateway (backend/gateway), which routes
// /api/* and /socket.io to the right microservice.
//   Local dev:  VITE_API_URL=http://localhost:8000  (gateway directly)
//   Docker:     VITE_API_URL is empty -> same origin the page was loaded from
//               (nginx -> gateway1/gateway2). Works for http://localhost, a LAN IP
//               from a phone, or any domain, without rebuilding.
export const API_URL = import.meta.env.VITE_API_URL || window.location.origin;

export const authService = API_URL;
export const restaurantService = API_URL;
export const utilsService = API_URL;
export const realtimeService = API_URL;
export const riderService = API_URL;
export const adminService = API_URL;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GoogleOAuthProvider clientId="658711485036-ejej070ul953i6n43ft72p9175fls0lh.apps.googleusercontent.com">
      <AppProvider>
        <SocketProvider>
          <App />
        </SocketProvider>
      </AppProvider>
    </GoogleOAuthProvider>
  </StrictMode>
);
