import {
  ObstacleDefinition,
  ZoneDefinition,
  ZoneId,
} from "@/types/game.types";

export const SPBU_WORLD_CONFIG = {
  worldWidth: 1280,
  worldHeight: 864,
  spawnPoint: {
    x: 420,
    y: 590,
  },
  playerRadius: 11,
  playerSpeedPxPerSec: 195,
  cameraLerp: 0.14,
} as const;

export const SPBU_ZONES: ZoneDefinition[] = [
  {
    id: "JALAN_RAYA",
    label: "JALAN RAYA",
    x: 0,
    y: 0,
    width: 1280,
    height: 144,
  },
  {
    id: "PARKIR_MOTOR_MOBIL",
    label: "PARKIR MOTOR & MOBIL",
    x: 32,
    y: 168,
    width: 520,
    height: 272,
  },
  {
    id: "SPBU_KANOPI",
    label: "KANOPI SPBU",
    x: 584,
    y: 168,
    width: 664,
    height: 272,
  },
  {
    id: "LOKET_KASIR",
    label: "LOKET KASIR & TOILET",
    x: 584,
    y: 472,
    width: 220,
    height: 152,
  },
  {
    id: "TOILET_UMUM",
    label: "BANGUNAN TOILET UMUM",
    x: 32,
    y: 472,
    width: 520,
    height: 356,
  },
  {
    id: "GUDANG_PERLENGKAPAN",
    label: "GUDANG PERLENGKAPAN",
    x: 584,
    y: 648,
    width: 312,
    height: 180,
  },
  {
    id: "RUANG_PETUGAS",
    label: "RUANG PETUGAS",
    x: 920,
    y: 472,
    width: 328,
    height: 176,
  },
  {
    id: "WARUNG_KECIL",
    label: "WARUNG KECIL",
    x: 920,
    y: 668,
    width: 328,
    height: 160,
  },
];

