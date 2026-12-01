import { LedgerEntry } from "./economy.types";
import { PlayerVitals } from "./game.types";

export interface PlayerProfileDoc {
  uid: string;
  displayName: string;
  careerLevel: number;
  careerTitle: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface InventorySlotDoc {
  itemId: string;
  quantity: number;
}

export interface SaveGameDoc {
  saveId: string;
  uid: string;
  cashIdr: number;
  savingsIdr: number;
  vitals: PlayerVitals;
  inventory: InventorySlotDoc[];
  ledger: LedgerEntry[];
  achievementsUnlocked: string[];
  tutorialCompleted: boolean;
  updatedAtIso: string;
}

export interface PlayerSettingsDoc {
  uid: string;
  soundEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  touchControlsEnabled: boolean;
  updatedAtIso: string;
}
