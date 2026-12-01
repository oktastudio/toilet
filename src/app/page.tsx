"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { VirtualJoystick } from "@/components/hud/VirtualJoystick";
import type { SceneFoundationSnapshot } from "@/game/scenes/FoundationBootScene";
import type { InteractionResultEvent } from "@/game/systems/ObjectInteractionSystem";
import type { NearbyObjectInfo } from "@/types/game.types";

const PhaserGameContainer = dynamic(
  () =>
    import("@/game/PhaserGameContainer").then(
      (mod) => mod.PhaserGameContainer
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-xs text-slate-300">
        Memuat mesin game Phaser 3...
      </div>
    ),
  }
);

export default function GameFoundationPage() {
  const [snapshot, setSnapshot] = useState<SceneFoundationSnapshot | null>(
    null
  );
  const [nearbyObject, setNearbyObject] = useState<NearbyObjectInfo | null>(
    null
  );
  const [lastInteraction, setLastInteraction] =
    useState<InteractionResultEvent | null>(null);

  const handleSceneReady = useCallback((nextSnapshot: SceneFoundationSnapshot) => {
    setSnapshot(nextSnapshot);
  }, []);

  useEffect(() => {
    const onNearby = (event: Event) => {
      const customEvent = event as CustomEvent<NearbyObjectInfo | null>;
      setNearbyObject(customEvent.detail ?? null);
    };

    const onInteractionResult = (event: Event) => {
      const customEvent = event as CustomEvent<InteractionResultEvent>;
      if (customEvent.detail) {
        setLastInteraction(customEvent.detail);
      }
    };

    window.addEventListener("ttst:nearby-object", onNearby);
    window.addEventListener("ttst:interaction-result", onInteractionResult);

    return () => {
      window.removeEventListener("ttst:nearby-object", onNearby);
      window.removeEventListener("ttst:interaction-result", onInteractionResult);
    };
  }, []);

  const dispatchMoveVector = useCallback((x: number, y: number) => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:touch-move", {
        detail: { x, y },
      })
    );
  }, []);

  const dispatchInteract = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(new CustomEvent("ttst:interact"));
  }, []);

  return (
    <div className="ttst-shell safe-area-pad flex min-h-dvh flex-col gap-3 bg-slate-950 text-slate-50">
      <header className="ttst-card flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5">
        <div>
          <h1 className="text-sm font-bold tracking-wide text-white sm:text-base">
            TOILET TYCOON: SHIFT TERAKHIR — TAHAP 03: KARAKTER & INTERAKSI
          </h1>
          <p className="text-xs text-slate-300">
            Zona:{" "}
            <span className="font-semibold text-sky-400">
              {snapshot?.activeZoneLabel ?? "Memuat..."}
            </span>{" "}
            · Arah: {snapshot?.facing ?? "DOWN"} ·{" "}
            {snapshot?.isMoving ? "Bergerak" : "Diam"} · Posisi: (
            {snapshot?.playerX ?? 0}, {snapshot?.playerY ?? 0})
          </p>
        </div>

        <Link
          href="/"
          className="ttst-btn rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
        >
          Beranda
        </Link>
      </header>

      <main className="relative h-[54dvh] min-h-[320px] w-full flex-1">
        <PhaserGameContainer onSceneReady={handleSceneReady} />
      </main>

      <section
        aria-label="Status Objek & Kontrol Pemain"
        className="ttst-card flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 sm:flex-row sm:items-center"
      >
        <div className="space-y-1 text-xs">
          <p className="text-slate-300">
            Objek Terdekat:{" "}
            {nearbyObject ? (
              <span className="font-semibold text-amber-300">
                {nearbyObject.label} ({nearbyObject.stateLabel})
              </span>
            ) : (
              <span className="text-slate-500">
                Tidak ada objek dalam jangkauan
              </span>
            )}
          </p>
          <p className="text-slate-400">
            Log Interaksi:{" "}
            {lastInteraction
              ? lastInteraction.message
              : "Dekati objek lalu tekan tombol INTERAKSI atau E."}
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <VirtualJoystick onMoveVector={dispatchMoveVector} />

          <button
            type="button"
            onClick={dispatchInteract}
            disabled={!nearbyObject}
            className="ttst-btn-interact h-14 min-w-28 rounded-xl border border-emerald-400/50 bg-emerald-500 px-4 text-xs font-bold tracking-wide text-slate-950 transition enabled:active:scale-95 disabled:cursor-not-allowed disabled:border-slate-700 disabled:bg-slate-800 disabled:text-slate-500"
          >
            {nearbyObject ? "INTERAKSI [E]" : "DEKATI OBJEK"}
          </button>
        </div>
      </section>
    </div>
  );
}
