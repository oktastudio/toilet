"use client";

import React, { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { SceneFoundationSnapshot } from "@/game/scenes/FoundationBootScene";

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

  const handleSceneReady = useCallback((nextSnapshot: SceneFoundationSnapshot) => {
    setSnapshot(nextSnapshot);
  }, []);

  const dispatchTouchDirection = (x: number, y: number) => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:touch-move", {
        detail: { x, y },
      })
    );
  };

  return (
    <div className="safe-area-pad flex min-h-dvh flex-col gap-3 bg-slate-950 text-slate-50">
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5">
        <div>
          <h1 className="text-sm font-bold tracking-wide text-white sm:text-base">
            TOILET TYCOON: SHIFT TERAKHIR — TAHAP 02: DUNIA SPBU
          </h1>
          <p className="text-xs text-slate-300">
            Zona:{" "}
            <span className="font-semibold text-sky-400">
              {snapshot?.activeZoneLabel ?? "Memuat..."}
            </span>{" "}
            · Posisi: ({snapshot?.playerX ?? 0}, {snapshot?.playerY ?? 0}) ·
            Collider: {snapshot?.obstacleCount ?? 0} · Zoom:{" "}
            {snapshot?.cameraZoom ?? 1}x
          </p>
        </div>

        <Link
          href="/"
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
        >
          Beranda
        </Link>
      </header>

      <main className="relative h-[58dvh] min-h-[340px] w-full flex-1">
        <PhaserGameContainer onSceneReady={handleSceneReady} />
      </main>

      <section
        aria-label="Kontrol Gerak Sentuh"
        className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-3"
      >
        <p className="text-xs text-slate-300">
          Gunakan WASD / Panah pada keyboard atau tombol arah sentuh untuk
          menjelajahi toilet, kasir, gudang, ruang petugas, warung, parkir, dan
          kanopi SPBU dengan deteksi tabrakan.
        </p>

        <div className="grid grid-cols-3 gap-1.5 select-none">
          <div />
          <button
            type="button"
            onPointerDown={() => dispatchTouchDirection(0, -1)}
            onPointerUp={() => dispatchTouchDirection(0, 0)}
            onPointerLeave={() => dispatchTouchDirection(0, 0)}
            onPointerCancel={() => dispatchTouchDirection(0, 0)}
            className="h-11 w-11 rounded-lg bg-slate-800 text-xs font-bold text-white active:bg-sky-500 active:text-slate-950"
          >
            ATAS
          </button>
          <div />
          <button
            type="button"
            onPointerDown={() => dispatchTouchDirection(-1, 0)}
            onPointerUp={() => dispatchTouchDirection(0, 0)}
            onPointerLeave={() => dispatchTouchDirection(0, 0)}
            onPointerCancel={() => dispatchTouchDirection(0, 0)}
            className="h-11 w-11 rounded-lg bg-slate-800 text-xs font-bold text-white active:bg-sky-500 active:text-slate-950"
          >
            KIRI
          </button>
          <button
            type="button"
            onPointerDown={() => dispatchTouchDirection(0, 1)}
            onPointerUp={() => dispatchTouchDirection(0, 0)}
            onPointerLeave={() => dispatchTouchDirection(0, 0)}
            onPointerCancel={() => dispatchTouchDirection(0, 0)}
            className="h-11 w-11 rounded-lg bg-slate-800 text-xs font-bold text-white active:bg-sky-500 active:text-slate-950"
          >
            BAWAH
          </button>
          <button
            type="button"
            onPointerDown={() => dispatchTouchDirection(1, 0)}
            onPointerUp={() => dispatchTouchDirection(0, 0)}
            onPointerLeave={() => dispatchTouchDirection(0, 0)}
            onPointerCancel={() => dispatchTouchDirection(0, 0)}
            className="h-11 w-11 rounded-lg bg-slate-800 text-xs font-bold text-white active:bg-sky-500 active:text-slate-950"
          >
            KANAN
          </button>
        </div>
      </section>
    </div>
  );
}
