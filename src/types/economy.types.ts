export type CurrencyUnit = "IDR";

export type ItemCategory =
  | "KEBERSIHAN"
  | "PERLENGKAPAN_TOILET"
  | "MAKANAN_MINUMAN"
  | "PERBAIKAN";

export interface EconomyItemConfig {
  id: string;
  name: string;
  category: ItemCategory;
  buyPriceIdr: number;
  sellPriceIdr?: number;
  maxStack: number;
  description: string;
}

export interface ShiftPayConfig {
  shift: "PAGI" | "SIANG" | "MALAM" | "TERAKHIR";
  baseDailyWageIdr: number;
  bonusThresholdReputation: number;
  bonusAmountIdr: number;
}

export interface EconomyConfig {
  currency: CurrencyUnit;
  toiletTariffIdr: number;
  tissuePackPriceIdr: number;
  defaultTipMinIdr: number;
  defaultTipMaxIdr: number;
  startingCashIdr: number;
  startingSavingsIdr: number;
  personalExpenseSnackIdr: number;
  personalExpenseMealIdr: number;
  repairBaseCostIdr: number;
  shiftPays: ShiftPayConfig[];
  items: EconomyItemConfig[];
}

export interface LedgerEntry {
  id: string;
  timestampIso: string;
  type:
    | "TARIF_TOILET"
    | "JUAL_TISU"
    | "TIP"
    | "GAJI_HARIAN"
    | "BONUS"
    | "BELI_PERLENGKAPAN"
    | "BIAYA_PERBAIKAN"
    | "PENGELUARAN_PRIBADI"
    | "TRANSFER_TABUNGAN";
  amountIdr: number;
  note: string;
}
