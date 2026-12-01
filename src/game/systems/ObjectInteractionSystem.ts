import * as Phaser from "phaser";
import { EconomyInventorySystem } from "@/game/systems/EconomyInventorySystem";
import {
  CleaningActionType,
  InteractiveObjectDefinition,
  NearbyObjectInfo,
  ToiletGameplaySummary,
  ToiletObjectMetrics,
} from "@/types/game.types";

export interface InteractionResultEvent {
  objectId: string;
  label: string;
  stateLabel: string;
  actionType?: CleaningActionType;
  message: string;
  timestampIso: string;
}

export function createDefaultMetrics(
  initial?: Partial<ToiletObjectMetrics>
): ToiletObjectMetrics {
  return {
    floorDirt: initial?.floorDirt ?? 0,
    toiletGrime: initial?.toiletGrime ?? 0,
    sinkGrime: initial?.sinkGrime ?? 0,
    trashFill: initial?.trashFill ?? 0,
    soapLevel: initial?.soapLevel ?? 100,
    tissueLevel: initial?.tissueLevel ?? 100,
  };
}

function summarizeObjectState(
  obj: InteractiveObjectDefinition,
  m: ToiletObjectMetrics
): string {
  switch (obj.kind) {
    case "TOILET_STALL": {
      if (m.toiletGrime >= 35) {
        return `Kloset Kotor (${m.toiletGrime}%)`;
      }
      if (m.floorDirt >= 35) {
        return `Lantai Kotor (${m.floorDirt}%)`;
      }
      if (m.tissueLevel <= 25) {
        return `Tisu Menipis (${m.tissueLevel}%)`;
      }
      return `Bersih · Tisu ${m.tissueLevel}%`;
    }
    case "SINK_STATION": {
      if (m.sinkGrime >= 30) {
        return `Wastafel Bernoda (${m.sinkGrime}%)`;
      }
      if (m.soapLevel <= 30) {
        return `Sabun Rendah (${m.soapLevel}%)`;
      }
      return `Wastafel Bersih · Sabun ${m.soapLevel}%`;
    }
    case "TRASH_BIN": {
      if (m.trashFill >= 75) {
        return `Sampah Penuh (${m.trashFill}%)`;
      }
      if (m.trashFill > 0) {
        return `Terisi ${m.trashFill}%`;
      }
      return "Kosong (Kantong Baru)";
    }
    case "SUPPLY_DISPENSER": {
      return `Sabun ${m.soapLevel}% · Tisu ${m.tissueLevel}%`;
    }
    default:
      return obj.defaultStateLabel;
  }
}

function getAvailableActionsForObject(
  obj: InteractiveObjectDefinition,
  m: ToiletObjectMetrics
): CleaningActionType[] {
  switch (obj.kind) {
    case "TOILET_STALL": {
      const actions: CleaningActionType[] = [];
      if (m.toiletGrime > 0) actions.push("SCRUB_TOILET");
      if (m.floorDirt > 0) actions.push("MOP_FLOOR");
      if (m.tissueLevel < 100) actions.push("REFILL_SUPPLIES");
      return actions;
    }
    case "SINK_STATION": {
      const actions: CleaningActionType[] = [];
      if (m.sinkGrime > 0) actions.push("CLEAN_SINK");
      if (m.floorDirt > 0) actions.push("MOP_FLOOR");
      if (m.soapLevel < 100 || m.tissueLevel < 100) {
        actions.push("REFILL_SUPPLIES");
      }
      return actions;
    }
    case "TRASH_BIN": {
      const actions: CleaningActionType[] = [];
      if (m.trashFill > 0) actions.push("EMPTY_TRASH");
      if (m.floorDirt > 0) actions.push("MOP_FLOOR");
      return actions;
    }
    case "SUPPLY_DISPENSER": {
      const actions: CleaningActionType[] = [];
      if (m.soapLevel < 100 || m.tissueLevel < 100) {
        actions.push("REFILL_SUPPLIES");
      }
      if (m.floorDirt > 0) actions.push("MOP_FLOOR");
      return actions;
    }
    default:
      return [];
  }
}

