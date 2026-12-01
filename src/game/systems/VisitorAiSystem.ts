import * as Phaser from "phaser";
import { ECONOMY_CONFIG } from "@/config/economy.config";
import { SPBU_WORLD_CONFIG } from "@/game/config/spbuWorld.config";
import { EconomyInventorySystem } from "@/game/systems/EconomyInventorySystem";
import {
  createDefaultMetrics,
  ObjectInteractionSystem,
} from "@/game/systems/ObjectInteractionSystem";
import { TimeAndEventSystem } from "@/game/systems/TimeAndEventSystem";
import {
  InteractiveObjectDefinition,
  VisitorEventLog,
  VisitorGameplaySummary,
  VisitorNeedType,
  VisitorStateType,
} from "@/types/game.types";

interface VisitorAgent {
  id: string;
  name: string;
  need: VisitorNeedType;
  state: VisitorStateType;
  x: number;
  y: number;
  queueIndex: number;
  targetStallId: string | null;
  patienceSec: number;
  useRemainingSec: number;
  bodyCircle: Phaser.GameObjects.Arc;
  statusText: Phaser.GameObjects.Text;
}

const VISITOR_NAMES = [
  "Budi",
  "Sari",
  "Raka",
  "Dewi",
  "Hendra",
  "Nadia",
  "Agus",
  "Tika",
];

const VISITOR_SPEED_PX_PER_SEC = 86;
const BASE_SPAWN_INTERVAL_MS = 6500;
const MAX_ACTIVE_VISITORS = 6;

export class VisitorAiSystem {
  private readonly scene: Phaser.Scene;
  private readonly interactionSystem: ObjectInteractionSystem;
  private readonly timeSystem: TimeAndEventSystem | null;
  private readonly economySystem: EconomyInventorySystem | null;
  private readonly visitors: VisitorAgent[] = [];
  private readonly occupiedStalls = new Set<string>();
  private readonly logs: VisitorEventLog[] = [];

  private spawnTimerMs = 2200;
  private visitorSeq = 0;
  private servedCount = 0;
  private complaintCount = 0;
  private earnedIdr = 0;
  private totalTipsIdr = 0;

  constructor(
    scene: Phaser.Scene,
    interactionSystem: ObjectInteractionSystem,
    timeSystem?: TimeAndEventSystem,
    economySystem?: EconomyInventorySystem
  ) {
    this.scene = scene;
    this.interactionSystem = interactionSystem;
    this.timeSystem = timeSystem ?? null;
    this.economySystem = economySystem ?? null;
    this.emitSummary();
  }

  public update(deltaMs: number): void {
    const dt = deltaMs / 1000;

    const spawnIntervalMs = this.timeSystem?.hasActiveRushHour()
      ? 3400
      : BASE_SPAWN_INTERVAL_MS;

    this.spawnTimerMs += deltaMs;
    if (
      this.spawnTimerMs >= spawnIntervalMs &&
      this.visitors.length < MAX_ACTIVE_VISITORS
    ) {
      this.spawnTimerMs = 0;
      this.spawnVisitor();
    }

    for (let i = this.visitors.length - 1; i >= 0; i--) {
      const visitor = this.visitors[i];
      this.updateSingleVisitor(visitor, dt);

      if (
        visitor.state === "LEAVING_PAID" ||
        visitor.state === "LEAVING_COMPLAINED"
      ) {
        const exit = SPBU_WORLD_CONFIG.visitorExitPoint;
        const arrivedExit = this.moveAgentToward(visitor, exit.x, exit.y, dt);
        if (arrivedExit) {
          this.removeVisitorAt(i);
        }
      }
    }

    this.syncVisuals();
  }

  public destroy(): void {
    for (const visitor of this.visitors) {
      visitor.bodyCircle.destroy();
      visitor.statusText.destroy();
    }
    this.visitors.length = 0;
    this.occupiedStalls.clear();
  }

