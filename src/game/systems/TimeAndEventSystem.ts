import Phaser from "phaser";
import { SPBU_WORLD_CONFIG } from "@/game/config/spbuWorld.config";
import { ObjectInteractionSystem } from "@/game/systems/ObjectInteractionSystem";
import {
  RandomEventKind,
  RandomEventRecord,
  ShiftCode,
  TimeAndWorldSummary,
  TimeOfDay,
  WeatherType,
} from "@/types/game.types";

const REAL_SEC_PER_GAME_MINUTE_AT_1X = 1.2;
const EVENT_CHECK_INTERVAL_GAME_MINUTES = 22;

export function formatGameClock(day: number, minuteOfDay: number): string {
  const clamped = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(clamped / 60)).padStart(2, "0");
  const mm = String(clamped % 60).padStart(2, "0");
  return `Hari ${day} · ${hh}:${mm}`;
}

export function resolveTimeOfDay(minuteOfDay: number): TimeOfDay {
  if (minuteOfDay >= 300 && minuteOfDay < 660) {
    return "PAGI";
  }
  if (minuteOfDay >= 660 && minuteOfDay < 960) {
    return "SIANG";
  }
  if (minuteOfDay >= 960 && minuteOfDay < 1140) {
    return "SORE";
  }
  return "MALAM";
}

export function resolveShiftFromMinute(minuteOfDay: number): ShiftCode {
  if (minuteOfDay >= 360 && minuteOfDay < 720) {
    return "PAGI";
  }
  if (minuteOfDay >= 720 && minuteOfDay < 1080) {
    return "SIANG";
  }
  if (minuteOfDay >= 1080 && minuteOfDay < 1320) {
    return "MALAM";
  }
  return "TERAKHIR";
}

export class TimeAndEventSystem {
  private readonly scene: Phaser.Scene;
  private readonly interactionSystem: ObjectInteractionSystem;
  private readonly atmosphereOverlay: Phaser.GameObjects.Rectangle;
  private readonly rainLines: Phaser.GameObjects.Line[] = [];
  private readonly eventHistory: RandomEventRecord[] = [];

  private day = 1;
  private minuteOfDay = 1260; // 21:00 — awal Shift Terakhir yang menegangkan
  private timeScale = 1; // 0 = jeda, 1 = normal, 4 = cepat
  private weather: WeatherType = "CERAH";
  private activeEvent: RandomEventRecord | null = null;

  private minuteAccumSec = 0;
  private minutesSinceEventCheck = 0;
  private eventSeq = 0;
  private rushHourBoostRemainingMin = 0;

  constructor(
    scene: Phaser.Scene,
    interactionSystem: ObjectInteractionSystem
  ) {
    this.scene = scene;
    this.interactionSystem = interactionSystem;

    const { worldWidth, worldHeight } = SPBU_WORLD_CONFIG;
    this.atmosphereOverlay = this.scene.add.rectangle(
      worldWidth / 2,
      worldHeight / 2,
      worldWidth,
      worldHeight,
      0x020617,
      0
    );
    this.atmosphereOverlay.setDepth(15);

    for (let i = 0; i < 28; i++) {
      const rx = Phaser.Math.Between(0, worldWidth);
      const ry = Phaser.Math.Between(0, worldHeight);
      const line = this.scene.add.line(0, 0, rx, ry, rx - 4, ry + 14, 0x93c5fd, 0.35);
      line.setDepth(16);
      line.setVisible(false);
      this.rainLines.push(line);
    }

    this.applyAtmosphereVisuals();
    this.emitSummary();
  }

  public getTimeScale(): number {
    return this.timeScale;
  }

  public getWeather(): WeatherType {
    return this.weather;
  }

  public hasActiveRushHour(): boolean {
    return this.rushHourBoostRemainingMin > 0;
  }

  public setTimeScale(scale: number): void {
    this.timeScale = scale === 0 || scale === 1 || scale === 4 ? scale : 1;
    this.emitSummary();
  }

