export type ShiftCode = "PAGI" | "SIANG" | "MALAM" | "TERAKHIR";

export type WeatherType = "CERAH" | "MENDUNG" | "HUJAN_RINGAN" | "HUJAN_DERAS";

export type TimeOfDay = "PAGI" | "SIANG" | "SORE" | "MALAM";

export type FacingDirection = "UP" | "DOWN" | "LEFT" | "RIGHT";

export type InteractiveObjectKind =
  | "TOILET_STALL"
  | "SINK_STATION"
  | "TRASH_BIN"
  | "SUPPLY_DISPENSER"
  | "CASHIER_DESK"
  | "WAREHOUSE_RACK"
  | "STAFF_STATION"
  | "WARUNG_COUNTER"
  | "FUEL_PUMP";

export type CleaningActionType =
  | "MOP_FLOOR"
  | "SCRUB_TOILET"
  | "CLEAN_SINK"
  | "EMPTY_TRASH"
  | "REFILL_SUPPLIES";

export type VisitorNeedType = "TOILET" | "WASH_HANDS" | "SUPPLIES_CHECK";

export type VisitorStateType =
  | "WALKING_TO_QUEUE"
  | "QUEUEING"
  | "WALKING_TO_STALL"
  | "USING_FACILITY"
  | "LEAVING_PAID"
  | "LEAVING_COMPLAINED";

export interface VisitorEventLog {
  id: string;
  visitorName: string;
  kind: "ARRIVAL" | "PAYMENT" | "COMPLAINT";
  amountIdr?: number;
  tipIdr?: number;
  message: string;
  timestampIso: string;
}

export interface VisitorGameplaySummary {
  activeVisitors: number;
  queueLength: number;
  servedCount: number;
  complaintCount: number;
  earnedIdr: number;
  totalTipsIdr: number;
  recentLogs: VisitorEventLog[];
}

export type RandomEventKind =
  | "RUSH_HOUR"
  | "SUDDEN_RAIN"
  | "SPILL_INCIDENT"
  | "SUPPLY_SHORTAGE"
  | "INSPECTION_CHECK";

export interface RandomEventRecord {
  id: string;
  kind: RandomEventKind;
  title: string;
  message: string;
  gameClockLabel: string;
  timestampIso: string;
}

export interface TimeAndWorldSummary {
  day: number;
  minuteOfDay: number;
  clockLabel: string;
  shift: ShiftCode;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  timeScale: number; // 0 = pause, 1 = normal, 4 = cepat
  activeEvent: RandomEventRecord | null;
  eventHistory: RandomEventRecord[];
}

export type InventoryItemId =
  | "SOAP_BOTTLE"
  | "TISSUE_ROLL"
  | "FLOOR_CLEANER"
  | "TRASH_BAG";

export interface InventoryItemState {
  id: InventoryItemId;
  name: string;
  unitLabel: string;
  quantity: number;
  supplierPriceIdr: number;
  bundleQty: number;
}

export interface SupplierOrderOption {
  id: string;
  itemId: InventoryItemId;
  label: string;
  quantity: number;
  priceIdr: number;
  supplierName: string;
}

export interface RepairTargetOption {
  id: "STALL_FIXTURE" | "SINK_PLUMBING" | "MOP_GEAR";
  label: string;
  costIdr: number;
  description: string;
}

export interface EconomyAndInventorySummary {
  cashIdr: number;
  personalMoneyIdr: number;
  totalTipsIdr: number;
  shiftWageIdr: number;
  wagesPaidCount: number;
  repairSpendIdr: number;
  supplierSpendIdr: number;
  needsRepair: boolean;
  repairReason: string | null;
  inventory: InventoryItemState[];
  lastLedgerMessage: string;
}

export type CloudSyncStatus =
  | "IDLE"
  | "OFFLINE_CONFIG"
  | "SYNCING"
  | "SYNCED"
  | "ERROR";

export interface FirebaseAuthSummary {
  configured: boolean;
  uid: string | null;
  email: string | null;
  isAnonymous: boolean;
  loading: boolean;
}

export interface CloudSavePayload {
  uid: string;
  updatedAtIso: string;
  stage: string;
  player: {
    x: number;
    y: number;
    facing: FacingDirection;
    zoneId: ZoneId;
  };
  world: {
    day: number;
    minuteOfDay: number;
    shift: ShiftCode;
    timeOfDay: TimeOfDay;
    weather: WeatherType;
  };
  vitals: {
    overallCleanliness: number;
    stamina: number;
    reputation: number;
    completedTasksCount: number;
  };
  visitors: {
    servedCount: number;
    complaintCount: number;
    earnedIdr: number;
    totalTipsIdr: number;
  };
  economy: {
    cashIdr: number;
    personalMoneyIdr: number;
    wagesPaidCount: number;
    repairSpendIdr: number;
    supplierSpendIdr: number;
    inventory: InventoryItemState[];
  };
}

export interface CloudSyncSummary {
  status: CloudSyncStatus;
  lastSyncedAtIso: string | null;
  lastErrorMessage: string | null;
  autoSyncEnabled: boolean;
}

export interface AchievementStatusItem {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressLabel: string;
}

export interface ProgressionSummary {
  level: number;
  xp: number;
  nextLevelXp: number;
  reputation: number;
  careerTitle: string;
  nextCareerTitle: string | null;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  achievements: AchievementStatusItem[];
}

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

export interface ToiletObjectMetrics {
  floorDirt: number; // 0 (bersih) - 100 (sangat kotor)
  toiletGrime: number; // 0 (bersih) - 100 (sangat kotor)
  sinkGrime: number; // 0 (bersih) - 100 (sangat kotor)
  trashFill: number; // 0 (kosong) - 100 (penuh)
  soapLevel: number; // 0 (habis) - 100 (penuh)
  tissueLevel: number; // 0 (habis) - 100 (penuh)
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
  initialMetrics?: Partial<ToiletObjectMetrics>;
}

export interface NearbyObjectInfo {
  id: string;
  kind: InteractiveObjectKind;
  label: string;
  zoneId: ZoneId;
  stateLabel: string;
  distancePx: number;
  metrics: ToiletObjectMetrics;
  availableActions: CleaningActionType[];
}

export interface ToiletGameplaySummary {
  overallCleanliness: number; // 0 - 100
  stamina: number; // 0 - 100
  reputation: number; // 0 - 100
  completedTasksCount: number;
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
  stage:
    | "TAHAP_01_FONDASI"
    | "TAHAP_02_DUNIA_GAME"
    | "TAHAP_03_KARAKTER_PEMAIN"
    | "TAHAP_04_GAMEPLAY_TOILET"
    | "TAHAP_05_NPC_PENGUNJUNG"
    | "TAHAP_06_WAKTU_DAN_KEJADIAN"
    | "TAHAP_07_EKONOMI_DAN_INVENTORY"
    | "TAHAP_08_FIREBASE"
    | "TAHAP_09_PROGRESI_DAN_UI";
  phaserReady: boolean;
  pwaSupported: boolean;
  activeZone: ZoneId;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  vitals: PlayerVitals;
}
