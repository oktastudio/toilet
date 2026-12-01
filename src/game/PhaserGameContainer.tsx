"use client";

import React, { useEffect, useRef, useState } from "react";
import type Phaser from "phaser";
import type { SceneFoundationSnapshot } from "@/game/scenes/FoundationBootScene";

interface PhaserGameContainerProps {
  onSceneReady?: (snapshot: SceneFoundationSnapshot) => void;
}

export function PhaserGameContainer({ onSceneReady }: PhaserGameContainerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [isMounted, setIsMounted] = useState(false);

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

      const [{ default: PhaserModule }, { createPhaserGameConfig }] =
        await Promise.all([
          import("phaser"),
          import("@/game/config/phaser.config"),
        ]);

      if (isCancelled || !containerRef.current || gameRef.current) {
        return;
      }

      const rect = containerRef.current.getBoundingClientRect();
      const config = createPhaserGameConfig(
        containerRef.current,
        rect.width || 800,
        rect.height || 480
      );

      const game = new PhaserModule.Game(config);
      gameRef.current = game;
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
    </div>
  );
}