  public advanceShift(): void {
    const currentShift = resolveShiftFromMinute(this.minuteOfDay);
    let targetMinute = 360; // PAGI 06:00

    if (currentShift === "PAGI") {
      targetMinute = 720; // SIANG 12:00
    } else if (currentShift === "SIANG") {
      targetMinute = 1080; // MALAM 18:00
    } else if (currentShift === "MALAM") {
      targetMinute = 1320; // TERAKHIR 22:00
    } else {
      this.day += 1;
      targetMinute = 360;
    }

    this.minuteOfDay = targetMinute;
    this.minuteAccumSec = 0;
    this.updateWeatherForCurrentTime();
    this.applyAtmosphereVisuals();
    this.emitSummary();
  }

  public triggerRandomEventNow(forcedKind?: RandomEventKind): RandomEventRecord {
    this.eventSeq += 1;
    const kinds: RandomEventKind[] = [
      "RUSH_HOUR",
      "SUDDEN_RAIN",
      "SPILL_INCIDENT",
      "SUPPLY_SHORTAGE",
      "INSPECTION_CHECK",
    ];
    const kind =
      forcedKind ?? kinds[(this.eventSeq - 1) % kinds.length] ?? "RUSH_HOUR";
    const clockLabel = formatGameClock(this.day, this.minuteOfDay);

    let title = "";
    let message = "";

    switch (kind) {
      case "RUSH_HOUR": {
        this.rushHourBoostRemainingMin = 25;
        title = "Rombongan Pemudik / Pengunjung";
        message =
          "Sejumlah kendaraan singgah bersamaan — antrean toilet berpotensi memadat.";
        break;
      }
      case "SUDDEN_RAIN": {
        this.weather =
          this.weather === "HUJAN_RINGAN" ? "HUJAN_DERAS" : "HUJAN_RINGAN";
        title = "Cuaca Berubah: Hujan";
        message =
          this.weather === "HUJAN_DERAS"
            ? "Hujan deras mengguyur SPBU; sepatu basah membuat lantai lebih mudah kotor."
            : "Hujan ringan turun di area SPBU; pengunjung mulai berdatangan.";
        break;
      }
      case "SPILL_INCIDENT": {
        const spillMsg = this.interactionSystem.applySpillIncident();
        title = "Kejadian Tumpahan";
        message = spillMsg;
        break;
      }
      case "SUPPLY_SHORTAGE": {
        const supplyMsg = this.interactionSystem.applySupplyShortageIncident();
        title = "Perlengkapan Menipis";
        message = supplyMsg;
        break;
      }
      case "INSPECTION_CHECK": {
        const rep = this.interactionSystem.getReputation();
        if (rep >= 65) {
          this.interactionSystem.adjustReputation(4);
          title = "Inspeksi Kebersihan SPBU";
          message =
            "Pengawas SPBU memeriksa area toilet: kondisi dinilai layak (+4 reputasi).";
        } else {
          this.interactionSystem.adjustReputation(-5);
          title = "Teguran Inspeksi Kebersihan";
          message =
            "Pengawas SPBU menegur kondisi toilet yang kurang terawat (-5 reputasi).";
        }
        break;
      }
    }

    const record: RandomEventRecord = {
      id: `evt_${this.eventSeq}_${Date.now()}`,
      kind,
      title,
      message,
      gameClockLabel: clockLabel,
      timestampIso: new Date().toISOString(),
    };

    this.activeEvent = record;
    this.eventHistory.unshift(record);
    if (this.eventHistory.length > 6) {
      this.eventHistory.length = 6;
    }

    this.applyAtmosphereVisuals();
    this.emitSummary();

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<RandomEventRecord>("ttst:random-event", {
          detail: record,
        })
      );
    }

    return record;
  }

  public update(deltaMs: number): void {
    const dt = deltaMs / 1000;

    if (this.weather === "HUJAN_RINGAN" || this.weather === "HUJAN_DERAS") {
      this.animateRain(dt, this.weather === "HUJAN_DERAS" ? 560 : 340);
    }

    if (this.timeScale <= 0) {
      return;
    }

    this.minuteAccumSec += dt * this.timeScale;
    if (this.minuteAccumSec < REAL_SEC_PER_GAME_MINUTE_AT_1X) {
      return;
    }

    const elapsedMinutes = Math.floor(
      this.minuteAccumSec / REAL_SEC_PER_GAME_MINUTE_AT_1X
    );
    this.minuteAccumSec -= elapsedMinutes * REAL_SEC_PER_GAME_MINUTE_AT_1X;

    this.minuteOfDay += elapsedMinutes;
    if (this.minuteOfDay >= 1440) {
      const extraDays = Math.floor(this.minuteOfDay / 1440);
      this.day += extraDays;
      this.minuteOfDay = this.minuteOfDay % 1440;
    }

    if (this.rushHourBoostRemainingMin > 0) {
      this.rushHourBoostRemainingMin = Math.max(
        0,
        this.rushHourBoostRemainingMin - elapsedMinutes
      );
    }

    this.minutesSinceEventCheck += elapsedMinutes;
    if (this.minutesSinceEventCheck >= EVENT_CHECK_INTERVAL_GAME_MINUTES) {
      this.minutesSinceEventCheck = 0;
      this.updateWeatherForCurrentTime();
      if (Math.random() < 0.65) {
        this.triggerRandomEventNow();
      }
    }

    this.applyAtmosphereVisuals();
    this.emitSummary();
  }

  public destroy(): void {
    this.atmosphereOverlay.destroy();
    for (const line of this.rainLines) {
      line.destroy();
    }
    this.rainLines.length = 0;
  }

  private updateWeatherForCurrentTime(): void {
    const tod = resolveTimeOfDay(this.minuteOfDay);
    const roll = Math.random();
    if (tod === "SORE" || tod === "MALAM") {
      if (roll < 0.22) {
        this.weather = "HUJAN_RINGAN";
      } else if (roll < 0.45) {
        this.weather = "MENDUNG";
      } else {
        this.weather = "CERAH";
      }
    } else {
      if (roll < 0.12) {
        this.weather = "HUJAN_RINGAN";
      } else if (roll < 0.35) {
        this.weather = "MENDUNG";
      } else {
        this.weather = "CERAH";
      }
    }
  }

  private applyAtmosphereVisuals(): void {
    const tod = resolveTimeOfDay(this.minuteOfDay);

    if (tod === "PAGI") {
      this.atmosphereOverlay.setFillStyle(0xfef08a, 0.05);
    } else if (tod === "SIANG") {
      this.atmosphereOverlay.setFillStyle(0xffffff, 0.0);
    } else if (tod === "SORE") {
      this.atmosphereOverlay.setFillStyle(0xf97316, 0.14);
    } else {
      this.atmosphereOverlay.setFillStyle(0x020617, 0.34);
    }

    const isRaining =
      this.weather === "HUJAN_RINGAN" || this.weather === "HUJAN_DERAS";
    const visibleCount =
      this.weather === "HUJAN_DERAS"
        ? this.rainLines.length
        : this.weather === "HUJAN_RINGAN"
          ? 14
          : 0;

    for (let i = 0; i < this.rainLines.length; i++) {
      this.rainLines[i].setVisible(isRaining && i < visibleCount);
    }
  }

  private animateRain(dt: number, speedPxPerSec: number): void {
    const { worldWidth, worldHeight } = SPBU_WORLD_CONFIG;
    for (const line of this.rainLines) {
      if (!line.visible) {
        continue;
      }
      line.x -= speedPxPerSec * 0.28 * dt;
      line.y += speedPxPerSec * dt;

      if (line.y > worldHeight || line.x < -worldWidth * 0.2) {
        line.x = Phaser.Math.Between(0, worldWidth + 120);
        line.y = Phaser.Math.Between(-60, 40);
      }
    }
  }

  private emitSummary(): void {
    if (typeof window === "undefined") {
      return;
    }

    const summary: TimeAndWorldSummary = {
      day: this.day,
      minuteOfDay: this.minuteOfDay,
      clockLabel: formatGameClock(this.day, this.minuteOfDay),
      shift: resolveShiftFromMinute(this.minuteOfDay),
      timeOfDay: resolveTimeOfDay(this.minuteOfDay),
      weather: this.weather,
      timeScale: this.timeScale,
      activeEvent: this.activeEvent,
      eventHistory: [...this.eventHistory],
    };

    window.dispatchEvent(
      new CustomEvent<TimeAndWorldSummary>("ttst:time-summary", {
        detail: summary,
      })
    );
  }
}
