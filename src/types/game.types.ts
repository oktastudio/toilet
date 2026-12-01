export type ShiftCode = "PAGI" | "SIANG" | "MALAM" | "TERAKHIR";

export type WeatherType = "CERAH" | "MENDUNG" | "HUJAN_RINGAN" | "HUJAN_DERAS";

export type TimeOfDay = "PAGI" | "SIANG" | "SORE" | "MALAM";

export type ZoneId =
  | "SPBU_KANopi"
  | "TOILET_UMUM"
  | "LOKET_KASIR"
  | "PARKIR_MOTOR_MOBIL"
  | "WARUNG_KECIL"
  | "RUANG_PETUGAS"
  | "GUDANG_PERLENGKAPAN"
  | "JALAN_RAYA";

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
  stage: "TAHAP_01_FONDASI";
  phaserReady: boolean;
  pwaSupported: boolean;
  activeZone: ZoneId;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  vitals: PlayerVitals;
}
