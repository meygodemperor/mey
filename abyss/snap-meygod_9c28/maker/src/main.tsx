import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { ensureMakerFonts } from "./lib/fonts";

// Start the display-face loads immediately so canvas metrics are correct
// on first paint (the GOD fix).
ensureMakerFonts();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
