import * as Phaser from "phaser";
import { PLACEHOLDER_ASSET_MANIFEST } from "@/game/config/placeholders.config";
import {
  resolveZoneAtPosition,
  SPBU_INTERACTIVE_OBJECTS,
  SPBU_OBSTACLES,
  SPBU_WORLD_CONFIG,
  SPBU_ZONES,
} from "@/game/config/spbuWorld.config";
import { PlayerCharacter } from "@/game/entities/PlayerCharacter";
import { CloudSaveSyncSystem } from "@/game/systems/CloudSaveSyncSystem";
import { EconomyInventorySystem } from "@/game/systems/EconomyInventorySystem";
import { ObjectInteractionSystem } from "@/game/systems/ObjectInteractionSystem";
import {
  resolveShiftFromMinute,
  resolveTimeOfDay,
  TimeAndEventSystem,
} from "@/game/systems/TimeAndEventSystem";
import { VisitorAiSystem } from "@/game/systems/VisitorAiSystem";
import {
  CleaningActionType,
  CloudSavePayload,
  FacingDirection,
  RandomEventKind,
  RepairTargetOption,
  ZoneId,
} from "@/types/game.types";

export interface SceneFoundationSnapshot {
  sceneKey: string;
  worldWidth: number;
  worldHeight: number;
  placeholderCount: number;
  playerX: number;
  playerY: number;
  facing: FacingDirection;
  isMoving: boolean;
  activeZoneId: ZoneId;
  activeZoneLabel: string;
  obstacleCount: number;
  interactiveCount: number;
  cameraZoom: number;
}

