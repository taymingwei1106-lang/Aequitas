import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { PortfolioProvider } from "./context/PortfolioContext";

import App from "./App";
import { applyTheme } from "./theme";
import { setupPwa } from "./pwa";
import { runAutoCheckins } from "./services/autoCheckin";

import "./styles/variables.css";
import "@fontsource-variable/plus-jakarta-sans";
import "./styles/globals.css";

// Apply the saved Light / Dark / Follow-device preference before first paint.
applyTheme();
setupPwa();

// Record any due months for properties with automatic check-ins on, before
// the first screen reads the check-ins.
try {
  runAutoCheckins();
} catch {
  // Never stop the app opening.
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <PortfolioProvider>
        <App />
      </PortfolioProvider>
    </BrowserRouter>
  </React.StrictMode>
);