export class ObjectInteractionSystem {
  private readonly scene: Phaser.Scene;
  private readonly objects: InteractiveObjectDefinition[];
  private readonly economySystem: EconomyInventorySystem | null;
  private readonly stateMap = new Map<string, string>();
  private readonly metricsMap = new Map<string, ToiletObjectMetrics>();
  private readonly markerMap = new Map<string, Phaser.GameObjects.Arc>();
  private readonly labelMap = new Map<string, Phaser.GameObjects.Text>();
  private currentNearby: NearbyObjectInfo | null = null;

  private stamina = 100;
  private reputation = 70;
  private completedTasksCount = 0;
  private recoveryAccumSec = 0;

  constructor(
    scene: Phaser.Scene,
    objects: InteractiveObjectDefinition[],
    economySystem?: EconomyInventorySystem
  ) {
    this.scene = scene;
    this.objects = objects;
    this.economySystem = economySystem ?? null;

    for (const obj of objects) {
      const metrics = createDefaultMetrics(obj.initialMetrics);
      this.metricsMap.set(obj.id, metrics);

      const initialState =
        obj.kind === "TOILET_STALL" ||
        obj.kind === "SINK_STATION" ||
        obj.kind === "TRASH_BIN" ||
        obj.kind === "SUPPLY_DISPENSER"
          ? summarizeObjectState(obj, metrics)
          : obj.defaultStateLabel;

      this.stateMap.set(obj.id, initialState);
      this.createVisualMarkers(obj, initialState);
    }

    this.emitSummary();
  }

  public getStamina(): number {
    return this.stamina;
  }

  public getReputation(): number {
    return this.reputation;
  }

  public getStallObjects(): InteractiveObjectDefinition[] {
    return this.objects.filter((obj) => obj.kind === "TOILET_STALL");
  }

  public getMetricsById(objectId: string): ToiletObjectMetrics | undefined {
    return this.metricsMap.get(objectId);
  }

  public applyRepairRelief(
    targetId: "STALL_FIXTURE" | "SINK_PLUMBING" | "MOP_GEAR"
  ): void {
    for (const obj of this.objects) {
      const metrics = this.metricsMap.get(obj.id);
      if (!metrics) continue;

      if (targetId === "STALL_FIXTURE" && obj.kind === "TOILET_STALL") {
        metrics.toiletGrime = Math.max(0, metrics.toiletGrime - 45);
      } else if (
        targetId === "SINK_PLUMBING" &&
        obj.kind === "SINK_STATION"
      ) {
        metrics.sinkGrime = Math.max(0, metrics.sinkGrime - 50);
      } else if (targetId === "MOP_GEAR") {
        metrics.floorDirt = Math.max(0, metrics.floorDirt - 25);
      }

      const nextState = summarizeObjectState(obj, metrics);
      this.stateMap.set(obj.id, nextState);
      this.updateVisualForObject(obj, nextState, metrics);
      this.syncCurrentNearbyIfMatching(obj, metrics, nextState);
    }

    this.emitSummary();
  }

  public tickStaminaRecovery(deltaMs: number, isInStaffRoom: boolean): void {
    const ratePerSec = isInStaffRoom ? 4.5 : 1.2;
    this.recoveryAccumSec += (deltaMs / 1000) * ratePerSec;

    if (this.recoveryAccumSec >= 1) {
      const wholeGain = Math.floor(this.recoveryAccumSec);
      this.recoveryAccumSec -= wholeGain;
      if (this.stamina < 100) {
        this.stamina = Math.min(100, this.stamina + wholeGain);
        this.emitSummary();
      }
    }
  }

