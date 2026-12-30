import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import "./styles/brand-tools.css";

window.addEventListener("vite:preloadError", () => {
  // After a new version is published an open tab may ask for an old file: load the page once more
  const last = Number(sessionStorage.getItem("hn-reload") || 0);
  if (Date.now() - last > 20000) { sessionStorage.setItem("hn-reload", String(Date.now())); window.location.reload(); }
});

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