  private spawnVisitor(): void {
    this.visitorSeq += 1;
    const name =
      VISITOR_NAMES[(this.visitorSeq - 1) % VISITOR_NAMES.length] ??
      `Warga ${this.visitorSeq}`;
    const needs: VisitorNeedType[] = ["TOILET", "WASH_HANDS", "SUPPLIES_CHECK"];
    const need = needs[this.visitorSeq % needs.length] ?? "TOILET";

    const spawn = SPBU_WORLD_CONFIG.visitorSpawnPoint;
    const queueIndex = this.findFreeQueueSlot();

    const bodyCircle = this.scene.add.circle(spawn.x, spawn.y, 9, 0xf472b6, 1);
    bodyCircle.setStrokeStyle(1.5, 0xf8fafc, 1);
    bodyCircle.setDepth(8);

    const statusText = this.scene.add
      .text(spawn.x, spawn.y - 18, `${name} · Antre`, {
        fontFamily: "monospace",
        fontSize: "9px",
        color: "#fdf2f8",
        backgroundColor: "#0f172abb",
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(9);

    const agent: VisitorAgent = {
      id: `visitor_${this.visitorSeq}`,
      name,
      need,
      state: queueIndex >= 0 ? "WALKING_TO_QUEUE" : "LEAVING_COMPLAINED",
      x: spawn.x,
      y: spawn.y,
      queueIndex,
      targetStallId: null,
      patienceSec: 18,
      useRemainingSec: 3.0,
      bodyCircle,
      statusText,
    };

    if (queueIndex < 0) {
      agent.state = "LEAVING_COMPLAINED";
      this.recordComplaint(
        name,
        `${name} langsung pergi & komplain karena antrean toilet penuh.`
      );
    } else {
      this.recordArrival(name, need);
    }

    this.visitors.push(agent);
    this.emitSummary();
  }

  private updateSingleVisitor(visitor: VisitorAgent, dt: number): void {
    if (visitor.state === "WALKING_TO_QUEUE") {
      const slot =
        SPBU_WORLD_CONFIG.visitorQueueSlots[visitor.queueIndex] ??
        SPBU_WORLD_CONFIG.visitorQueueSlots[0];
      const reached = this.moveAgentToward(visitor, slot.x, slot.y, dt);
      if (reached) {
        visitor.state = "QUEUEING";
      }
      this.tickPatience(visitor, dt);
      return;
    }

    if (visitor.state === "QUEUEING") {
      this.tickPatience(visitor, dt);
      if (visitor.state !== "QUEUEING") {
        return;
      }

      const stall = this.allocateAvailableStall();
      if (stall) {
        visitor.queueIndex = -1;
        visitor.targetStallId = stall.id;
        this.occupiedStalls.add(stall.id);
        visitor.state = "WALKING_TO_STALL";
      }
      return;
    }

    if (visitor.state === "WALKING_TO_STALL") {
      const stall = this.findStallById(visitor.targetStallId);
      if (!stall) {
        visitor.state = "LEAVING_COMPLAINED";
        this.recordComplaint(
          visitor.name,
          `${visitor.name} gagal masuk bilik toilet.`
        );
        return;
      }

      const reached = this.moveAgentToward(visitor, stall.x, stall.y + 18, dt);
      if (reached) {
        visitor.state = "USING_FACILITY";
        visitor.useRemainingSec = 3.0;
      }
      return;
    }

    if (visitor.state === "USING_FACILITY") {
      visitor.useRemainingSec -= dt;
      if (visitor.useRemainingSec <= 0) {
        this.completeFacilityUsage(visitor);
      }
    }
  }

  private tickPatience(visitor: VisitorAgent, dt: number): void {
    visitor.patienceSec -= dt;
    if (visitor.patienceSec <= 0) {
      if (visitor.targetStallId) {
        this.occupiedStalls.delete(visitor.targetStallId);
        visitor.targetStallId = null;
      }
      visitor.queueIndex = -1;
      visitor.state = "LEAVING_COMPLAINED";
      this.recordComplaint(
        visitor.name,
        `${visitor.name} komplain karena terlalu lama mengantre.`
      );
      this.emitSummary();
    }
  }

  private completeFacilityUsage(visitor: VisitorAgent): void {
    const stall = this.findStallById(visitor.targetStallId);
    const stallId = stall?.id ?? "stall_01";
    const metrics =
      this.interactionSystem.getMetricsById(stallId) ??
      createDefaultMetrics(stall?.initialMetrics);

    const weather = this.timeSystem?.getWeather() ?? "CERAH";
    const extraFloorDirt =
      weather === "HUJAN_DERAS" ? 16 : weather === "HUJAN_RINGAN" ? 12 : 8;

    const isTooDirty =
      metrics.toiletGrime >= 80 ||
      metrics.floorDirt >= 80 ||
      metrics.tissueLevel <= 5;

    this.interactionSystem.applyVisitorUsage(stallId, extraFloorDirt, 10, 8);

    if (stallId) {
      this.occupiedStalls.delete(stallId);
      visitor.targetStallId = null;
    }

    if (isTooDirty) {
      visitor.state = "LEAVING_COMPLAINED";
      this.recordComplaint(
        visitor.name,
        `${visitor.name} komplain karena bilik toilet kotor/tisu habis.`
      );
    } else {
      const tariff = ECONOMY_CONFIG.toiletTariffIdr;
      let tipIdr = 0;

      if (this.economySystem) {
        const paymentResult = this.economySystem.recordVisitorPaymentAndTip(
          tariff,
          this.interactionSystem.getReputation()
        );
        tipIdr = paymentResult.tipIdr;
      }

      this.earnedIdr += tariff + tipIdr;
      this.totalTipsIdr += tipIdr;
      this.servedCount += 1;
      this.interactionSystem.adjustReputation(1);
      visitor.state = "LEAVING_PAID";

      const message =
        tipIdr > 0
          ? `${visitor.name} membayar Rp${tariff.toLocaleString("id-ID")} + tip Rp${tipIdr.toLocaleString("id-ID")}.`
          : `${visitor.name} membayar Rp${tariff.toLocaleString("id-ID")} setelah memakai toilet.`;

      this.recordPayment(visitor.name, tariff, tipIdr, message);
    }

    this.emitSummary();
  }

  private moveAgentToward(
    visitor: VisitorAgent,
    tx: number,
    ty: number,
    dt: number
  ): boolean {
    const dx = tx - visitor.x;
    const dy = ty - visitor.y;
    const dist = Math.hypot(dx, dy);
    const step = VISITOR_SPEED_PX_PER_SEC * dt;

    if (dist <= Math.max(3, step)) {
      visitor.x = tx;
      visitor.y = ty;
      return true;
    }

    visitor.x += (dx / dist) * step;
    visitor.y += (dy / dist) * step;
    return false;
  }

  private findFreeQueueSlot(): number {
    const used = new Set<number>();
    for (const visitor of this.visitors) {
      if (visitor.queueIndex >= 0) {
        used.add(visitor.queueIndex);
      }
    }
    for (let i = 0; i < SPBU_WORLD_CONFIG.visitorQueueSlots.length; i++) {
      if (!used.has(i)) {
        return i;
      }
    }
    return -1;
  }

  private allocateAvailableStall(): InteractiveObjectDefinition | null {
    const stalls = this.interactionSystem.getStallObjects();
    for (const stall of stalls) {
      if (!this.occupiedStalls.has(stall.id)) {
        return stall;
      }
    }
    return null;
  }

  private findStallById(
    stallId: string | null
  ): InteractiveObjectDefinition | undefined {
    if (!stallId) {
      return undefined;
    }
    return this.interactionSystem
      .getStallObjects()
      .find((item) => item.id === stallId);
  }

  private removeVisitorAt(index: number): void {
    const visitor = this.visitors[index];
    if (visitor?.targetStallId) {
      this.occupiedStalls.delete(visitor.targetStallId);
    }
    visitor?.bodyCircle.destroy();
    visitor?.statusText.destroy();
    this.visitors.splice(index, 1);
    this.emitSummary();
  }

  private syncVisuals(): void {
    for (const visitor of this.visitors) {
      visitor.bodyCircle.setPosition(visitor.x, visitor.y);

      let label = visitor.name;
      if (
        visitor.state === "WALKING_TO_QUEUE" ||
        visitor.state === "QUEUEING"
      ) {
        label = `${visitor.name} · Antre (${Math.max(1, Math.ceil(visitor.patienceSec))}d)`;
        visitor.bodyCircle.setFillStyle(0xfbbf24, 1);
      } else if (visitor.state === "WALKING_TO_STALL") {
        label = `${visitor.name} · Menuju Bilik`;
        visitor.bodyCircle.setFillStyle(0x38bdf8, 1);
      } else if (visitor.state === "USING_FACILITY") {
        label = `${visitor.name} · Memakai`;
        visitor.bodyCircle.setFillStyle(0x34d399, 1);
      } else if (visitor.state === "LEAVING_PAID") {
        label = `${visitor.name} · Bayar`;
        visitor.bodyCircle.setFillStyle(0x4ade80, 1);
      } else if (visitor.state === "LEAVING_COMPLAINED") {
        label = `${visitor.name} · Komplain`;
        visitor.bodyCircle.setFillStyle(0xf87171, 1);
      }

      visitor.statusText.setText(label);
      visitor.statusText.setPosition(visitor.x, visitor.y - 18);
    }
  }

  private recordArrival(visitorName: string, need: VisitorNeedType): void {
    const needLabel =
      need === "TOILET"
        ? "ke toilet"
        : need === "WASH_HANDS"
          ? "cuci tangan"
          : "cek tisu/toilet";
    this.pushLog({
      id: `log_${Date.now()}_${this.visitorSeq}`,
      visitorName,
      kind: "ARRIVAL",
      message: `${visitorName} datang ke area toilet (${needLabel}).`,
      timestampIso: new Date().toISOString(),
    });
  }

  private recordPayment(
    visitorName: string,
    amountIdr: number,
    tipIdr: number,
    message: string
  ): void {
    this.pushLog({
      id: `log_${Date.now()}_${this.visitorSeq}_pay`,
      visitorName,
      kind: "PAYMENT",
      amountIdr,
      tipIdr,
      message,
      timestampIso: new Date().toISOString(),
    });
  }

  private recordComplaint(visitorName: string, message: string): void {
    this.complaintCount += 1;
    this.interactionSystem.adjustReputation(-4);
    this.pushLog({
      id: `log_${Date.now()}_${this.visitorSeq}_cmp`,
      visitorName,
      kind: "COMPLAINT",
      message,
      timestampIso: new Date().toISOString(),
    });
  }

  private pushLog(entry: VisitorEventLog): void {
    this.logs.unshift(entry);
    if (this.logs.length > 6) {
      this.logs.length = 6;
    }
  }

  private emitSummary(): void {
    if (typeof window === "undefined") {
      return;
    }

    const queueLength = this.visitors.filter(
      (visitor) =>
        visitor.state === "WALKING_TO_QUEUE" || visitor.state === "QUEUEING"
    ).length;

    const summary: VisitorGameplaySummary = {
      activeVisitors: this.visitors.length,
      queueLength,
      servedCount: this.servedCount,
      complaintCount: this.complaintCount,
      earnedIdr: this.earnedIdr,
      totalTipsIdr: this.totalTipsIdr,
      recentLogs: [...this.logs],
    };

    window.dispatchEvent(
      new CustomEvent<VisitorGameplaySummary>("ttst:visitor-summary", {
        detail: summary,
      })
    );
  }
}
