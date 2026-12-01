"use client";

import { useEffect } from "react";

export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (!("serviceWorker" in navigator)) {
      return;
    }

    const registerWorker = async () => {
      try {
        await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      } catch (error) {
        console.error("Gagal mendaftarkan Service Worker:", error);
      }
    };

    if (document.readyState === "complete") {
      void registerWorker();
    } else {
      window.addEventListener("load", registerWorker, { once: true });
      return () => {
        window.removeEventListener("load", registerWorker);
      };
    }
  }, []);

  return null;
}
