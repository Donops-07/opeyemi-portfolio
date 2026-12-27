import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/layout.css";
import "./styles/views.css";
import "./styles/pa.css";
import { App } from "./App.js";

const container = document.getElementById("root");
if (!container) {
  throw new Error("Root container #root not found in document.");
}

createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
