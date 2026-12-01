import Phaser from "phaser";
import { PLACEHOLDER_ASSET_MANIFEST } from "@/game/config/placeholders.config";

export interface SceneFoundationSnapshot {
  sceneKey: string;
  worldWidth: number;
  worldHeight: number;
  placeholderCount: number;
  playerX: number;
  playerY: number;
}

export class FoundationBootScene extends Phaser.Scene {
  private readonly worldWidth = 960;
  private readonly worldHeight = 640;
  private playerMarker: Phaser.GameObjects.Container | null = null;
  private moveVector = { x: 0, y: 0 };
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasdKeys: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  } | null = null;

  constructor() {
    super({ key: "FoundationBootScene" });
  }

  public create(): void {
    this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.drawSpbuFoundationWorld();
    this.createPlayerPlaceholder();
    this.setupKeyboardInput();
    this.setupTouchMoveListener();
    this.emitSnapshot();
  }

  public update(_time: number, delta: number): void {
    if (!this.playerMarker) {
      return;
    }

    let vx = this.moveVector.x;
    let vy = this.moveVector.y;

    if (this.cursors || this.wasdKeys) {
      const left = Boolean(this.cursors?.left.isDown || this.wasdKeys?.A.isDown);
      const right = Boolean(this.cursors?.right.isDown || this.wasdKeys?.D.isDown);
      const up = Boolean(this.cursors?.up.isDown || this.wasdKeys?.W.isDown);
      const down = Boolean(this.cursors?.down.isDown || this.wasdKeys?.S.isDown);

      if (left || right || up || down) {
        vx = (right ? 1 : 0) - (left ? 1 : 0);
        vy = (down ? 1 : 0) - (up ? 1 : 0);
      }
    }

    const length = Math.hypot(vx, vy);
    if (length > 0) {
      const nx = vx / length;
      const ny = vy / length;
      const speedPxPerSec = 180;
      const step = (speedPxPerSec * delta) / 1000;

      const nextX = Phaser.Math.Clamp(
        this.playerMarker.x + nx * step,
        24,
        this.worldWidth - 24
      );
      const nextY = Phaser.Math.Clamp(
        this.playerMarker.y + ny * step,
        24,
        this.worldHeight - 24
      );

      this.playerMarker.setPosition(nextX, nextY);
    }
  }

  private drawSpbuFoundationWorld(): void {
    const g = this.add.graphics();

    // Jalan raya utama di bagian atas
    g.fillStyle(0x1e293b, 1);
    g.fillRect(0, 0, this.worldWidth, 120);
    g.lineStyle(3, 0xfacc15, 0.85);
    for (let x = 20; x < this.worldWidth; x += 80) {
      g.lineBetween(x, 60, x + 44, 60);
    }

    // Area parkir motor & mobil
    g.fillStyle(0x334155, 1);
    g.fillRect(24, 136, 420, 220);
    g.lineStyle(2, 0x94a3b8, 0.7);
    g.strokeRect(24, 136, 420, 220);

    // Kanopi SPBU & loket kasir
    g.fillStyle(0x1d4ed8, 0.85);
    g.fillRect(468, 136, 468, 160);
    g.fillStyle(0xdc2626, 1);
    g.fillRect(468, 136, 468, 22);

    // Blok toilet umum & gudang perlengkapan
    g.fillStyle(0x0f766e, 0.9);
    g.fillRect(24, 384, 380, 224);
    g.fillStyle(0x78350f, 0.9);
    g.fillRect(428, 384, 240, 224);

    // Warung kecil & ruang petugas
    g.fillStyle(0xb45309, 0.9);
    g.fillRect(692, 384, 244, 108);
    g.fillStyle(0x374151, 0.95);
    g.fillRect(692, 504, 244, 104);

    // Label zona tanpa emoji
    const zoneLabels: Array<{ x: number; y: number; text: string }> = [
      { x: 36, y: 24, text: "JALAN RAYA" },
      { x: 36, y: 148, text: "PARKIR MOTOR & MOBIL" },
      { x: 482, y: 168, text: "SPBU & LOKET KASIR" },
      { x: 36, y: 396, text: "TOILET UMUM" },
      { x: 440, y: 396, text: "GUDANG PERLENGKAPAN" },
      { x: 704, y: 396, text: "WARUNG KECIL" },
      { x: 704, y: 516, text: "RUANG PETUGAS" },
    ];

    zoneLabels.forEach((item) => {
      this.add
        .text(item.x, item.y, item.text, {
          fontFamily: "monospace",
          fontSize: "13px",
          color: "#f8fafc",
          backgroundColor: "#0f172a99",
          padding: { x: 6, y: 3 },
        })
        .setDepth(2);
    });
  }

  private createPlayerPlaceholder(): void {
    const body = this.add.rectangle(0, 0, 24, 24, 0x38bdf8, 1);
    body.setStrokeStyle(2, 0xf8fafc, 1);

    const visor = this.add.rectangle(0, -5, 14, 6, 0x0f172a, 1);
    const label = this.add
      .text(0, -24, "PETUGAS", {
        fontFamily: "monospace",
        fontSize: "10px",
        color: "#e2e8f0",
      })
      .setOrigin(0.5);

    this.playerMarker = this.add.container(220, 470, [body, visor, label]);
    this.playerMarker.setDepth(10);
    this.cameras.main.startFollow(this.playerMarker, true, 0.12, 0.12);
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
  }

  private setupKeyboardInput(): void {
    if (!this.input.keyboard) {
      return;
    }
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasdKeys = {
      W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };
  }

  private setupTouchMoveListener(): void {
    const handleTouchMove = (event: Event) => {
      const customEvent = event as CustomEvent<{ x: number; y: number }>;
      if (!customEvent.detail) {
        return;
      }
      this.moveVector = {
        x: Phaser.Math.Clamp(customEvent.detail.x, -1, 1),
        y: Phaser.Math.Clamp(customEvent.detail.y, -1, 1),
      };
    };

    window.addEventListener("ttst:touch-move", handleTouchMove);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener("ttst:touch-move", handleTouchMove);
    });
  }

  private emitSnapshot(): void {
    const snapshot: SceneFoundationSnapshot = {
      sceneKey: this.scene.key,
      worldWidth: this.worldWidth,
      worldHeight: this.worldHeight,
      placeholderCount: PLACEHOLDER_ASSET_MANIFEST.length,
      playerX: this.playerMarker?.x ?? 0,
      playerY: this.playerMarker?.y ?? 0,
    };

    window.dispatchEvent(
      new CustomEvent<SceneFoundationSnapshot>("ttst:scene-ready", {
        detail: snapshot,
      })
    );
  }
}
