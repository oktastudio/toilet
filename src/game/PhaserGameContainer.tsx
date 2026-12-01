"use client";

import React, { useEffect, useRef, useState } from "react";
import type Phaser from "phaser";
import type { SceneFoundationSnapshot } from "@/game/scenes/FoundationBootScene";

interface PhaserGameContainerProps {
  onSceneReady?: (snapshot: SceneFoundationSnapshot) => void;
}

type PhaserModuleShape = typeof Phaser & {
  default?: typeof Phaser;
};

export function PhaserGameContainer({ onSceneReady }: PhaserGameContainerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted || typeof window === "undefined") {
      return;
    }

    let isCancelled = false;

    const handleSceneReady = (event: Event) => {
      const customEvent = event as CustomEvent<SceneFoundationSnapshot>;
      if (customEvent.detail && onSceneReady) {
        onSceneReady(customEvent.detail);
      }
    };

    window.addEventListener("ttst:scene-ready", handleSceneReady);

    const initPhaser = async () => {
      if (!containerRef.current || gameRef.current) {
        return;
      }

      try {
        setLoadError(null);

        const [rawPhaserModule, { createPhaserGameConfig }] = await Promise.all([
          import("phaser") as Promise<PhaserModuleShape>,
          import("@/game/config/phaser.config"),
        ]);

        if (isCancelled || !containerRef.current || gameRef.current) {
          return;
        }

        const GameConstructor =
          rawPhaserModule.Game ?? rawPhaserModule.default?.Game;

        if (!GameConstructor) {
          throw new Error("Konstruktor Phaser.Game tidak ditemukan pada modul.");
        }

        const rect = containerRef.current.getBoundingClientRect();
        const config = createPhaserGameConfig(
          containerRef.current,
          rect.width || 800,
          rect.height || 480
        );

        const game = new GameConstructor(config);
        gameRef.current = game;
      } catch (err) {
        if (!isCancelled) {
          const message =
            err instanceof Error
              ? err.message
              : "Gagal menginisialisasi Phaser 3.";
          setLoadError(message);
        }
      }
    };

    void initPhaser();

    return () => {
      isCancelled = true;
      window.removeEventListener("ttst:scene-ready", handleSceneReady);
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [isMounted, onSceneReady]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
      <div
        ref={containerRef}
        className="h-full w-full touch-none select-none"
        aria-label="Kanvas Dunia Game Toilet Tycoon Shift Terakhir"
      />
      {loadError ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/90 p-4 text-center text-xs text-rose-300">
          {loadError}
        </div>
      ) : null}
    </div>
  );
}
