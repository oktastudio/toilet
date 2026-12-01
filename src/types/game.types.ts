export type ShiftCode = "PAGI" | "SIANG" | "MALAM" | "TERAKHIR";

export type WeatherType = "CERAH" | "MENDUNG" | "HUJAN_RINGAN" | "HUJAN_DERAS";

export type TimeOfDay = "PAGI" | "SIANG" | "SORE" | "MALAM";

export type FacingDirection = "UP" | "DOWN" | "LEFT" | "RIGHT";

export type InteractiveObjectKind =
  | "TOILET_STALL"
  | "SINK_STATION"
  | "CASHIER_DESK"
  | "WAREHOUSE_RACK"
  | "STAFF_STATION"
  | "WARUNG_COUNTER"
  | "FUEL_PUMP";

export type ZoneId =
  | "SPBU_KANOPI"
  | "TOILET_UMUM"
  | "LOKET_KASIR"
  | "PARKIR_MOTOR_MOBIL"
  | "WARUNG_KECIL"
  | "RUANG_PETUGAS"
  | "GUDANG_PERLENGKAPAN"
  | "JALAN_RAYA";

export interface WorldRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ZoneDefinition extends WorldRect {
  id: ZoneId;
  label: string;
}

export interface ObstacleDefinition extends WorldRect {
  id: string;
  category: "WALL" | "DISPENSER" | "PARKING_BARRIER" | "FIXTURE" | "WARUNG";
  label: string;
}

export interface InteractiveObjectDefinition {
  id: string;
  kind: InteractiveObjectKind;
  label: string;
  zoneId: ZoneId;
  x: number;
  y: number;
  interactRadius: number;
  defaultStateLabel: string;
}

export interface NearbyObjectInfo {
  id: string;
  kind: InteractiveObjectKind;
  label: string;
  zoneId: ZoneId;
  stateLabel: string;
  distancePx: number;
}

export interface PlayerVitals {
  stamina: number; // 0 - 100
  hunger: number; // 0 - 100 (0 = kenyang, 100 = sangat lapar)
  reputation: number; // 0 - 100
  day: number;
  minuteOfDay: number; // 0 - 1439
  shift: ShiftCode;
}

export interface PlaceholderAssetManifestEntry {
  key: string;
  category: "sprite" | "spritesheet" | "tilemap" | "audio";
  placeholderPath: string;
  finalAssetPath: string;
  width?: number;
  height?: number;
  frameWidth?: number;
  frameHeight?: number;
  description: string;
}

export interface FoundationStatus {
  stage: "TAHAP_01_FONDASI" | "TAHAP_02_DUNIA_GAME" | "TAHAP_03_KARAKTER_PEMAIN";
  phaserReady: boolean;
  pwaSupported: boolean;
  activeZone: ZoneId;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  vitals: PlayerVitals;
}
