import Phaser from "phaser";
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
      const v = this.visitors[i];
      this.updateSingleVisitor(v, dt);

      if (v.state === "LEAVING_PAID" || v.state === "LEAVING_COMPLAINED") {
        const exit = SPBU_WORLD_CONFIG.visitorExitPoint;
        const arrivedExit = this.moveAgentToward(v, exit.x, exit.y, dt);
        if (arrivedExit) {
          this.removeVisitorAt(i);
        }
      }
    }

    this.syncVisuals();
  }

  public destroy(): void {
    for (const v of this.visitors) {
      v.bodyCircle.destroy();
      v.statusText.destroy();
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

  private updateSingleVisitor(v: VisitorAgent, dt: number): void {
    if (v.state === "WALKING_TO_QUEUE") {
      const slot =
        SPBU_WORLD_CONFIG.visitorQueueSlots[v.queueIndex] ??
        SPBU_WORLD_CONFIG.visitorQueueSlots[0];
      const reached = this.moveAgentToward(v, slot.x, slot.y, dt);
      if (reached) {
        v.state = "QUEUEING";
      }
      this.tickPatience(v, dt);
      return;
    }

    if (v.state === "QUEUEING") {
      this.tickPatience(v, dt);
      if (v.state !== "QUEUEING") {
        return;
      }

      const stall = this.allocateAvailableStall();
      if (stall) {
        v.queueIndex = -1;
        v.targetStallId = stall.id;
        this.occupiedStalls.add(stall.id);
        v.state = "WALKING_TO_STALL";
      }
      return;
    }

    if (v.state === "WALKING_TO_STALL") {
      const stall = this.findStallById(v.targetStallId);
      if (!stall) {
        v.state = "LEAVING_COMPLAINED";
        this.recordComplaint(v.name, `${v.name} gagal masuk bilik toilet.`);
        return;
      }

      const reached = this.moveAgentToward(v, stall.x, stall.y + 18, dt);
      if (reached) {
        v.state = "USING_FACILITY";
        v.useRemainingSec = 3.0;
      }
      return;
    }

    if (v.state === "USING_FACILITY") {
      v.useRemainingSec -= dt;
      if (v.useRemainingSec <= 0) {
        this.completeFacilityUsage(v);
      }
    }
  }

  private tickPatience(v: VisitorAgent, dt: number): void {
    v.patienceSec -= dt;
    if (v.patienceSec <= 0) {
      if (v.targetStallId) {
        this.occupiedStalls.delete(v.targetStallId);
        v.targetStallId = null;
      }
      v.queueIndex = -1;
      v.state = "LEAVING_COMPLAINED";
      this.recordComplaint(
        v.name,
        `${v.name} komplain karena terlalu lama mengantre.`
      );
      this.emitSummary();
    }
  }

  private completeFacilityUsage(v: VisitorAgent): void {
    const stall = this.findStallById(v.targetStallId);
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
      v.targetStallId = null;
    }

    if (isTooDirty) {
      v.state = "LEAVING_COMPLAINED";
      this.recordComplaint(
        v.name,
        `${v.name} komplain karena bilik toilet kotor/tisu habis.`
      );
    } else {
      const tariff = ECONOMY_CONFIG.toiletTariffIdr;
      let tipIdr = 0;

      if (this.economySystem) {
        const res = this.economySystem.recordVisitorPaymentAndTip(
          tariff,
          this.interactionSystem.getReputation()
        );
        tipIdr = res.tipIdr;
      }

      this.earnedIdr += tariff + tipIdr;
      this.totalTipsIdr += tipIdr;
      this.servedCount += 1;
      this.interactionSystem.adjustReputation(1);
      v.state = "LEAVING_PAID";

      const msg =
        tipIdr > 0
          ? `${v.name} membayar Rp${tariff.toLocaleString("id-ID")} + tip Rp${tipIdr.toLocaleString("id-ID")}.`
          : `${v.name} membayar Rp${tariff.toLocaleString("id-ID")} setelah memakai toilet.`;

      this.recordPayment(v.name, tariff, tipIdr, msg);
    }

    this.emitSummary();
  }

  private moveAgentToward(
    v: VisitorAgent,
    tx: number,
    ty: number,
    dt: number
  ): boolean {
    const dx = tx - v.x;
    const dy = ty - v.y;
    const dist = Math.hypot(dx, dy);
    const step = VISITOR_SPEED_PX_PER_SEC * dt;

    if (dist <= Math.max(3, step)) {
      v.x = tx;
      v.y = ty;
      return true;
    }

    v.x += (dx / dist) * step;
    v.y += (dy / dist) * step;
    return false;
  }

  private findFreeQueueSlot(): number {
    const used = new Set<number>();
    for (const v of this.visitors) {
      if (v.queueIndex >= 0) {
        used.add(v.queueIndex);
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
    for (const s of stalls) {
      if (!this.occupiedStalls.has(s.id)) {
        return s;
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
    const v = this.visitors[index];
    if (v?.targetStallId) {
      this.occupiedStalls.delete(v.targetStallId);
    }
    v?.bodyCircle.destroy();
    v?.statusText.destroy();
    this.visitors.splice(index, 1);
    this.emitSummary();
  }

  private syncVisuals(): void {
    for (const v of this.visitors) {
      v.bodyCircle.setPosition(v.x, v.y);

      let label = `${v.name}`;
      if (v.state === "WALKING_TO_QUEUE" || v.state === "QUEUEING") {
        label = `${v.name} · Antre (${Math.max(1, Math.ceil(v.patienceSec))}d)`;
        v.bodyCircle.setFillStyle(0xfbbf24, 1);
      } else if (v.state === "WALKING_TO_STALL") {
        label = `${v.name} · Menuju Bilik`;
        v.bodyCircle.setFillStyle(0x38bdf8, 1);
      } else if (v.state === "USING_FACILITY") {
        label = `${v.name} · Memakai`;
        v.bodyCircle.setFillStyle(0x34d399, 1);
      } else if (v.state === "LEAVING_PAID") {
        label = `${v.name} · Bayar`;
        v.bodyCircle.setFillStyle(0x4ade80, 1);
      } else if (v.state === "LEAVING_COMPLAINED") {
        label = `${v.name} · Komplain`;
        v.bodyCircle.setFillStyle(0xf87171, 1);
      }

      v.statusText.setText(label);
      v.statusText.setPosition(v.x, v.y - 18);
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
      (v) => v.state === "WALKING_TO_QUEUE" || v.state === "QUEUEING"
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
