import Phaser from "phaser";
import { PLACEHOLDER_ASSET_MANIFEST } from "@/game/config/placeholders.config";
import {
  resolveZoneAtPosition,
  SPBU_OBSTACLES,
  SPBU_WORLD_CONFIG,
  SPBU_ZONES,
} from "@/game/config/spbuWorld.config";
import { ZoneId } from "@/types/game.types";

export interface SceneFoundationSnapshot {
  sceneKey: string;
  worldWidth: number;
  worldHeight: number;
  placeholderCount: number;
  playerX: number;
  playerY: number;
  activeZoneId: ZoneId;
  activeZoneLabel: string;
  obstacleCount: number;
  cameraZoom: number;
}

export class FoundationBootScene extends Phaser.Scene {
  private playerBody: Phaser.Physics.Arcade.Image | null = null;
  private playerLabel: Phaser.GameObjects.Text | null = null;
  private obstacleGroup: Phaser.Physics.Arcade.StaticGroup | null = null;
  private moveVector = { x: 0, y: 0 };
  private activeZoneId: ZoneId = "TOILET_UMUM";
  private activeZoneLabel = "BANGUNAN TOILET UMUM";
  private lastSnapshotEmitMs = 0;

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
    const { worldWidth, worldHeight } = SPBU_WORLD_CONFIG;

    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    this.createProceduralTextures();
    this.drawSpbuWorld();
    this.createCollisions();
    this.createPlayer();
    this.setupCamera();
    this.setupKeyboardInput();
    this.setupTouchMoveListener();
    this.setupResizeListener();