  public applySpillIncident(): string {
    const stalls = this.getStallObjects();
    const target =
      stalls[Math.floor(Math.random() * stalls.length)] ?? this.objects[0];
    if (!target) {
      return "Terjadi tumpahan di area toilet.";
    }

    const metrics =
      this.metricsMap.get(target.id) ??
      createDefaultMetrics(target.initialMetrics);
    metrics.floorDirt = Math.min(100, metrics.floorDirt + 35);
    this.metricsMap.set(target.id, metrics);

    this.economySystem?.flagRepairNeeded(
      `Tumpahan & genangan di ${target.label}`
    );

    const nextState = summarizeObjectState(target, metrics);
    this.stateMap.set(target.id, nextState);
    this.updateVisualForObject(target, nextState, metrics);
    this.syncCurrentNearbyIfMatching(target, metrics, nextState);
    this.emitSummary();

    return `Tumpahan air/kotoran terjadi di ${target.label} (kotor lantai kini ${metrics.floorDirt}%).`;
  }

  public applySupplyShortageIncident(): string {
    const supplyObjs = this.objects.filter(
      (obj) =>
        obj.kind === "SUPPLY_DISPENSER" ||
        obj.kind === "SINK_STATION" ||
        obj.kind === "TOILET_STALL"
    );
    const target =
      supplyObjs[Math.floor(Math.random() * supplyObjs.length)] ??
      this.objects[0];
    if (!target) {
      return "Stok sabun & tisu menipis.";
    }

    const metrics =
      this.metricsMap.get(target.id) ??
      createDefaultMetrics(target.initialMetrics);
    metrics.soapLevel = Math.max(0, metrics.soapLevel - 35);
    metrics.tissueLevel = Math.max(0, metrics.tissueLevel - 35);
    this.metricsMap.set(target.id, metrics);

    const nextState = summarizeObjectState(target, metrics);
    this.stateMap.set(target.id, nextState);
    this.updateVisualForObject(target, nextState, metrics);
    this.syncCurrentNearbyIfMatching(target, metrics, nextState);
    this.emitSummary();

    return `Sabun & tisu di ${target.label} menipis (sabun ${metrics.soapLevel}%, tisu ${metrics.tissueLevel}%).`;
  }

  public applyVisitorUsage(
    objectId: string,
    deltaFloorDirt: number,
    deltaToiletGrime: number,
    deltaTissue: number
  ): void {
    const target = this.objects.find((obj) => obj.id === objectId);
    if (!target) {
      return;
    }

    const metrics =
      this.metricsMap.get(objectId) ??
      createDefaultMetrics(target.initialMetrics);

    metrics.floorDirt = Math.min(
      100,
      Math.max(0, metrics.floorDirt + deltaFloorDirt)
    );
    metrics.toiletGrime = Math.min(
      100,
      Math.max(0, metrics.toiletGrime + deltaToiletGrime)
    );
    metrics.tissueLevel = Math.min(
      100,
      Math.max(0, metrics.tissueLevel - deltaTissue)
    );

    this.metricsMap.set(objectId, metrics);
    const nextState = summarizeObjectState(target, metrics);
    this.stateMap.set(objectId, nextState);
    this.updateVisualForObject(target, nextState, metrics);
    this.syncCurrentNearbyIfMatching(target, metrics, nextState);
    this.emitSummary();
  }

  public adjustReputation(delta: number): void {
    this.reputation = Math.min(100, Math.max(0, this.reputation + delta));
    this.emitSummary();
  }

