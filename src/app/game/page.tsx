"use client";

import React, { useCallback, useEffect, useState } from "react";
import nextDynamic from "next/dynamic";
import Link from "next/link";
import { VirtualJoystick } from "@/components/hud/VirtualJoystick";
import {
  ALL_CLEANING_ACTIONS,
  CLEANING_ACTION_LABELS,
} from "@/config/cleaning.config";
import { formatRupiah } from "@/config/economy.config";
import type { SceneFoundationSnapshot } from "@/game/scenes/FoundationBootScene";
import type { InteractionResultEvent } from "@/game/systems/ObjectInteractionSystem";
import type {
  CleaningActionType,
  NearbyObjectInfo,
  TimeAndWorldSummary,
  ToiletGameplaySummary,
  VisitorGameplaySummary,
} from "@/types/game.types";

export const dynamic = "force-dynamic";

const PhaserGameContainer = nextDynamic(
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
  const [summary, setSummary] = useState<ToiletGameplaySummary>({
    overallCleanliness: 65,
    stamina: 100,
    reputation: 70,
    completedTasksCount: 0,
  });
  const [visitorSummary, setVisitorSummary] = useState<VisitorGameplaySummary>({
    activeVisitors: 0,
    queueLength: 0,
    servedCount: 0,
    complaintCount: 0,
    earnedIdr: 0,
    recentLogs: [],
  });
  const [timeSummary, setTimeSummary] = useState<TimeAndWorldSummary>({
    day: 1,
    minuteOfDay: 1260,
    clockLabel: "Hari 1 · 21:00",
    shift: "TERAKHIR",
    timeOfDay: "MALAM",
    weather: "CERAH",
    timeScale: 1,
    activeEvent: null,
    eventHistory: [],
  });

  const handleSceneReady = useCallback((nextSnapshot: SceneFoundationSnapshot) => {
    setSnapshot(nextSnapshot);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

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

    const onVisitorSummary = (event: Event) => {
      const customEvent = event as CustomEvent<VisitorGameplaySummary>;
      if (customEvent.detail) {
        setVisitorSummary(customEvent.detail);
      }
    };

    const onTimeSummary = (event: Event) => {
      const customEvent = event as CustomEvent<TimeAndWorldSummary>;
      if (customEvent.detail) {
        setTimeSummary(customEvent.detail);
      }
    };

    window.addEventListener("ttst:nearby-object", onNearby);
    window.addEventListener("ttst:interaction-result", onInteractionResult);
    window.addEventListener("ttst:toilet-summary", onSummary);
    window.addEventListener("ttst:visitor-summary", onVisitorSummary);
    window.addEventListener("ttst:time-summary", onTimeSummary);

    return () => {
      window.removeEventListener("ttst:nearby-object", onNearby);
      window.removeEventListener("ttst:interaction-result", onInteractionResult);
      window.removeEventListener("ttst:toilet-summary", onSummary);
      window.removeEventListener("ttst:visitor-summary", onVisitorSummary);
      window.removeEventListener("ttst:time-summary", onTimeSummary);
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

  const dispatchTimeScale = useCallback((scale: number) => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:set-time-scale", {
        detail: { scale },
      })
    );
  }, []);

  const dispatchNextShift = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(new CustomEvent("ttst:next-shift"));
  }, []);

  const dispatchRandomEvent = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:trigger-event", {
        detail: {},
      })
    );
  }, []);

  return (
    <div className="ttst-shell safe-area-pad flex min-h-dvh flex-col gap-2.5 bg-slate-950 text-slate-50">
      <header className="ttst-card flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5">
        <div className="space-y-0.5">
          <h1 className="text-sm font-bold tracking-wide text-white sm:text-base">
            TOILET TYCOON: SHIFT TERAKHIR — TAHAP 06: WAKTU & KEJADIAN
          </h1>
          <p className="text-xs text-slate-300">
            <span className="font-semibold text-amber-300">
              {timeSummary.clockLabel}
            </span>{" "}
            · Shift:{" "}
            <span className="font-semibold text-sky-400">
              {timeSummary.shift}
            </span>{" "}
            · Waktu: {timeSummary.timeOfDay} · Cuaca:{" "}
            <span className="font-semibold text-cyan-300">
              {timeSummary.weather}
            </span>{" "}
            · Zona: {snapshot?.activeZoneLabel ?? "Memuat..."}
          </p>
          <p className="text-xs text-slate-300">
            Kebersihan:{" "}
            <span className="font-semibold text-emerald-400">
              {summary.overallCleanliness}%
            </span>{" "}
            · Stamina:{" "}
            <span className="font-semibold text-amber-300">
              {summary.stamina}%
            </span>{" "}
            · Reputasi: {summary.reputation} · Antrean:{" "}
            {visitorSummary.queueLength} · Terlayani: {visitorSummary.servedCount}{" "}
            · Komplain: {visitorSummary.complaintCount} · Masuk:{" "}
            <span className="font-semibold text-emerald-300">
              {formatRupiah(visitorSummary.earnedIdr)}
            </span>
          </p>
        </div>

        <Link
          href="/"
          className="ttst-btn rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
        >
          Beranda
        </Link>
      </header>

      <section
        aria-label="Kontrol Waktu & Kejadian Acak"
        className="ttst-card flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => dispatchTimeScale(0)}
            className={`rounded-md border px-2.5 py-1 font-semibold ${
              timeSummary.timeScale === 0
                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                : "border-slate-700 bg-slate-800 text-slate-300"
            }`}
          >
            Jeda
          </button>
          <button
            type="button"
            onClick={() => dispatchTimeScale(1)}
            className={`rounded-md border px-2.5 py-1 font-semibold ${
              timeSummary.timeScale === 1
                ? "border-sky-400 bg-sky-500/20 text-sky-200"
                : "border-slate-700 bg-slate-800 text-slate-300"
            }`}
          >
            1x
          </button>
          <button
            type="button"
            onClick={() => dispatchTimeScale(4)}
            className={`rounded-md border px-2.5 py-1 font-semibold ${
              timeSummary.timeScale === 4
                ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                : "border-slate-700 bg-slate-800 text-slate-300"
            }`}
          >
            4x Cepat
          </button>
          <button
            type="button"
            onClick={dispatchNextShift}
            className="rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 font-semibold text-slate-100 hover:bg-slate-700"
          >
            Shift Berikutnya
          </button>
          <button
            type="button"
            onClick={dispatchRandomEvent}
            className="rounded-md border border-purple-400/50 bg-purple-500/15 px-2.5 py-1 font-semibold text-purple-200 hover:bg-purple-500/25"
          >
            Picu Kejadian Acak
          </button>
        </div>

        <p className="text-slate-300">
          Kejadian:{" "}
          {timeSummary.activeEvent ? (
            <span className="font-semibold text-purple-300">
              {timeSummary.activeEvent.title} — {timeSummary.activeEvent.message}
            </span>
          ) : (
            <span className="text-slate-500">Belum ada kejadian aktif</span>
          )}
        </p>
      </section>

      <main className="relative h-[40dvh] min-h-[250px] w-full flex-1">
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
            : visitorSummary.recentLogs[0]?.message ??
              "Menunggu aktivitas shift, pengunjung, atau kejadian."}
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
