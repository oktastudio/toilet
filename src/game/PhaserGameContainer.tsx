"use client";

import React, { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { createPhaserGameConfig } from "@/game/config/phaser.config";
import { SceneFoundationSnapshot } from "@/game/scenes/FoundationBootScene";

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
    if (!isMounted || !containerRef.current || gameRef.current) {
      return;
    }

    const rect = containerRef.current.getBoundingClientRect();
    const config = createPhaserGameConfig(
      containerRef.current,
      rect.width || 800,
      rect.height || 480
    );

    const game = new Phaser.Game(config);
    gameRef.current = game;

    const handleSceneReady = (event: Event) => {
      const customEvent = event as CustomEvent<SceneFoundationSnapshot>;
      if (customEvent.detail && onSceneReady) {
        onSceneReady(customEvent.detail);
      }
    };

    window.addEventListener("ttst:scene-ready", handleSceneReady);

    return () => {
      window.removeEventListener("ttst:scene-ready", handleSceneReady);
      game.destroy(true);
      gameRef.current = null;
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
