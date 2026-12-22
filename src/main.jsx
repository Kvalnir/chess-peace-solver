import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Self-hosted so the fonts work offline from the first visit and no visitor's
// address goes to a font service. Latin subsets only.
import "@fontsource/crimson-pro/latin-600.css";
import "@fontsource/source-sans-3/latin-400.css";
import "@fontsource/source-sans-3/latin-600.css";
import "@fontsource/jetbrains-mono/latin-700.css";
import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
