"use client";
import { useEffect } from "react";

export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        // Each online open re-caches every screen, so offline always has the latest.
        if (navigator.onLine) reg.active?.postMessage("warm");
      })
      .catch(() => {});
  }, []);
  return null;
}
