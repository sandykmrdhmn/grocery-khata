import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./dashboard-overrides.css";
import "./expense-overrides.css";
import "./settings-overrides.css";
import "./theme-overrides.css";
import "./grocery-overrides.css";
import "./premium-motion.css";
import "./design-system-overrides.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
