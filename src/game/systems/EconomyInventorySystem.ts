import { ECONOMY_CONFIG } from "@/config/economy.config";
import {
  INITIAL_INVENTORY_ITEMS,
  REPAIR_TARGET_OPTIONS,
  SHIFT_WAGE_IDR,
  SUPPLIER_ORDER_OPTIONS,
} from "@/config/economyInventory.config";
import {
  CleaningActionType,
  EconomyAndInventorySummary,
  InventoryItemId,
  InventoryItemState,
  RepairTargetOption,
} from "@/types/game.types";

export interface EconomyActionFeedback {
  ok: boolean;
  message: string;
  timestampIso: string;
}

export class EconomyInventorySystem {
  private cashIdr: number = ECONOMY_CONFIG.startingCashIdr;
  private personalMoneyIdr: number = ECONOMY_CONFIG.startingSavingsIdr;
  private totalTipsIdr = 0;
  private shiftWageIdr: number = SHIFT_WAGE_IDR;
  private wagesPaidCount = 0;
  private repairSpendIdr = 0;
  private supplierSpendIdr = 0;
  private needsRepair = false;
  private repairReason: string | null = null;
  private inventory: InventoryItemState[] = INITIAL_INVENTORY_ITEMS.map(
    (item) => ({ ...item })
  );
  private lastLedgerMessage =
    "Kas & inventory siap. Pembayaran tarif toilet dan tip masuk ke kas.";

  constructor() {
    this.emitSummary();
  }

  public getCashIdr(): number {
    return this.cashIdr;
  }

  public getPersonalMoneyIdr(): number {
    return this.personalMoneyIdr;
  }

  public getItemQuantity(itemId: InventoryItemId): number {
    return this.inventory.find((i) => i.id === itemId)?.quantity ?? 0;
  }

  public canConsumeForCleaning(actionType: CleaningActionType): boolean {
    switch (actionType) {
      case "MOP_FLOOR":
        return this.getItemQuantity("FLOOR_CLEANER") > 0;
      case "SCRUB_TOILET":
        return (
          this.getItemQuantity("FLOOR_CLEANER") > 0 ||
          this.getItemQuantity("SOAP_BOTTLE") > 0
        );
      case "CLEAN_SINK":
        return this.getItemQuantity("SOAP_BOTTLE") > 0;
      case "EMPTY_TRASH":
        return this.getItemQuantity("TRASH_BAG") > 0;
      case "REFILL_SUPPLIES":
        return (
          this.getItemQuantity("SOAP_BOTTLE") > 0 ||
          this.getItemQuantity("TISSUE_ROLL") > 0
        );
    }
  }

  public consumeForCleaning(actionType: CleaningActionType): {
    ok: boolean;
    reason?: string;
  } {
    if (actionType === "MOP_FLOOR") {
      if (this.getItemQuantity("FLOOR_CLEANER") <= 0) {
        return {
          ok: false,
          reason: "Stok Cairan Pel & Karbol habis! Beli di Pemasok.",
        };
      }
      this.adjustInventory("FLOOR_CLEANER", -1);
      this.lastLedgerMessage = "Terpakai 1 jeriken Cairan Pel & Karbol.";
      this.emitSummary();
      return { ok: true };
    }

    if (actionType === "SCRUB_TOILET") {
      if (this.getItemQuantity("FLOOR_CLEANER") > 0) {
        this.adjustInventory("FLOOR_CLEANER", -1);
        this.lastLedgerMessage =
          "Terpakai 1 jeriken Karbol untuk menyikat kloset.";
        this.emitSummary();
        return { ok: true };
      }
      if (this.getItemQuantity("SOAP_BOTTLE") > 0) {
        this.adjustInventory("SOAP_BOTTLE", -1);
        this.lastLedgerMessage =
          "Terpakai 1 botol Sabun untuk menyikat kloset.";
        this.emitSummary();
        return { ok: true };
      }
      return {
        ok: false,
        reason: "Stok Karbol & Sabun habis! Beli di Pemasok.",
      };
    }

    if (actionType === "CLEAN_SINK") {
      if (this.getItemQuantity("SOAP_BOTTLE") <= 0) {
        return {
          ok: false,
          reason: "Stok Sabun habis! Beli di Pemasok.",
        };
      }
      this.adjustInventory("SOAP_BOTTLE", -1);
      this.lastLedgerMessage =
        "Terpakai 1 botol Sabun untuk membersihkan wastafel.";
      this.emitSummary();
      return { ok: true };
    }

    if (actionType === "EMPTY_TRASH") {
      if (this.getItemQuantity("TRASH_BAG") <= 0) {
        return {
          ok: false,
          reason: "Stok Kantong Sampah habis! Beli di Pemasok.",
        };
      }
      this.adjustInventory("TRASH_BAG", -1);
      this.lastLedgerMessage = "Terpakai 1 pak/kantong sampah baru.";
      this.emitSummary();
      return { ok: true };
    }

    if (actionType === "REFILL_SUPPLIES") {
      let usedAny = false;
      const parts: string[] = [];
      if (this.getItemQuantity("SOAP_BOTTLE") > 0) {
        this.adjustInventory("SOAP_BOTTLE", -1);
        usedAny = true;
        parts.push("1 botol Sabun");
      }
      if (this.getItemQuantity("TISSUE_ROLL") > 0) {
        this.adjustInventory("TISSUE_ROLL", -1);
        usedAny = true;
        parts.push("1 rol Tisu");
      }
      if (!usedAny) {
        return {
          ok: false,
          reason: "Stok Sabun & Tisu habis! Beli di Pemasok.",
        };
      }
      this.lastLedgerMessage = `Terpakai ${parts.join(" & ")} untuk isi ulang.`;
      this.emitSummary();
      return { ok: true };
    }

    return { ok: true };
  }