export class FoundationBootScene extends Phaser.Scene {
  private player: PlayerCharacter | null = null;
  private economySystem: EconomyInventorySystem | null = null;
  private interactionSystem: ObjectInteractionSystem | null = null;
  private timeAndEventSystem: TimeAndEventSystem | null = null;
  private visitorAiSystem: VisitorAiSystem | null = null;
  private cloudSyncSystem: CloudSaveSyncSystem | null = null;
  private obstacleGroup: Phaser.Physics.Arcade.StaticGroup | null = null;
  private moveVector = { x: 0, y: 0 };
  private activeZoneId: ZoneId = "TOILET_UMUM";
  private activeZoneLabel = "BANGUNAN TOILET UMUM";
  private lastMovingState = false;
  private lastSnapshotEmitMs = 0;

  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasdKeys: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  } | null = null;
  private interactKey: Phaser.Input.Keyboard.Key | null = null;

  constructor() {
    super({ key: "FoundationBootScene" });
  }

  public create(): void {
    const { worldWidth, worldHeight } = SPBU_WORLD_CONFIG;

    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    this.createProceduralTextures();
    this.drawSpbuWorld();
    this.createCollisions();
    this.createPlayerAndSystems();
    this.setupCamera();
    this.setupKeyboardInput();
    this.setupWindowEvents();

    this.updateZoneAndSnapshot(true);
  }

  public update(time: number, delta: number): void {
    if (!this.player) {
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

    if (this.interactKey && Phaser.Input.Keyboard.JustDown(this.interactKey)) {
      this.interactionSystem?.triggerInteraction();
    }

    const stamina = this.interactionSystem?.getStamina() ?? 100;
    const speedMultiplier = stamina <= 10 ? 0.72 : stamina <= 25 ? 0.86 : 1.0;

    const moving = this.player.moveWithVector(
      vx,
      vy,
      SPBU_WORLD_CONFIG.playerSpeedPxPerSec * speedMultiplier,
      delta
    );

    const resolvedZone = resolveZoneAtPosition(this.player.x, this.player.y);
    this.interactionSystem?.tickStaminaRecovery(
      delta,
      resolvedZone.zoneId === "RUANG_PETUGAS"
    );
    this.interactionSystem?.updateNearby(this.player.x, this.player.y);
    this.timeAndEventSystem?.update(delta);
    this.visitorAiSystem?.update(delta);
    this.cloudSyncSystem?.update(delta);

    const stateChanged = moving !== this.lastMovingState;
    this.lastMovingState = moving;

    if (stateChanged || time - this.lastSnapshotEmitMs >= 140) {
      this.lastSnapshotEmitMs = time;
      this.updateZoneAndSnapshot(stateChanged);
    }
  }

  private createProceduralTextures(): void {
    if (!this.textures.exists("ttst_player_tex")) {
      const graphics = this.make.graphics({ x: 0, y: 0 }, false);
      graphics.fillStyle(0x38bdf8, 1);
      graphics.fillCircle(12, 12, 11);
      graphics.lineStyle(2, 0xf8fafc, 1);
      graphics.strokeCircle(12, 12, 11);
      graphics.fillStyle(0x0f172a, 1);
      graphics.fillRect(7, 6, 10, 4);
      graphics.generateTexture("ttst_player_tex", 24, 24);
      graphics.destroy();
    }
  }

  private drawSpbuWorld(): void {
    const { worldWidth, worldHeight } = SPBU_WORLD_CONFIG;
    const graphics = this.add.graphics();

    graphics.fillStyle(0x1e293b, 1);
    graphics.fillRect(0, 0, worldWidth, worldHeight);

    graphics.fillStyle(0x0f172a, 1);
    graphics.fillRect(0, 0, worldWidth, 144);
    graphics.lineStyle(4, 0xfacc15, 0.9);
    for (let x = 24; x < worldWidth; x += 96) {
      graphics.lineBetween(x, 72, x + 52, 72);
    }

    graphics.fillStyle(0x334155, 1);
    graphics.fillRect(32, 168, 520, 272);
    graphics.lineStyle(2, 0xe2e8f0, 0.35);
    for (let px = 76; px <= 500; px += 52) {
      graphics.lineBetween(px, 184, px, 250);
      graphics.lineBetween(px, 340, px, 420);
    }

    graphics.fillStyle(0x1e3a8a, 0.92);
    graphics.fillRect(584, 168, 664, 272);
    graphics.fillStyle(0xdc2626, 1);
    graphics.fillRect(584, 168, 664, 24);
    graphics.fillStyle(0xf8fafc, 1);
    graphics.fillRect(584, 192, 664, 8);

    graphics.fillStyle(0x115e59, 0.95);
    graphics.fillRect(32, 472, 520, 356);

    graphics.fillStyle(0x0369a1, 0.92);
    graphics.fillRect(584, 472, 220, 152);

    graphics.fillStyle(0x78350f, 0.95);
    graphics.fillRect(584, 648, 312, 180);

    graphics.fillStyle(0x374151, 0.95);
    graphics.fillRect(920, 472, 328, 176);

    graphics.fillStyle(0xb45309, 0.95);
    graphics.fillRect(920, 668, 328, 160);

    for (const obs of SPBU_OBSTACLES) {
      const left = obs.x - obs.width / 2;
      const top = obs.y - obs.height / 2;

      if (obs.category === "WALL") {
        graphics.fillStyle(0x94a3b8, 1);
      } else if (obs.category === "DISPENSER") {
        graphics.fillStyle(0xef4444, 1);
      } else if (obs.category === "PARKING_BARRIER") {
        graphics.fillStyle(0xf59e0b, 1);
      } else if (obs.category === "WARUNG") {
        graphics.fillStyle(0xfbbf24, 1);
      } else {
        graphics.fillStyle(0xcbd5e1, 1);
      }

      graphics.fillRect(left, top, obs.width, obs.height);
      graphics.lineStyle(1, 0x0f172a, 0.8);
      graphics.strokeRect(left, top, obs.width, obs.height);
    }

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

  private createPlayerAndSystems(): void {
    const { spawnPoint, playerRadius, worldWidth, worldHeight } =
      SPBU_WORLD_CONFIG;

    const clampedX = Phaser.Math.Clamp(spawnPoint.x, 24, worldWidth - 24);
    const clampedY = Phaser.Math.Clamp(spawnPoint.y, 24, worldHeight - 24);

    this.player = new PlayerCharacter(
      this,
      clampedX,
      clampedY,
      playerRadius,
      "ttst_player_tex"
    );

    if (this.obstacleGroup) {
      this.physics.add.collider(this.player.sprite, this.obstacleGroup);
    }

    this.economySystem = new EconomyInventorySystem();

    this.interactionSystem = new ObjectInteractionSystem(
      this,
      SPBU_INTERACTIVE_OBJECTS,
      this.economySystem
    );
    this.interactionSystem.updateNearby(this.player.x, this.player.y);

    this.timeAndEventSystem = new TimeAndEventSystem(
      this,
      this.interactionSystem
    );

    this.visitorAiSystem = new VisitorAiSystem(
      this,
      this.interactionSystem,
      this.timeAndEventSystem,
      this.economySystem
    );

    this.cloudSyncSystem = new CloudSaveSyncSystem();
    this.cloudSyncSystem.registerPayloadBuilder(() =>
      this.buildCurrentSavePayload()
    );
  }

  private buildCurrentSavePayload(): Omit<
    CloudSavePayload,
    "uid" | "updatedAtIso"
  > {
    const px = this.player
      ? Math.round(this.player.x)
      : SPBU_WORLD_CONFIG.spawnPoint.x;
    const py = this.player
      ? Math.round(this.player.y)
      : SPBU_WORLD_CONFIG.spawnPoint.y;
    const facing = this.player ? this.player.getFacing() : "DOWN";
    const resolved = resolveZoneAtPosition(px, py);

    const minuteOfDay = 1260;
    const day = 1;

    return {
      stage: "TAHAP_08_FIREBASE",
      player: {
        x: px,
        y: py,
        facing,
        zoneId: resolved.zoneId,
      },
      world: {
        day,
        minuteOfDay,
        shift: resolveShiftFromMinute(minuteOfDay),
        timeOfDay: resolveTimeOfDay(minuteOfDay),
        weather: this.timeAndEventSystem?.getWeather() ?? "CERAH",
      },
      vitals: {
        overallCleanliness: 70,
        stamina: this.interactionSystem?.getStamina() ?? 100,
        reputation: this.interactionSystem?.getReputation() ?? 70,
        completedTasksCount: 0,
      },
      visitors: {
        servedCount: 0,
        complaintCount: 0,
        earnedIdr: 0,
        totalTipsIdr: 0,
      },
      economy: {
        cashIdr: this.economySystem?.getCashIdr() ?? 25000,
        personalMoneyIdr: this.economySystem?.getPersonalMoneyIdr() ?? 50000,
        wagesPaidCount: 0,
        repairSpendIdr: 0,
        supplierSpendIdr: 0,
        inventory: [],
      },
    };
  }

  private setupCamera(): void {
    const { worldWidth, worldHeight } = SPBU_WORLD_CONFIG;
    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);

    if (this.player) {
      this.cameras.main.startFollow(
        this.player.sprite,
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
    this.interactKey = this.input.keyboard.addKey(
      Phaser.Input.Keyboard.KeyCodes.E
    );
  }

  private setupWindowEvents(): void {
    if (typeof window === "undefined") {
      return;
    }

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

    const handleInteractAction = () => {
      this.interactionSystem?.triggerInteraction();
    };

    const handleCleaningAction = (event: Event) => {
      const customEvent = event as CustomEvent<{
        actionType: CleaningActionType;
      }>;
      if (customEvent.detail?.actionType) {
        this.interactionSystem?.performCleaningAction(
          customEvent.detail.actionType
        );
      }
    };

    const handleTimeScale = (event: Event) => {
      const customEvent = event as CustomEvent<{ scale: number }>;
      if (typeof customEvent.detail?.scale === "number") {
        this.timeAndEventSystem?.setTimeScale(customEvent.detail.scale);
      }
    };

    const handleNextShift = () => {
      this.timeAndEventSystem?.advanceShift();
    };

    const handleTriggerRandomEvent = (event: Event) => {
      const customEvent = event as CustomEvent<{ kind?: RandomEventKind }>;
      this.timeAndEventSystem?.triggerRandomEventNow(customEvent.detail?.kind);
    };

    const handleBuySupplier = (event: Event) => {
      const customEvent = event as CustomEvent<{
        optionId: string;
        fundSource?: "CASH" | "PERSONAL";
      }>;
      if (customEvent.detail?.optionId) {
        this.economySystem?.buySupplierPackage(
          customEvent.detail.optionId,
          customEvent.detail.fundSource ?? "CASH"
        );
      }
    };

    const handleRepairAction = (event: Event) => {
      const customEvent = event as CustomEvent<{
        targetId: RepairTargetOption["id"];
        fundSource?: "CASH" | "PERSONAL";
      }>;
      if (customEvent.detail?.targetId) {
        const result = this.economySystem?.executeRepair(
          customEvent.detail.targetId,
          customEvent.detail.fundSource ?? "CASH"
        );
        if (result?.ok) {
          this.interactionSystem?.applyRepairRelief(customEvent.detail.targetId);
        }
      }
    };

    const handlePayWage = (event: Event) => {
      const customEvent = event as CustomEvent<{
        fundSource?: "CASH" | "PERSONAL";
      }>;
      this.economySystem?.payShiftWage(customEvent.detail?.fundSource ?? "CASH");
    };

    const handleTransferPersonal = (event: Event) => {
      const customEvent = event as CustomEvent<{ amountIdr: number }>;
      if (typeof customEvent.detail?.amountIdr === "number") {
        this.economySystem?.transferCashToPersonal(customEvent.detail.amountIdr);
      }
    };

    const handleAuthContext = (event: Event) => {
      const customEvent = event as CustomEvent<{
        uid: string | null;
        configured: boolean;
      }>;
      if (customEvent.detail) {
        this.cloudSyncSystem?.setAuthContext(
          customEvent.detail.uid,
          customEvent.detail.configured
        );
      }
    };

    const handleSyncNow = () => {
      void this.cloudSyncSystem?.syncNow();
    };

    const handleLoadSave = () => {
      void this.cloudSyncSystem?.loadLatestSave();
    };

    const handleToggleAutoSync = (event: Event) => {
      const customEvent = event as CustomEvent<{ enabled: boolean }>;
      if (typeof customEvent.detail?.enabled === "boolean") {
        this.cloudSyncSystem?.setAutoSyncEnabled(customEvent.detail.enabled);
      }
    };

    const handleCloudSaveLoaded = (event: Event) => {
      const customEvent = event as CustomEvent<CloudSavePayload>;
      const loaded = customEvent.detail;
      if (loaded?.player && this.player) {
        this.player.sprite.setPosition(loaded.player.x, loaded.player.y);
        this.player.sprite.setVelocity(0, 0);
        this.updateZoneAndSnapshot(true);
      }
    };

    const handleResize = () => {
      this.applyResponsiveZoom();
      this.updateZoneAndSnapshot(true);
    };

    window.addEventListener("ttst:touch-move", handleTouchMove);
    window.addEventListener("ttst:interact", handleInteractAction);
    window.addEventListener("ttst:cleaning-action", handleCleaningAction);
    window.addEventListener("ttst:set-time-scale", handleTimeScale);
    window.addEventListener("ttst:next-shift", handleNextShift);
    window.addEventListener("ttst:trigger-event", handleTriggerRandomEvent);
    window.addEventListener("ttst:buy-supplier", handleBuySupplier);
    window.addEventListener("ttst:repair-action", handleRepairAction);
    window.addEventListener("ttst:pay-wage", handlePayWage);
    window.addEventListener("ttst:transfer-personal", handleTransferPersonal);
    window.addEventListener("ttst:firebase-auth-context", handleAuthContext);
    window.addEventListener("ttst:cloud-sync-now", handleSyncNow);
    window.addEventListener("ttst:cloud-load-save", handleLoadSave);
    window.addEventListener("ttst:cloud-toggle-auto", handleToggleAutoSync);
    window.addEventListener("ttst:cloud-save-loaded", handleCloudSaveLoaded);
    this.scale.on("resize", handleResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener("ttst:touch-move", handleTouchMove);
      window.removeEventListener("ttst:interact", handleInteractAction);
      window.removeEventListener("ttst:cleaning-action", handleCleaningAction);
      window.removeEventListener("ttst:set-time-scale", handleTimeScale);
      window.removeEventListener("ttst:next-shift", handleNextShift);
      window.removeEventListener("ttst:trigger-event", handleTriggerRandomEvent);
      window.removeEventListener("ttst:buy-supplier", handleBuySupplier);
      window.removeEventListener("ttst:repair-action", handleRepairAction);
      window.removeEventListener("ttst:pay-wage", handlePayWage);
      window.removeEventListener("ttst:transfer-personal", handleTransferPersonal);
      window.removeEventListener("ttst:firebase-auth-context", handleAuthContext);
      window.removeEventListener("ttst:cloud-sync-now", handleSyncNow);
      window.removeEventListener("ttst:cloud-load-save", handleLoadSave);
      window.removeEventListener("ttst:cloud-toggle-auto", handleToggleAutoSync);
      window.removeEventListener("ttst:cloud-save-loaded", handleCloudSaveLoaded);
      this.scale.off("resize", handleResize);
      this.visitorAiSystem?.destroy();
      this.timeAndEventSystem?.destroy();
      this.interactionSystem?.destroy();
      this.player?.destroy();
    });
  }

  private updateZoneAndSnapshot(forceEmit: boolean): void {
    if (!this.player || typeof window === "undefined") {
      return;
    }

    const resolved = resolveZoneAtPosition(this.player.x, this.player.y);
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
      playerX: Math.round(this.player.x),
      playerY: Math.round(this.player.y),
      facing: this.player.getFacing(),
      isMoving: this.lastMovingState,
      activeZoneId: this.activeZoneId,
      activeZoneLabel: this.activeZoneLabel,
      obstacleCount: SPBU_OBSTACLES.length,
      interactiveCount: SPBU_INTERACTIVE_OBJECTS.length,
      cameraZoom: Number(this.cameras.main.zoom.toFixed(2)),
    };

    window.dispatchEvent(
      new CustomEvent<SceneFoundationSnapshot>("ttst:scene-ready", {
        detail: snapshot,
      })
    );
  }
}