// Titik tengah koordinat merupakan pusat objek fisik pada Phaser Arcade Physics
export const SPBU_OBSTACLES: ObstacleDefinition[] = [
  // Pembatas jalan raya ke area SPBU (dengan celah akses masuk)
  {
    id: "road_rail_left",
    category: "PARKING_BARRIER",
    label: "Pembatas Jalan",
    x: 240,
    y: 152,
    width: 420,
    height: 14,
  },
  {
    id: "road_rail_right",
    category: "PARKING_BARRIER",
    label: "Pembatas Jalan",
    x: 980,
    y: 152,
    width: 420,
    height: 14,
  },

  // Pulau dispenser BBM di bawah kanopi SPBU
  {
    id: "pump_island_1",
    category: "DISPENSER",
    label: "Dispenser BBM 1",
    x: 780,
    y: 264,
    width: 120,
    height: 36,
  },
  {
    id: "pump_island_2",
    category: "DISPENSER",
    label: "Dispenser BBM 2",
    x: 1020,
    y: 264,
    width: 120,
    height: 36,
  },
  {
    id: "pump_island_3",
    category: "DISPENSER",
    label: "Dispenser BBM 3",
    x: 780,
    y: 356,
    width: 120,
    height: 36,
  },
  {
    id: "pump_island_4",
    category: "DISPENSER",
    label: "Dispenser BBM 4",
    x: 1020,
    y: 356,
    width: 120,
    height: 36,
  },

  // Dinding bangunan toilet umum (pintu masuk di sisi kanan bawah x=552, y=730)
  {
    id: "toilet_wall_top",
    category: "WALL",
    label: "Dinding Toilet Utara",
    x: 292,
    y: 478,
    width: 520,
    height: 16,
  },
  {
    id: "toilet_wall_left",
    category: "WALL",
    label: "Dinding Toilet Barat",
    x: 40,
    y: 650,
    width: 16,
    height: 356,
  },
  {
    id: "toilet_wall_bottom",
    category: "WALL",
    label: "Dinding Toilet Selatan",
    x: 292,
    y: 820,
    width: 520,
    height: 16,
  },
  {
    id: "toilet_wall_right_upper",
    category: "WALL",
    label: "Dinding Toilet Timur Atas",
    x: 544,
    y: 576,
    width: 16,
    height: 196,
  },
  {
    id: "toilet_wall_right_lower",
    category: "WALL",
    label: "Dinding Toilet Timur Bawah",
    x: 544,
    y: 796,
    width: 16,
    height: 56,
  },

  // Sekat bilik kloset & deretan wastafel dalam bangunan toilet
  {
    id: "stall_divider_1",
    category: "FIXTURE",
    label: "Sekat Bilik 1",
    x: 180,
    y: 556,
    width: 12,
    height: 112,
  },
  {
    id: "stall_divider_2",
    category: "FIXTURE",
    label: "Sekat Bilik 2",
    x: 310,
    y: 556,
    width: 12,
    height: 112,
  },
  {
    id: "sink_counter",
    category: "FIXTURE",
    label: "Meja Wastafel",
    x: 245,
    y: 742,
    width: 220,
    height: 24,
  },

  // Meja loket kasir toilet
  {
    id: "cashier_counter",
    category: "FIXTURE",
    label: "Meja Kasir Toilet",
    x: 694,
    y: 548,
    width: 110,
    height: 28,
  },

  // Dinding gudang perlengkapan (pintu masuk di sisi kiri x=592, y=738)
  {
    id: "warehouse_wall_top",
    category: "WALL",
    label: "Dinding Gudang Utara",
    x: 740,
    y: 654,
    width: 312,
    height: 16,
  },
  {
    id: "warehouse_wall_bottom",
    category: "WALL",
    label: "Dinding Gudang Selatan",
    x: 740,
    y: 820,
    width: 312,
    height: 16,
  },
  {
    id: "warehouse_wall_right",
    category: "WALL",
    label: "Dinding Gudang Timur",
    x: 888,
    y: 738,
    width: 16,
    height: 180,
  },
  {
    id: "warehouse_rack",
    category: "FIXTURE",
    label: "Rak Perlengkapan",
    x: 790,
    y: 736,
    width: 108,
    height: 36,
  },

  // Dinding ruang petugas (pintu masuk di sisi kiri x=928, y=560)
  {
    id: "staff_wall_top",
    category: "WALL",
    label: "Dinding Ruang Petugas Utara",
    x: 1084,
    y: 478,
    width: 328,
    height: 16,
  },
  {
    id: "staff_wall_bottom",
    category: "WALL",
    label: "Dinding Ruang Petugas Selatan",
    x: 1084,
    y: 642,
    width: 328,
    height: 16,
  },
  {
    id: "staff_wall_right",
    category: "WALL",
    label: "Dinding Ruang Petugas Timur",
    x: 1240,
    y: 560,
    width: 16,
    height: 176,
  },

  // Dinding & konter warung kecil (pintu masuk di sisi kiri x=928, y=748)
  {
    id: "warung_wall_top",
    category: "WALL",
    label: "Dinding Warung Utara",
    x: 1084,
    y: 674,
    width: 328,
    height: 16,
  },
  {
    id: "warung_wall_bottom",
    category: "WALL",
    label: "Dinding Warung Selatan",
    x: 1084,
    y: 820,
    width: 328,
    height: 16,
  },
  {
    id: "warung_wall_right",
    category: "WALL",
    label: "Dinding Warung Timur",
    x: 1240,
    y: 748,
    width: 16,
    height: 160,
  },
  {
    id: "warung_counter",
    category: "WARUNG",
    label: "Etalase Warung Kecil",
    x: 1120,
    y: 748,
    width: 110,
    height: 28,
  },
];

export function resolveZoneAtPosition(
  x: number,
  y: number
): { zoneId: ZoneId; zoneLabel: string } {
  for (const zone of SPBU_ZONES) {
    const withinX = x >= zone.x && x <= zone.x + zone.width;
    const withinY = y >= zone.y && y <= zone.y + zone.height;
    if (withinX && withinY) {
      return { zoneId: zone.id, zoneLabel: zone.label };
    }
  }
  return { zoneId: "PARKIR_MOTOR_MOBIL", zoneLabel: "AREA SPBU" };
}
