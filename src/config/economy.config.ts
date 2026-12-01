export interface EconomyConfig {
  toiletTariffIdr: number;
  startingCashIdr: number;
  startingSavingsIdr: number;
  shiftBonusIdr: number;
  tipBaseIdr: number;
}

export const ECONOMY_CONFIG: EconomyConfig = {
  toiletTariffIdr: 2000,
  startingCashIdr: 25000,
  startingSavingsIdr: 50000,
  shiftBonusIdr: 15000,
  tipBaseIdr: 1000,
};

export function formatRupiah(amount: number): string {
  return `Rp${Math.max(0, Math.floor(amount)).toLocaleString("id-ID")}`;
}
