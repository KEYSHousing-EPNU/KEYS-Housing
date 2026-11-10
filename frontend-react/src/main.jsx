import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import "./animations.css";
import App from "./App.jsx";
import { FavProvider } from "./store.jsx";
import { AuthProvider } from "./auth.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <FavProvider>
          <App />
        </FavProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
