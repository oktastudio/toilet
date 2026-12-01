import Phaser from "phaser";
import {
  InteractiveObjectDefinition,
  NearbyObjectInfo,
} from "@/types/game.types";

export interface InteractionResultEvent {
  objectId: string;
  label: string;
  stateLabel: string;
  message: string;
  timestampIso: string;
}

export class ObjectInteractionSystem {
  private readonly scene: Phaser.Scene;
  private readonly objects: InteractiveObjectDefinition[];
  private readonly stateMap = new Map<string, string>();
  private readonly markerMap = new Map<string, Phaser.GameObjects.Arc>();
  private readonly labelMap = new Map<string, Phaser.GameObjects.Text>();
  private currentNearby: NearbyObjectInfo | null = null;

  constructor(
    scene: Phaser.Scene,
    objects: InteractiveObjectDefinition[]
  ) {
    this.scene = scene;
    this.objects = objects;

    for (const obj of objects) {
      this.stateMap.set(obj.id, obj.defaultStateLabel);
      this.createVisualMarkers(obj);
    }
  }

  public updateNearby(playerX: number, playerY: number): NearbyObjectInfo | null {
    let best: NearbyObjectInfo | null = null;

    for (const obj of this.objects) {
      const dist = Phaser.Math.Distance.Between(playerX, playerY, obj.x, obj.y);
      const isWithin = dist <= obj.interactRadius;
      const ring = this.markerMap.get(obj.id);
      if (ring) {
        ring.setStrokeStyle(
          isWithin ? 2.5 : 1,
          isWithin ? 0x38bdf8 : 0x94a3b8,
          isWithin ? 0.95 : 0.35
        );
      }

      if (isWithin && (!best || dist < best.distancePx)) {
        best = {
          id: obj.id,
          kind: obj.kind,
          label: obj.label,
          zoneId: obj.zoneId,
          stateLabel: this.stateMap.get(obj.id) ?? obj.defaultStateLabel,
          distancePx: Math.round(dist),
        };
      }
    }

    const prevId = this.currentNearby?.id ?? null;
    const nextId = best?.id ?? null;
    this.currentNearby = best;

    if (prevId !== nextId) {
      window.dispatchEvent(
        new CustomEvent<NearbyObjectInfo | null>("ttst:nearby-object", {
          detail: best,
        })
      );
    }

    return best;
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

    const prevState =
      this.stateMap.get(target.id) ?? target.defaultStateLabel;
    let nextState = prevState;
    let message = `Berinteraksi dengan ${target.label}.`;

    switch (target.kind) {
      case "TOILET_STALL": {
        nextState =
          prevState === "Siap Dipakai" ? "Diperiksa Petugas" : "Siap Dipakai";
        message = `${target.label}: status kini "${nextState}".`;
        break;
      }
      case "SINK_STATION": {
        nextState =
          prevState === "Sabun & Air Aktif"
            ? "Wastafel Dicek"
            : "Sabun & Air Aktif";
        message = `${target.label} diperiksa (${nextState}).`;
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
        nextState = "Log Shift Tercatat";
        message = `Catatan shift diperbarui di ${target.label}.`;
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
    const labelText = this.labelMap.get(target.id);
    if (labelText) {
      labelText.setText(`${target.label} [${nextState}]`);
    }

    const eventPayload: InteractionResultEvent = {
      objectId: target.id,
      label: target.label,
      stateLabel: nextState,
      message,
      timestampIso: new Date().toISOString(),
    };

    this.currentNearby = {
      ...this.currentNearby,
      stateLabel: nextState,
    };

    window.dispatchEvent(
      new CustomEvent<InteractionResultEvent>("ttst:interaction-result", {
        detail: eventPayload,
      })
    );

    return eventPayload;
  }

  public destroy(): void {
    this.markerMap.forEach((m) => m.destroy());
    this.labelMap.forEach((l) => l.destroy());
    this.markerMap.clear();
    this.labelMap.clear();
  }

  private createVisualMarkers(obj: InteractiveObjectDefinition): void {
    const ring = this.scene.add.circle(obj.x, obj.y, 16, 0x38bdf8, 0.14);
    ring.setStrokeStyle(1, 0x94a3b8, 0.35);
    ring.setDepth(5);
    this.markerMap.set(obj.id, ring);

    const text = this.scene.add
      .text(obj.x, obj.y - 22, `${obj.label} [${obj.defaultStateLabel}]`, {
        fontFamily: "monospace",
        fontSize: "10px",
        color: "#e2e8f0",
        backgroundColor: "#0f172a99",
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(6);
    this.labelMap.set(obj.id, text);
  }
}
