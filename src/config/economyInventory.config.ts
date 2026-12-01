import {
  InventoryItemId,
  InventoryItemState,
  RepairTargetOption,
  SupplierOrderOption,
} from "@/types/game.types";
import { ECONOMY_CONFIG } from "@/config/economy.config";

export const INITIAL_INVENTORY_ITEMS: InventoryItemState[] = [
  {
    id: "SOAP_BOTTLE",
    name: "Sabun Cuci Tangan",
    unitLabel: "botol",
    quantity: 4,
    supplierPriceIdr: 8000,
    bundleQty: 2,
  },
  {
    id: "TISSUE_ROLL",
    name: "Tisu Gulung Toilet",
    unitLabel: "rol",
    quantity: 4,
    supplierPriceIdr: 6000,
    bundleQty: 3,
  },
  {
    id: "FLOOR_CLEANER",
    name: "Cairan Pel & Karbol",
    unitLabel: "jeriken",
    quantity: 3,
    supplierPriceIdr: 12000,
    bundleQty: 2,
  },
  {
    id: "TRASH_BAG",
    name: "Kantong Sampah",
    unitLabel: "pak",
    quantity: 5,
    supplierPriceIdr: 5000,
    bundleQty: 3,
  },
];

export const SUPPLIER_ORDER_OPTIONS: SupplierOrderOption[] = [
  {
    id: "sup_soap_2",
    itemId: "SOAP_BOTTLE",
    label: "+2 Botol Sabun",
    quantity: 2,
    priceIdr: 14000,
    supplierName: "CV Berkah Higienis",
  },
  {
    id: "sup_tissue_3",
    itemId: "TISSUE_ROLL",
    label: "+3 Rol Tisu",
    quantity: 3,
    priceIdr: 15000,
    supplierName: "CV Berkah Higienis",
  },
  {
    id: "sup_cleaner_2",
    itemId: "FLOOR_CLEANER",
    label: "+2 Jeriken Karbol",
    quantity: 2,
    priceIdr: 21000,
    supplierName: "UD Mitra Kebersihan SPBU",
  },
  {
    id: "sup_trash_3",
    itemId: "TRASH_BAG",
    label: "+3 Pak Kantong Sampah",
    quantity: 3,
    priceIdr: 13000,
    supplierName: "UD Mitra Kebersihan SPBU",
  },
];

export const REPAIR_TARGET_OPTIONS: RepairTargetOption[] = [
  {
    id: "STALL_FIXTURE",
    label: "Perbaiki Engsel & Kloset Bilik",
    costIdr: 18000,
    description: "Memulihkan bilik toilet yang aus dan menurunkan kerak kloset.",
  },
  {
    id: "SINK_PLUMBING",
    label: "Perbaiki Keran & Saluran Wastafel",
    costIdr: 15000,
    description: "Memperbaiki kebocoran keran/wastafel dan membersihkan noda.",
  },
  {
    id: "MOP_GEAR",
    label: "Servis Alat Pel & Ember Petugas",
    costIdr: 12000,
    description: "Memperbaiki perlengkapan pel dan memulihkan efisiensi kerja.",
  },
];

export const SHIFT_WAGE_IDR = ECONOMY_CONFIG.shiftBonusIdr;

export const INVENTORY_ITEM_LABELS: Record<InventoryItemId, string> = {
  SOAP_BOTTLE: "Sabun",
  TISSUE_ROLL: "Tisu",
  FLOOR_CLEANER: "Karbol",
  TRASH_BAG: "Kantong Sampah",
};