  public updateNearby(playerX: number, playerY: number): NearbyObjectInfo | null {
    let best: NearbyObjectInfo | null = null;

    for (const obj of this.objects) {
      const dist = Phaser.Math.Distance.Between(playerX, playerY, obj.x, obj.y);
      const isWithin = dist <= obj.interactRadius;
      const ring = this.markerMap.get(obj.id);
      const metrics =
        this.metricsMap.get(obj.id) ?? createDefaultMetrics(obj.initialMetrics);

      const needsAttention =
        metrics.floorDirt >= 40 ||
        metrics.toiletGrime >= 40 ||
        metrics.sinkGrime >= 40 ||
        metrics.trashFill >= 75 ||
        metrics.soapLevel <= 25 ||
        metrics.tissueLevel <= 25;

      if (ring) {
        ring.setStrokeStyle(
          isWithin ? 2.5 : 1.5,
          isWithin ? 0x38bdf8 : needsAttention ? 0xf59e0b : 0x94a3b8,
          isWithin ? 0.95 : needsAttention ? 0.75 : 0.35
        );
      }

      if (isWithin && (!best || dist < best.distancePx)) {
        const stateLabel =
          this.stateMap.get(obj.id) ?? summarizeObjectState(obj, metrics);
        best = {
          id: obj.id,
          kind: obj.kind,
          label: obj.label,
          zoneId: obj.zoneId,
          stateLabel,
          distancePx: Math.round(dist),
          metrics: { ...metrics },
          availableActions: getAvailableActionsForObject(obj, metrics),
        };
      }
    }

    const prevKey = this.currentNearby
      ? `${this.currentNearby.id}:${this.currentNearby.stateLabel}`
      : null;
    const nextKey = best ? `${best.id}:${best.stateLabel}` : null;
    this.currentNearby = best;

    if (prevKey !== nextKey && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<NearbyObjectInfo | null>("ttst:nearby-object", {
          detail: best,
        })
      );
    }

