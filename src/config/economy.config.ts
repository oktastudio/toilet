import { EconomyConfig } from "@/types/economy.types";

export const ECONOMY_CONFIG: EconomyConfig = {
  currency: "IDR",
  toiletTariffIdr: 2000,
  tissuePackPriceIdr: 3000,
  defaultTipMinIdr: 1000,
  defaultTipMaxIdr: 5000,
  startingCashIdr: 25000,
  startingSavingsIdr: 50000,
  personalExpenseSnackIdr: 5000,
  personalExpenseMealIdr: 15000,
  repairBaseCostIdr: 15000,
  shiftPays: [
    {
      shift: "PAGI",
      baseDailyWageIdr: 45000,
      bonusThresholdReputation: 75,
      bonusAmountIdr: 10000,
    },
    {
      shift: "SIANG",
      baseDailyWageIdr: 50000,
      bonusThresholdReputation: 75,
      bonusAmountIdr: 12000,
    },
    {
      shift: "MALAM",
      baseDailyWageIdr: 60000,
      bonusThresholdReputation: 80,
      bonusAmountIdr: 15000,
    },
    {
      shift: "TERAKHIR",
      baseDailyWageIdr: 75000,
      bonusThresholdReputation: 85,
      bonusAmountIdr: 25000,
    },
  ],
  items: [
    {
      id: "tissue_roll",
      name: "Tisu Gulung Toilet",
      category: "PERLENGKAPAN_TOILET",
      buyPriceIdr: 2000,
      sellPriceIdr: 3000,
      maxStack: 50,
      description: "Dipakai untuk mengisi dispenser tisu atau dijual ke pengunjung.",
    },
    {
      id: "liquid_soap",
      name: "Sabun Cuci Tangan Refill",
      category: "PERLENGKAPAN_TOILET",
      buyPriceIdr: 8000,
      maxStack: 20,
      description: "Isi ulang dispenser sabun di area wastafel.",
    },
    {
      id: "trash_bag",
      name: "Kantong Sampah Tebal",
      category: "KEBERSIHAN",
      buyPriceIdr: 6000,
      maxStack: 30,
      description: "Pengganti tempat sampah penuh di bilik dan area umum.",
    },
    {
      id: "floor_cleaner",
      name: "Cairan Pel Karbol",
      category: "KEBERSIHAN",
      buyPriceIdr: 10000,
      maxStack: 20,
      description: "Meningkatkan efektivitas mengepel lantai toilet dan selasar.",
    },
    {
      id: "bowl_cleaner",
      name: "Pembersih Kloset & Wastafel",
      category: "KEBERSIHAN",
      buyPriceIdr: 12000,
      maxStack: 20,
      description: "Membersihkan kerak kloset dan noda wastafel secara menyeluruh.",
    },
    {
      id: "repair_kit",
      name: "Kit Perbaikan Kran & Pipa",
      category: "PERBAIKAN",
      buyPriceIdr: 20000,
      maxStack: 10,
      description: "Digunakan untuk memperbaiki fasilitas toilet yang rusak.",
    },
    {
      id: "warung_kopi_roti",
      name: "Kopi Sachet & Roti Warung",
      category: "MAKANAN_MINUMAN",
      buyPriceIdr: 7000,
      maxStack: 15,
      description: "Menambah stamina dan mengurangi rasa lapar saat shift.",
    },
  ],
};

export function formatRupiah(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}
