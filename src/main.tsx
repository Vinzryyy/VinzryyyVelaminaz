import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import "@/index.css";
import App from "@/App";
import { observeWebVitals } from "@/lib/analytics";
import { splashIsDue } from "@/lib/splash";
import { preloadPage } from "@/pages";

/** A connection slower than this gets to see the spinner. */
const SPINNER_AFTER_MS = 1000;

const root = createRoot(document.getElementById("root")!);
const start = () =>
  root.render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );

if (splashIsDue()) {
  // The opening stamp covers the loading, so there's nothing to wait for
  start();
} else {
  // The page's own code first, then draw it in one go: a spinner that has
  // appeared stays up for 300 ms, also when the page is there sooner.
  const tooSlow = new Promise((done) => setTimeout(done, SPINNER_AFTER_MS));
  Promise.race([preloadPage(window.location.pathname), tooSlow]).then(start, start);
}

// Track Core Web Vitals (LCP, CLS, FCP) locally
observeWebVitals();

// Register service worker for offline gallery viewing
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    // Checked before registering: once the new SW activates it claims this page,
    // so `controller` is set by then even on a first visit.
    const replacingOldSW = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register("/sw.js").then((reg) => {
      // When a new SW replaces an old one, reload to pick up the latest version.
      // Not on a first visit: there's nothing stale, and reloading would
      // download the whole page twice.
      reg.addEventListener("updatefound", () => {
        const newSW = reg.installing;
        if (!newSW || !replacingOldSW) return;
        newSW.addEventListener("statechange", () => {
          if (newSW.state === "activated") {
            window.location.reload();
          }
        });
      });
    }).catch((e) => console.warn("SW registration failed:", e));
  });
}
