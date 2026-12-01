import Phaser from "phaser";
import { FoundationBootScene } from "@/game/scenes/FoundationBootScene";

export function createPhaserGameConfig(
  parent: HTMLElement,
  width: number,
  height: number
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: Math.max(320, Math.floor(width)),
    height: Math.max(240, Math.floor(height)),
    backgroundColor: "#0f172a",
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: "arcade",
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [FoundationBootScene],
  };
}
