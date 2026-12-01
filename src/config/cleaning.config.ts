import { CleaningActionType } from "@/types/game.types";

export const CLEANING_ACTION_LABELS: Record<CleaningActionType, string> = {
  MOP_FLOOR: "PEL LANTAI",
  SCRUB_TOILET: "SIKAT KLOSET",
  CLEAN_SINK: "BERSIHKAN WASTAFEL",
  EMPTY_TRASH: "GANTI SAMPAH",
  REFILL_SUPPLIES: "ISI SABUN & TISU",
};

export const ALL_CLEANING_ACTIONS: CleaningActionType[] = [
  "MOP_FLOOR",
  "SCRUB_TOILET",
  "CLEAN_SINK",
  "EMPTY_TRASH",
  "REFILL_SUPPLIES",
];
