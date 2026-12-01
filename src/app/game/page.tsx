"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { VirtualJoystick } from "@/components/hud/VirtualJoystick";
import { CLEANING_ACTION_LABELS } from "@/game/systems/ObjectInteractionSystem";
import type { SceneFoundationSnapshot } from "@/game/scenes/FoundationBootScene";
import type { InteractionResultEvent } from "@/game/systems/ObjectInteractionSystem";
import type {
  CleaningActionType,
  NearbyObjectInfo,
  ToiletGameplaySummary,
} from "@/types/game.types";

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

const ALL_CLEANING_ACTIONS: CleaningActionType[] = [
  "MOP_FLOOR",
  "SCRUB_TOILET",
  "CLEAN_SINK",
  "EMPTY_TRASH",
  "REFILL_SUPPLIES",
];

export default function GameFoundationPage() {
  const [snapshot, setSnapshot] = useState<SceneFoundationSnapshot | null>(
    null
  );
  const [nearbyObject, setNearbyObject] = useState<NearbyObjectInfo | null>(
    null
  );
  const [lastInteraction, setLastInteraction] =
    useState<InteractionResultEvent | null>(null);
  const [summary, setSummary] = useState<ToiletGameplaySummary>({
    overallCleanliness: 65,
    stamina: 100,
    reputation: 70,
    completedTasksCount: 0,
  });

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

    const onSummary = (event: Event) => {
      const customEvent = event as CustomEvent<ToiletGameplaySummary>;
      if (customEvent.detail) {
        setSummary(customEvent.detail);
      }
    };

    window.addEventListener("ttst:nearby-object", onNearby);
    window.addEventListener("ttst:interaction-result", onInteractionResult);
    window.addEventListener("ttst:toilet-summary", onSummary);

    return () => {
      window.removeEventListener("ttst:nearby-object", onNearby);
      window.removeEventListener("ttst:interaction-result", onInteractionResult);
      window.removeEventListener("ttst:toilet-summary", onSummary);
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

  const dispatchCleaningAction = useCallback((actionType: CleaningActionType) => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:cleaning-action", {
        detail: { actionType },
      })
    );
  }, []);

  return (
    <div className="ttst-shell safe-area-pad flex min-h-dvh flex-col gap-3 bg-slate-950 text-slate-50">
      <header className="ttst-card flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5">
        <div className="space-y-0.5">
          <h1 className="text-sm font-bold tracking-wide text-white sm:text-base">
            TOILET TYCOON: SHIFT TERAKHIR — TAHAP 04: GAMEPLAY TOILET
          </h1>
          <p className="text-xs text-slate-300">
            Zona:{" "}
            <span className="font-semibold text-sky-400">
              {snapshot?.activeZoneLabel ?? "Memuat..."}
            </span>{" "}
            · Kebersihan:{" "}
            <span className="font-semibold text-emerald-400">
              {summary.overallCleanliness}%
            </span>{" "}
            · Stamina:{" "}
            <span className="font-semibold text-amber-300">
              {summary.stamina}%
            </span>{" "}
            · Reputasi: {summary.reputation} · Tugas Selesai:{" "}
            {summary.completedTasksCount}
          </p>
        </div>

        <Link
          href="/"
          className="ttst-btn rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
        >
          Beranda
        </Link>
      </header>

      <main className="relative h-[48dvh] min-h-[290px] w-full flex-1">
        <PhaserGameContainer onSceneReady={handleSceneReady} />
      </main>

      <section
        aria-label="Aksi Kebersihan Toilet"
        className="ttst-card space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-slate-300">
            Objek Terdekat:{" "}
            {nearbyObject ? (
              <span className="font-semibold text-amber-300">
                {nearbyObject.label} ({nearbyObject.stateLabel})
              </span>
            ) : (
              <span className="text-slate-500">
                Dekati bilik toilet, wastafel, tempat sampah, atau rak sabun & tisu
              </span>
            )}
          </p>
          {nearbyObject ? (
            <span className="text-[11px] text-slate-400">
              Lantai {nearbyObject.metrics.floorDirt}% · Kloset{" "}
              {nearbyObject.metrics.toiletGrime}% · Wastafel{" "}
              {nearbyObject.metrics.sinkGrime}% · Sampah{" "}
              {nearbyObject.metrics.trashFill}% · Sabun{" "}
              {nearbyObject.metrics.soapLevel}% · Tisu{" "}
              {nearbyObject.metrics.tissueLevel}%
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_CLEANING_ACTIONS.map((action) => {
            const isAvailable = Boolean(
              nearbyObject && nearbyObject.availableActions.includes(action)
            );
            return (
              <button
                key={action}
                type="button"
                disabled={!isAvailable}
                onClick={() => dispatchCleaningAction(action)}
                className="rounded-lg border border-sky-500/40 bg-slate-800 px-2.5 py-2 text-[11px] font-bold tracking-wide text-sky-200 transition enabled:hover:bg-sky-500/20 enabled:active:scale-95 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-600"
              >
                {CLEANING_ACTION_LABELS[action]}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-400">
          Log Aksi:{" "}
          {lastInteraction
            ? lastInteraction.message
            : "Pilih aksi kebersihan yang menyala atau tekan INTERAKSI [E]."}
        </p>
      </section>

      <section
        aria-label="Kontrol Gerak & Interaksi"
        className="ttst-card flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-3"
      >
        <VirtualJoystick onMoveVector={dispatchMoveVector} />

        <button
          type="button"
          onClick={dispatchInteract}
          disabled={!nearbyObject}
          className="ttst-btn-interact h-14 min-w-28 rounded-xl border border-emerald-400/50 bg-emerald-500 px-4 text-xs font-bold tracking-wide text-slate-950 transition enabled:active:scale-95 disabled:cursor-not-allowed disabled:border-slate-700 disabled:bg-slate-800 disabled:text-slate-500"
        >
          {nearbyObject ? "INTERAKSI [E]" : "DEKATI OBJEK"}
        </button>
      </section>
    </div>
  );
}