    return best;
  }

  public performCleaningAction(
    actionType: CleaningActionType
  ): InteractionResultEvent | null {
    if (!this.currentNearby) {
      return null;
    }

    const target = this.objects.find(
      (item) => item.id === this.currentNearby?.id
    );
    if (!target) {
      return null;
    }

    if (this.economySystem) {
      const consumeResult = this.economySystem.consumeForCleaning(actionType);
      if (!consumeResult.ok) {
        const failPayload: InteractionResultEvent = {
          objectId: target.id,
          label: target.label,
          stateLabel: this.currentNearby.stateLabel,
          actionType,
          message:
            consumeResult.reason ?? "Stok perlengkapan tidak mencukupi.",
          timestampIso: new Date().toISOString(),
        };
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent<InteractionResultEvent>("ttst:interaction-result", {
              detail: failPayload,
            })
          );
        }
        return failPayload;
      }
    }

    const metrics =
      this.metricsMap.get(target.id) ??
      createDefaultMetrics(target.initialMetrics);

    const lowStaminaFactor = this.stamina <= 15 ? 0.65 : 1.0;

    let message = "";
    let staminaCost = 6;
    let repGain = 2;

    switch (actionType) {
      case "MOP_FLOOR": {
        const reduction = Math.max(20, Math.round(55 * lowStaminaFactor));
        metrics.floorDirt = Math.max(0, metrics.floorDirt - reduction);
        staminaCost = 7;
        repGain = 2;
        message = `Mengepel lantai di ${target.label} (kotor lantai tersisa ${metrics.floorDirt}%).`;
        break;
      }
      case "SCRUB_TOILET": {
        const reduction = Math.max(25, Math.round(65 * lowStaminaFactor));
        metrics.toiletGrime = Math.max(0, metrics.toiletGrime - reduction);
        staminaCost = 9;
        repGain = 3;
        message = `Menyikat kloset di ${target.label} (kerak kloset tersisa ${metrics.toiletGrime}%).`;
        break;
      }
      case "CLEAN_SINK": {
        const reduction = Math.max(25, Math.round(60 * lowStaminaFactor));
        metrics.sinkGrime = Math.max(0, metrics.sinkGrime - reduction);
        staminaCost = 6;
        repGain = 2;
        message = `Membersihkan wastafel di ${target.label} (noda wastafel tersisa ${metrics.sinkGrime}%).`;
        break;
      }
      case "EMPTY_TRASH": {
        metrics.trashFill = 0;
        staminaCost = 5;
        repGain = 2;
        message = `Mengganti kantong sampah di ${target.label} (tempat sampah kini kosong).`;
        break;
      }
      case "REFILL_SUPPLIES": {
        metrics.soapLevel = 100;
        metrics.tissueLevel = 100;
        staminaCost = 4;
        repGain = 2;
        message = `Mengisi ulang sabun & tisu pada ${target.label} hingga 100%.`;
        break;
      }
    }

    if (this.stamina <= 15 && actionType !== "REFILL_SUPPLIES") {
      message = `${message} [Stamina rendah — kerja sedikit melambat]`;
    }

    this.metricsMap.set(target.id, metrics);
    this.stamina = Math.max(0, this.stamina - staminaCost);
    this.reputation = Math.min(100, this.reputation + repGain);
    this.completedTasksCount += 1;

    const nextState = summarizeObjectState(target, metrics);
    this.stateMap.set(target.id, nextState);
    this.updateVisualForObject(target, nextState, metrics);
    this.spawnFeedbackBurst(target.x, target.y, actionType);
    this.syncCurrentNearbyIfMatching(target, metrics, nextState);

    const eventPayload: InteractionResultEvent = {
      objectId: target.id,
      label: target.label,
      stateLabel: nextState,
      actionType,
      message,
      timestampIso: new Date().toISOString(),
    };

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<InteractionResultEvent>("ttst:interaction-result", {
          detail: eventPayload,
        })
      );
    }

    this.emitSummary();
    return eventPayload;
  }

  public triggerInteraction(): InteractionResultEvent | null {
    if (!this.currentNearby) {
      return null;
    }

    const target = this.objects.find(
      (item) => item.id === this.currentNearby?.id
    );
    if (!target) {
      return null;
    }

    const metrics =
      this.metricsMap.get(target.id) ??
      createDefaultMetrics(target.initialMetrics);
    const actions = getAvailableActionsForObject(target, metrics);

    if (actions.length > 0) {
      return this.performCleaningAction(actions[0]);
    }

    const prevState =
      this.stateMap.get(target.id) ?? target.defaultStateLabel;
    let nextState = prevState;
    let message = `Berinteraksi dengan ${target.label}.`;

    switch (target.kind) {
      case "TOILET_STALL": {
        nextState = "Bilik Terawat & Bersih";
        message = `${target.label} dalam kondisi bersih dan siap pakai.`;
        break;
      }
      case "SINK_STATION": {
        nextState = "Wastafel & Sabun Siap";
        message = `${target.label} sudah bersih dan sabun terisi penuh.`;
        break;
      }
      case "TRASH_BIN": {
        nextState = "Kosong (Kantong Baru)";
        message = `${target.label} sudah kosong.`;
        break;
      }
      case "SUPPLY_DISPENSER": {
        nextState = "Sabun 100% · Tisu 100%";
        message = `Stok sabun dan tisu di ${target.label} sudah penuh.`;
        break;
      }
      case "CASHIER_DESK": {
        nextState =
          prevState === "Loket Terbuka" ? "Kasir Siaga" : "Loket Terbuka";
        message = `Berdiri di ${target.label} (${nextState}).`;
        break;
      }
      case "WAREHOUSE_RACK": {
        nextState = "Rak Diperiksa";
        message = `Mengecek persediaan di ${target.label}.`;
        break;
      }
      case "STAFF_STATION": {
        this.stamina = Math.min(100, this.stamina + 15);
        nextState = "Istirahat & Log Shift";
        message = `Beristirahat sejenak di ${target.label} (stamina kini ${this.stamina}%).`;
        this.emitSummary();
        break;
      }
      case "WARUNG_COUNTER": {
        nextState = "Etalase Warung Dicek";
        message = `Melihat daftar kebutuhan di ${target.label}.`;
        break;
      }
      case "FUEL_PUMP": {
        nextState = "Dispenser Terpantau";
        message = `Memantau aktivitas sekitar ${target.label}.`;
        break;
      }
    }

    this.stateMap.set(target.id, nextState);
    this.updateVisualForObject(target, nextState, metrics);

    const eventPayload: InteractionResultEvent = {
      objectId: target.id,
      label: target.label,
      stateLabel: nextState,
      message,
      timestampIso: new Date().toISOString(),
    };

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<InteractionResultEvent>("ttst:interaction-result", {
          detail: eventPayload,
        })
      );
    }

    return eventPayload;
  }

  public destroy(): void {
    this.markerMap.forEach((marker) => marker.destroy());
    this.labelMap.forEach((label) => label.destroy());
    this.markerMap.clear();
    this.labelMap.clear();
  }

  private syncCurrentNearbyIfMatching(
    obj: InteractiveObjectDefinition,
    metrics: ToiletObjectMetrics,
    nextState: string
  ): void {
    if (!this.currentNearby || this.currentNearby.id !== obj.id) {
      return;
    }

    const updated: NearbyObjectInfo = {
      ...this.currentNearby,
      stateLabel: nextState,
      metrics: { ...metrics },
      availableActions: getAvailableActionsForObject(obj, metrics),
    };
    this.currentNearby = updated;

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<NearbyObjectInfo | null>("ttst:nearby-object", {
          detail: updated,
        })
      );
    }
  }

  private createVisualMarkers(
    obj: InteractiveObjectDefinition,
    initialState: string
  ): void {
    const ring = this.scene.add.circle(obj.x, obj.y, 17, 0x38bdf8, 0.14);
    ring.setStrokeStyle(1.5, 0x94a3b8, 0.4);
    ring.setDepth(5);
    this.markerMap.set(obj.id, ring);

    const text = this.scene.add
      .text(obj.x, obj.y - 24, `${obj.label}\n[${initialState}]`, {
        fontFamily: "monospace",
        fontSize: "10px",
        color: "#f8fafc",
        backgroundColor: "#0f172abb",
        padding: { x: 4, y: 2 },
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(6);
    this.labelMap.set(obj.id, text);
  }

  private updateVisualForObject(
    obj: InteractiveObjectDefinition,
    nextState: string,
    metrics: ToiletObjectMetrics
  ): void {
    const labelText = this.labelMap.get(obj.id);
    if (labelText) {
      labelText.setText(`${obj.label}\n[${nextState}]`);
    }

    const ring = this.markerMap.get(obj.id);
    if (ring) {
      const dirtSeverity = Math.max(
        metrics.floorDirt,
        metrics.toiletGrime,
        metrics.sinkGrime,
        metrics.trashFill
      );
      ring.setFillStyle(dirtSeverity >= 45 ? 0xf59e0b : 0x10b981, 0.2);
    }
  }

  private spawnFeedbackBurst(
    x: number,
    y: number,
    actionType: CleaningActionType
  ): void {
    const colorMap: Record<CleaningActionType, number> = {
      MOP_FLOOR: 0x38bdf8,
      SCRUB_TOILET: 0x34d399,
      CLEAN_SINK: 0x67e8f9,
      EMPTY_TRASH: 0xfbbf24,
      REFILL_SUPPLIES: 0xa78bfa,
    };

    const pulse = this.scene.add.circle(x, y, 10, colorMap[actionType], 0.55);
    pulse.setDepth(9);

    this.scene.tweens.add({
      targets: pulse,
      radius: 30,
      alpha: 0,
      duration: 380,
      ease: "Quad.easeOut",
      onComplete: () => {
        pulse.destroy();
      },
    });
  }

  private emitSummary(): void {
    if (typeof window === "undefined") {
      return;
    }

    let totalScore = 0;
    let count = 0;

    this.metricsMap.forEach((metrics) => {
      const avgDirt =
        (metrics.floorDirt +
          metrics.toiletGrime +
          metrics.sinkGrime +
          metrics.trashFill) /
        4;
      const avgSupply = (metrics.soapLevel + metrics.tissueLevel) / 2;
      const itemScore = Math.max(
        0,
        Math.min(
          100,
          Math.round(100 - avgDirt * 0.75 - (100 - avgSupply) * 0.25)
        )
      );
      totalScore += itemScore;
      count += 1;
    });

    const summary: ToiletGameplaySummary = {
      overallCleanliness: count > 0 ? Math.round(totalScore / count) : 100,
      stamina: this.stamina,
      reputation: this.reputation,
      completedTasksCount: this.completedTasksCount,
    };

    window.dispatchEvent(
      new CustomEvent<ToiletGameplaySummary>("ttst:toilet-summary", {
        detail: summary,
      })
    );
  }
}
