import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Self-hosted so the fonts work offline from the first visit and no visitor's
// address goes to a font service. Latin subsets only.
import "@fontsource/zen-antique/latin-400.css";
import "@fontsource/zen-kaku-gothic-new/latin-500.css";
import "@fontsource/zen-kaku-gothic-new/latin-700.css";
import "@fontsource/zen-kaku-gothic-new/latin-900.css";
import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