  public recordVisitorPaymentAndTip(
    tariffIdr: number,
    reputation: number
  ): { tariffIdr: number; tipIdr: number } {
    const tipEligible = reputation >= 72 && Math.random() < 0.45;
    const tipIdr = tipEligible ? ECONOMY_CONFIG.tipBaseIdr : 0;

    this.cashIdr += tariffIdr + tipIdr;
    this.totalTipsIdr += tipIdr;

    this.lastLedgerMessage =
      tipIdr > 0
        ? `Kas +Rp${tariffIdr.toLocaleString("id-ID")} + tip Rp${tipIdr.toLocaleString("id-ID")} dari pengunjung puas.`
        : `Kas +Rp${tariffIdr.toLocaleString("id-ID")} dari tarif toilet.`;

    this.emitSummary();
    return { tariffIdr, tipIdr };
  }

  public buySupplierPackage(
    optionId: string,
    fundSource: "CASH" | "PERSONAL" = "CASH"
  ): EconomyActionFeedback {
    const option = SUPPLIER_ORDER_OPTIONS.find((o) => o.id === optionId);
    if (!option) {
      return {
        ok: false,
        message: "Paket pemasok tidak ditemukan.",
        timestampIso: new Date().toISOString(),
      };
    }

    const paid = this.spendFunds(option.priceIdr, fundSource);
    if (!paid) {
      return {
        ok: false,
        message: `Dana ${fundSource === "CASH" ? "Kas" : "Uang Pribadi"} tidak cukup untuk ${option.label} (Rp${option.priceIdr.toLocaleString("id-ID")}).`,
        timestampIso: new Date().toISOString(),
      };
    }

    this.adjustInventory(option.itemId, option.quantity);
    this.supplierSpendIdr += option.priceIdr;
    this.lastLedgerMessage = `Beli ${option.label} dari ${option.supplierName} (-Rp${option.priceIdr.toLocaleString("id-ID")}).`;
    this.emitSummary();
    this.emitFeedback(true, this.lastLedgerMessage);

    return {
      ok: true,
      message: this.lastLedgerMessage,
      timestampIso: new Date().toISOString(),
    };
  }

  public executeRepair(
    targetId: RepairTargetOption["id"],
    fundSource: "CASH" | "PERSONAL" = "CASH"
  ): EconomyActionFeedback {
    const repairOption = REPAIR_TARGET_OPTIONS.find((r) => r.id === targetId);
    if (!repairOption) {
      return {
        ok: false,
        message: "Opsi perbaikan tidak dikenal.",
        timestampIso: new Date().toISOString(),
      };
    }

    const paid = this.spendFunds(repairOption.costIdr, fundSource);
    if (!paid) {
      return {
        ok: false,
        message: `Dana ${fundSource === "CASH" ? "Kas" : "Uang Pribadi"} tidak cukup untuk biaya perbaikan Rp${repairOption.costIdr.toLocaleString("id-ID")}.`,
        timestampIso: new Date().toISOString(),
      };
    }

    this.repairSpendIdr += repairOption.costIdr;
    this.needsRepair = false;
    this.repairReason = null;
    this.lastLedgerMessage = `Perbaikan selesai: ${repairOption.label} (-Rp${repairOption.costIdr.toLocaleString("id-ID")}).`;
    this.emitSummary();
    this.emitFeedback(true, this.lastLedgerMessage);

    return {
      ok: true,
      message: this.lastLedgerMessage,
      timestampIso: new Date().toISOString(),
    };
  }

