import { createRoot } from "react-dom/client";

import App from "./App";
import "./styles.css";

const root = document.getElementById("root");

if (!root) {
  throw new Error("Combinada no encontro el nodo #root.");
}

createRoot(root).render(<App />);
