"use client";

import React, { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegistrar() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    setIsOnline(window.navigator.onLine);

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(
        (window.navigator as Navigator & { standalone?: boolean }).standalone
      );
    setIsInstalled(standalone);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    if ("serviceWorker" in window.navigator) {
      window.navigator.serviceWorker.register("/sw.js").catch(() => {
        // Gagal registrasi SW tidak menghentikan gameplay utama
      });
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      return;
    }
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  if (isOnline && !deferredPrompt && !isInstalled) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed right-3 bottom-3 z-50 flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/95 px-3 py-2 text-[11px] text-slate-200 shadow-lg backdrop-blur"
    >
      <span
        className={`h-2 w-2 rounded-full ${
          isOnline ? "bg-emerald-400" : "bg-amber-400"
        }`}
      />
      <span>
        {!isOnline
          ? "Mode Offline Aktif"
          : isInstalled
            ? "Aplikasi Terpasang"
            : "Siap Diinstal"}
      </span>
      {deferredPrompt ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className="rounded-md bg-sky-500 px-2 py-0.5 font-bold text-slate-950 hover:bg-sky-400"
        >
          Instal
        </button>
      ) : null}
    </div>
  );
}