    this.updateZoneAndSnapshot(true);
  }

  public update(time: number, _delta: number): void {
    if (!this.playerBody || !this.playerBody.body) {
      return;
    }

    let vx = this.moveVector.x;
    let vy = this.moveVector.y;

    if (this.cursors || this.wasdKeys) {
      const left = Boolean(
        this.cursors?.left.isDown || this.wasdKeys?.A.isDown
      );
      const right = Boolean(
        this.cursors?.right.isDown || this.wasdKeys?.D.isDown
      );
      const up = Boolean(this.cursors?.up.isDown || this.wasdKeys?.W.isDown);
      const down = Boolean(
        this.cursors?.down.isDown || this.wasdKeys?.S.isDown
      );

      if (left || right || up || down) {
        vx = (right ? 1 : 0) - (left ? 1 : 0);
        vy = (down ? 1 : 0) - (up ? 1 : 0);
      }
    }

    const body = this.playerBody.body as Phaser.Physics.Arcade.Body;
    const mag = Math.hypot(vx, vy);

    if (mag > 0) {
      const speed = SPBU_WORLD_CONFIG.playerSpeedPxPerSec;
      body.setVelocity((vx / mag) * speed, (vy / mag) * speed);
    } else {
      body.setVelocity(0, 0);
    }

    if (this.playerLabel) {
      this.playerLabel.setPosition(
        this.playerBody.x,
        this.playerBody.y - 22
      );
    }

    if (time - this.lastSnapshotEmitMs >= 120) {
      this.lastSnapshotEmitMs = time;
      this.updateZoneAndSnapshot(false);
    }
  }

  private createProceduralTextures(): void {
    if (!this.textures.exists("ttst_player_tex")) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x38bdf8, 1);
      g.fillCircle(12, 12, 11);
      g.lineStyle(2, 0xf8fafc, 1);
      g.strokeCircle(12, 12, 11);
      g.fillStyle(0x0f172a, 1);
      g.fillRect(7, 6, 10, 4);
      g.generateTexture("ttst_player_tex", 24, 24);
      g.destroy();
    }
  }

  private drawSpbuWorld(): void {
    const { worldWidth, worldHeight } = SPBU_WORLD_CONFIG;
    const g = this.add.graphics();

    // Latar tanah/paving kompleks SPBU
    g.fillStyle(0x1e293b, 1);
    g.fillRect(0, 0, worldWidth, worldHeight);

    // Jalan raya utama di bagian atas
    g.fillStyle(0x0f172a, 1);
    g.fillRect(0, 0, worldWidth, 144);
    g.lineStyle(4, 0xfacc15, 0.9);
    for (let x = 24; x < worldWidth; x += 96) {
      g.lineBetween(x, 72, x + 52, 72);
    }

    // Area parkir motor & mobil
    g.fillStyle(0x334155, 1);
    g.fillRect(32, 168, 520, 272);
    g.lineStyle(2, 0xe2e8f0, 0.35);
    for (let px = 76; px <= 500; px += 52) {
      g.lineBetween(px, 184, px, 250);
      g.lineBetween(px, 340, px, 420);
    }

    // Kanopi SPBU
    g.fillStyle(0x1e3a8a, 0.92);
    g.fillRect(584, 168, 664, 272);
    g.fillStyle(0xdc2626, 1);
    g.fillRect(584, 168, 664, 24);
    g.fillStyle(0xf8fafc, 1);
    g.fillRect(584, 192, 664, 8);

    // Bangunan toilet umum
    g.fillStyle(0x115e59, 0.95);
    g.fillRect(32, 472, 520, 356);

    // Loket kasir toilet
    g.fillStyle(0x0369a1, 0.92);
    g.fillRect(584, 472, 220, 152);

    // Gudang perlengkapan
    g.fillStyle(0x78350f, 0.95);
    g.fillRect(584, 648, 312, 180);

    // Ruang petugas
    g.fillStyle(0x374151, 0.95);
    g.fillRect(920, 472, 328, 176);

    // Warung kecil
    g.fillStyle(0xb45309, 0.95);
    g.fillRect(920, 668, 328, 160);

    // Render seluruh obstacle fisik
    for (const obs of SPBU_OBSTACLES) {
      const left = obs.x - obs.width / 2;
      const top = obs.y - obs.height / 2;

      if (obs.category === "WALL") {
        g.fillStyle(0x94a3b8, 1);
      } else if (obs.category === "DISPENSER") {
        g.fillStyle(0xef4444, 1);
      } else if (obs.category === "PARKING_BARRIER") {
        g.fillStyle(0xf59e0b, 1);
      } else if (obs.category === "WARUNG") {
        g.fillStyle(0xfbbf24, 1);
      } else {
        g.fillStyle(0xcbd5e1, 1);
      }

      g.fillRect(left, top, obs.width, obs.height);
      g.lineStyle(1, 0x0f172a, 0.8);
      g.strokeRect(left, top, obs.width, obs.height);
    }

    // Label zona
    SPBU_ZONES.forEach((zone) => {
      this.add
        .text(zone.x + 12, zone.y + 10, zone.label, {
          fontFamily: "monospace",
          fontSize: "12px",
          color: "#f8fafc",
          backgroundColor: "#0f172a99",
          padding: { x: 6, y: 3 },
        })
        .setDepth(4);
    });
  }

  private createCollisions(): void {
    this.obstacleGroup = this.physics.add.staticGroup();

    for (const obs of SPBU_OBSTACLES) {
      const rect = this.add.rectangle(obs.x, obs.y, obs.width, obs.height);
      rect.setVisible(false);
      this.physics.add.existing(rect, true);
      this.obstacleGroup.add(rect);
    }
  }

  private createPlayer(): void {
    const { spawnPoint, playerRadius, worldWidth, worldHeight } =
      SPBU_WORLD_CONFIG;

    const clampedX = Phaser.Math.Clamp(spawnPoint.x, 24, worldWidth - 24);
    const clampedY = Phaser.Math.Clamp(spawnPoint.y, 24, worldHeight - 24);

    this.playerBody = this.physics.add.image(
      clampedX,
      clampedY,
      "ttst_player_tex"
    );
    this.playerBody.setCollideWorldBounds(true);
    this.playerBody.setDepth(10);

    const body = this.playerBody.body as Phaser.Physics.Arcade.Body;
    body.setCircle(playerRadius, 12 - playerRadius, 12 - playerRadius);

    if (this.obstacleGroup) {
      this.physics.add.collider(this.playerBody, this.obstacleGroup);
    }

    this.playerLabel = this.add
      .text(clampedX, clampedY - 22, "PETUGAS", {
        fontFamily: "monospace",
        fontSize: "11px",
        color: "#f8fafc",
        backgroundColor: "#0f172acc",
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(11);
  }

  private setupCamera(): void {
    const { worldWidth, worldHeight } = SPBU_WORLD_CONFIG;
    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);

    if (this.playerBody) {
      this.cameras.main.startFollow(
        this.playerBody,
        true,
        SPBU_WORLD_CONFIG.cameraLerp,
        SPBU_WORLD_CONFIG.cameraLerp
      );
    }

    this.applyResponsiveZoom();
  }

  private applyResponsiveZoom(): void {
    const viewportWidth = this.scale.width;
    if (viewportWidth < 480) {
      this.cameras.main.setZoom(0.85);
    } else if (viewportWidth < 900) {
      this.cameras.main.setZoom(1.0);
    } else {
      this.cameras.main.setZoom(1.1);
    }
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

  private setupResizeListener(): void {
    const handleResize = () => {
      this.applyResponsiveZoom();
      this.updateZoneAndSnapshot(true);
    };

    this.scale.on("resize", handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", handleResize);
    });
  }

  private updateZoneAndSnapshot(forceEmit: boolean): void {
    if (!this.playerBody) {
      return;
    }

    const resolved = resolveZoneAtPosition(
      this.playerBody.x,
      this.playerBody.y
    );
    const zoneChanged =
      resolved.zoneId !== this.activeZoneId ||
      resolved.zoneLabel !== this.activeZoneLabel;

    this.activeZoneId = resolved.zoneId;
    this.activeZoneLabel = resolved.zoneLabel;

    if (!forceEmit && !zoneChanged) {
      return;
    }

    const snapshot: SceneFoundationSnapshot = {
      sceneKey: this.scene.key,
      worldWidth: SPBU_WORLD_CONFIG.worldWidth,
      worldHeight: SPBU_WORLD_CONFIG.worldHeight,
      placeholderCount: PLACEHOLDER_ASSET_MANIFEST.length,
      playerX: Math.round(this.playerBody.x),
      playerY: Math.round(this.playerBody.y),
      activeZoneId: this.activeZoneId,
      activeZoneLabel: this.activeZoneLabel,
      obstacleCount: SPBU_OBSTACLES.length,
      cameraZoom: Number(this.cameras.main.zoom.toFixed(2)),
    };

    window.dispatchEvent(
      new CustomEvent<SceneFoundationSnapshot>("ttst:scene-ready", {
        detail: snapshot,
      })
    );
  }
}