  public payShiftWage(fundSource: "CASH" | "PERSONAL" = "CASH"): EconomyActionFeedback {
    const wage = this.shiftWageIdr;
    const paid = this.spendFunds(wage, fundSource);
    if (!paid) {
      return {
        ok: false,
        message: `Dana ${fundSource === "CASH" ? "Kas" : "Uang Pribadi"} kurang untuk gaji shift Rp${wage.toLocaleString("id-ID")}.`,
        timestampIso: new Date().toISOString(),
      };
    }

    this.wagesPaidCount += 1;
    this.lastLedgerMessage = `Gaji shift Rp${wage.toLocaleString("id-ID")} dibayarkan (${fundSource === "CASH" ? "dari Kas" : "dari Uang Pribadi"}).`;
    this.emitSummary();
    this.emitFeedback(true, this.lastLedgerMessage);

    return {
      ok: true,
      message: this.lastLedgerMessage,
      timestampIso: new Date().toISOString(),
    };
  }

  public transferCashToPersonal(amountIdr: number): EconomyActionFeedback {
    const safeAmount = Math.max(0, Math.floor(amountIdr));
    if (safeAmount <= 0 || this.cashIdr < safeAmount) {
      return {
        ok: false,
        message: "Saldo kas tidak mencukupi untuk setor ke uang pribadi.",
        timestampIso: new Date().toISOString(),
      };
    }

    this.cashIdr -= safeAmount;
    this.personalMoneyIdr += safeAmount;
    this.lastLedgerMessage = `Setor Rp${safeAmount.toLocaleString("id-ID")} dari Kas ke Uang Pribadi.`;
    this.emitSummary();
    this.emitFeedback(true, this.lastLedgerMessage);

    return {
      ok: true,
      message: this.lastLedgerMessage,
      timestampIso: new Date().toISOString(),
    };
  }

  public flagRepairNeeded(reason: string): void {
    this.needsRepair = true;
    this.repairReason = reason;
    this.lastLedgerMessage = `Perlu perbaikan: ${reason}`;
    this.emitSummary();
  }

  private spendFunds(
    amountIdr: number,
    source: "CASH" | "PERSONAL"
  ): boolean {
    if (source === "CASH") {
      if (this.cashIdr < amountIdr) {
        return false;
      }
      this.cashIdr -= amountIdr;
      return true;
    }

    if (this.personalMoneyIdr < amountIdr) {
      return false;
    }
    this.personalMoneyIdr -= amountIdr;
    return true;
  }

  private adjustInventory(itemId: InventoryItemId, deltaQty: number): void {
    this.inventory = this.inventory.map((item) =>
      item.id === itemId
        ? { ...item, quantity: Math.max(0, item.quantity + deltaQty) }
        : item
    );
  }

  private emitFeedback(ok: boolean, message: string): void {
    if (typeof window === "undefined") {
      return;
    }
    const payload: EconomyActionFeedback = {
      ok,
      message,
      timestampIso: new Date().toISOString(),
    };
    window.dispatchEvent(
      new CustomEvent<EconomyActionFeedback>("ttst:economy-feedback", {
        detail: payload,
      })
    );
  }

  public emitSummary(): void {
    if (typeof window === "undefined") {
      return;
    }

    const summary: EconomyAndInventorySummary = {
      cashIdr: this.cashIdr,
      personalMoneyIdr: this.personalMoneyIdr,
      totalTipsIdr: this.totalTipsIdr,
      shiftWageIdr: this.shiftWageIdr,
      wagesPaidCount: this.wagesPaidCount,
      repairSpendIdr: this.repairSpendIdr,
      supplierSpendIdr: this.supplierSpendIdr,
      needsRepair: this.needsRepair,
      repairReason: this.repairReason,
      inventory: this.inventory.map((item) => ({ ...item })),
      lastLedgerMessage: this.lastLedgerMessage,
    };

    window.dispatchEvent(
      new CustomEvent<EconomyAndInventorySummary>("ttst:economy-summary", {
        detail: summary,
      })
    );
  }
}
