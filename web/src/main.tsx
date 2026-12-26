import "@/shared/palette.css";
import "@/shared/base.css";
import "@/shared/controls.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "@/app/App";
import { loadTypefaces } from "@/shared/typeface";

const container = document.getElementById("root");
if (container === null) throw new Error("the page has no place for the game");

await loadTypefaces();

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
