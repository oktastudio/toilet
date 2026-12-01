"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import nextDynamic from "next/dynamic";
import Link from "next/link";
import { VirtualJoystick } from "@/components/hud/VirtualJoystick";
import {
  ALL_CLEANING_ACTIONS,
  CLEANING_ACTION_LABELS,
} from "@/config/cleaning.config";
import { formatRupiah } from "@/config/economy.config";
import {
  INITIAL_INVENTORY_ITEMS,
  REPAIR_TARGET_OPTIONS,
  SHIFT_WAGE_IDR,
  SUPPLIER_ORDER_OPTIONS,
} from "@/config/economyInventory.config";
import { TUTORIAL_STEPS } from "@/config/progression.config";
import { ProgressionSystem } from "@/game/systems/ProgressionSystem";
import {
  registerWithEmailAccount,
  signInGuestAnonymous,
  signInWithEmailAccount,
  signOutFirebaseAccount,
  subscribeFirebaseAuth,
} from "@/lib/firebase/auth.service";
import { isFirebaseConfigured } from "@/lib/firebase/client";
import type { SceneFoundationSnapshot } from "@/game/scenes/FoundationBootScene";
import type { InteractionResultEvent } from "@/game/systems/ObjectInteractionSystem";
import type {
  CleaningActionType,
  CloudSyncSummary,
  EconomyAndInventorySummary,
  FirebaseAuthSummary,
  NearbyObjectInfo,
  RepairTargetOption,
  TimeAndWorldSummary,
  ToiletGameplaySummary,
  VisitorGameplaySummary,
} from "@/types/game.types";

export const dynamic = "force-dynamic";

const PhaserGameContainer = nextDynamic(
  () =>
    import("@/game/PhaserGameContainer").then(
      (mod) => mod.PhaserGameContainer
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-xs text-slate-300">
        Memuat mesin game Phaser 3...
      </div>
    ),
  }
);

type UtilityTab = "PROGRESI" | "STATISTIK" | "TUTORIAL" | "MENU";

export default function GameFoundationPage() {
  const [snapshot, setSnapshot] = useState<SceneFoundationSnapshot | null>(
    null
  );
  const [nearbyObject, setNearbyObject] = useState<NearbyObjectInfo | null>(
    null
  );
  const [lastInteraction, setLastInteraction] =
    useState<InteractionResultEvent | null>(null);
  const [fundSource, setFundSource] = useState<"CASH" | "PERSONAL">("CASH");
  const [activeTab, setActiveTab] = useState<UtilityTab>("PROGRESI");
  const [showUtilityDrawer, setShowUtilityDrawer] = useState(true);

  const [authSummary, setAuthSummary] = useState<FirebaseAuthSummary>({
    configured: false,
    uid: null,
    email: null,
    isAnonymous: false,
    loading: true,
  });
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  const [cloudSync, setCloudSync] = useState<CloudSyncSummary>({
    status: "IDLE",
    lastSyncedAtIso: null,
    lastErrorMessage: null,
    autoSyncEnabled: true,
  });

  const [summary, setSummary] = useState<ToiletGameplaySummary>({
    overallCleanliness: 65,
    stamina: 100,
    reputation: 70,
    completedTasksCount: 0,
  });
  const [visitorSummary, setVisitorSummary] = useState<VisitorGameplaySummary>({
    activeVisitors: 0,
    queueLength: 0,
    servedCount: 0,
    complaintCount: 0,
    earnedIdr: 0,
    totalTipsIdr: 0,
    recentLogs: [],
  });
  const [timeSummary, setTimeSummary] = useState<TimeAndWorldSummary>({
    day: 1,
    minuteOfDay: 1260,
    clockLabel: "Hari 1 · 21:00",
    shift: "TERAKHIR",
    timeOfDay: "MALAM",
    weather: "CERAH",
    timeScale: 1,
    activeEvent: null,
    eventHistory: [],
  });
  const [economySummary, setEconomySummary] =
    useState<EconomyAndInventorySummary>({
      cashIdr: 25000,
      personalMoneyIdr: 50000,
      totalTipsIdr: 0,
      shiftWageIdr: SHIFT_WAGE_IDR,
      wagesPaidCount: 0,
      repairSpendIdr: 0,
      supplierSpendIdr: 0,
      needsRepair: false,
      repairReason: null,
      inventory: INITIAL_INVENTORY_ITEMS,
      lastLedgerMessage:
        "Kas & inventory siap. Pembayaran tarif toilet dan tip masuk ke kas.",
    });

  const progressionEvaluator = useMemo(() => new ProgressionSystem(), []);
  const progression = useMemo(
    () =>
      progressionEvaluator.evaluate({
        completedTasksCount: summary.completedTasksCount,
        servedCount: visitorSummary.servedCount,
        totalTipsIdr: economySummary.totalTipsIdr,
        reputation: summary.reputation,
        wagesPaidCount: economySummary.wagesPaidCount,
      }),
    [
      progressionEvaluator,
      summary.completedTasksCount,
      summary.reputation,
      visitorSummary.servedCount,
      economySummary.totalTipsIdr,
      economySummary.wagesPaidCount,
    ]
  );

  const handleSceneReady = useCallback((nextSnapshot: SceneFoundationSnapshot) => {
    setSnapshot(nextSnapshot);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const configured = isFirebaseConfigured();
    setAuthSummary((prev) => ({ ...prev, configured, loading: configured }));

    const unsubAuth = subscribeFirebaseAuth((nextAuth) => {
      setAuthSummary(nextAuth);
      window.dispatchEvent(
        new CustomEvent("ttst:firebase-auth-context", {
          detail: { uid: nextAuth.uid, configured: nextAuth.configured },
        })
      );
    });

    const onNearby = (event: Event) => {
      const customEvent = event as CustomEvent<NearbyObjectInfo | null>;
      setNearbyObject(customEvent.detail ?? null);
    };

    const onInteractionResult = (event: Event) => {
      const customEvent = event as CustomEvent<InteractionResultEvent>;
      if (customEvent.detail) {
        setLastInteraction(customEvent.detail);
      }
    };

    const onSummary = (event: Event) => {
      const customEvent = event as CustomEvent<ToiletGameplaySummary>;
      if (customEvent.detail) {
        setSummary(customEvent.detail);
      }
    };

    const onVisitorSummary = (event: Event) => {
      const customEvent = event as CustomEvent<VisitorGameplaySummary>;
      if (customEvent.detail) {
        setVisitorSummary(customEvent.detail);
      }
    };

    const onTimeSummary = (event: Event) => {
      const customEvent = event as CustomEvent<TimeAndWorldSummary>;
      if (customEvent.detail) {
        setTimeSummary(customEvent.detail);
      }
    };

    const onEconomySummary = (event: Event) => {
      const customEvent = event as CustomEvent<EconomyAndInventorySummary>;
      if (customEvent.detail) {
        setEconomySummary(customEvent.detail);
      }
    };

    const onCloudSync = (event: Event) => {
      const customEvent = event as CustomEvent<CloudSyncSummary>;
      if (customEvent.detail) {
        setCloudSync(customEvent.detail);
      }
    };

    window.addEventListener("ttst:nearby-object", onNearby);
    window.addEventListener("ttst:interaction-result", onInteractionResult);
    window.addEventListener("ttst:toilet-summary", onSummary);
    window.addEventListener("ttst:visitor-summary", onVisitorSummary);
    window.addEventListener("ttst:time-summary", onTimeSummary);
    window.addEventListener("ttst:economy-summary", onEconomySummary);
    window.addEventListener("ttst:cloud-sync-summary", onCloudSync);

    return () => {
      if (unsubAuth) {
        unsubAuth();
      }
      window.removeEventListener("ttst:nearby-object", onNearby);
      window.removeEventListener("ttst:interaction-result", onInteractionResult);
      window.removeEventListener("ttst:toilet-summary", onSummary);
      window.removeEventListener("ttst:visitor-summary", onVisitorSummary);
      window.removeEventListener("ttst:time-summary", onTimeSummary);
      window.removeEventListener("ttst:economy-summary", onEconomySummary);
      window.removeEventListener("ttst:cloud-sync-summary", onCloudSync);
    };
  }, []);

  const handleGuestSignIn = async () => {
    try {
      setAuthMessage(null);
      const res = await signInGuestAnonymous();
      setAuthSummary(res);
      setAuthMessage("Masuk sebagai tamu anonim berhasil.");
    } catch (err) {
      setAuthMessage(
        err instanceof Error ? err.message : "Gagal masuk tamu anonim."
      );
    }
  };

  const handleEmailSignIn = async () => {
    try {
      setAuthMessage(null);
      const res = await signInWithEmailAccount(emailInput, passwordInput);
      setAuthSummary(res);
      setAuthMessage("Berhasil masuk dengan akun email.");
    } catch (err) {
      setAuthMessage(
        err instanceof Error ? err.message : "Gagal masuk email."
      );
    }
  };

  const handleEmailRegister = async () => {
    try {
      setAuthMessage(null);
      const res = await registerWithEmailAccount(emailInput, passwordInput);
      setAuthSummary(res);
      setAuthMessage("Akun email berhasil didaftarkan.");
    } catch (err) {
      setAuthMessage(
        err instanceof Error ? err.message : "Gagal mendaftar akun."
      );
    }
  };

  const handleSignOut = async () => {
    try {
      setAuthMessage(null);
      const res = await signOutFirebaseAccount();
      setAuthSummary(res);
      setAuthMessage("Keluar dari sesi akun.");
    } catch (err) {
      setAuthMessage(err instanceof Error ? err.message : "Gagal keluar.");
    }
  };

  const dispatchMoveVector = useCallback((x: number, y: number) => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:touch-move", {
        detail: { x, y },
      })
    );
  }, []);

  const dispatchInteract = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(new CustomEvent("ttst:interact"));
  }, []);

  const dispatchCleaningAction = useCallback((actionType: CleaningActionType) => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:cleaning-action", {
        detail: { actionType },
      })
    );
  }, []);

  const dispatchTimeScale = useCallback((scale: number) => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:set-time-scale", {
        detail: { scale },
      })
    );
  }, []);

  const dispatchNextShift = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(new CustomEvent("ttst:next-shift"));
  }, []);

  const dispatchRandomEvent = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:trigger-event", {
        detail: {},
      })
    );
  }, []);

  const dispatchBuySupplier = useCallback(
    (optionId: string) => {
      if (typeof window === "undefined") {
        return;
      }
      window.dispatchEvent(
        new CustomEvent("ttst:buy-supplier", {
          detail: { optionId, fundSource },
        })
      );
    },
    [fundSource]
  );

  const dispatchRepair = useCallback(
    (targetId: RepairTargetOption["id"]) => {
      if (typeof window === "undefined") {
        return;
      }
      window.dispatchEvent(
        new CustomEvent("ttst:repair-action", {
          detail: { targetId, fundSource },
        })
      );
    },
    [fundSource]
  );

  const dispatchPayWage = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:pay-wage", {
        detail: { fundSource },
      })
    );
  }, [fundSource]);

  const dispatchTransferPersonal = useCallback((amountIdr: number) => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:transfer-personal", {
        detail: { amountIdr },
      })
    );
  }, []);

  const dispatchSyncNow = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(new CustomEvent("ttst:cloud-sync-now"));
  }, []);

  const dispatchLoadSave = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(new CustomEvent("ttst:cloud-load-save"));
  }, []);

  const dispatchToggleAutoSync = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("ttst:cloud-toggle-auto", {
        detail: { enabled: !cloudSync.autoSyncEnabled },
      })
    );
  }, [cloudSync.autoSyncEnabled]);

  return (
    <div className="ttst-shell safe-area-pad flex min-h-dvh flex-col gap-2.5 bg-slate-950 text-slate-50">
      <header className="ttst-card flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5">
        <div className="space-y-0.5">
          <h1 className="text-sm font-bold tracking-wide text-white sm:text-base">
            TOILET TYCOON: SHIFT TERAKHIR — TAHAP 09: PROGRESI & UI
          </h1>
          <p className="text-xs text-slate-300">
            <span className="font-semibold text-amber-300">
              {timeSummary.clockLabel}
            </span>{" "}
            · Shift: {timeSummary.shift} · Lv.{progression.level} (
            {progression.xp}/{progression.nextLevelXp} XP) ·{" "}
            <span className="font-semibold text-sky-300">
              {progression.careerTitle}
            </span>
          </p>
          <p className="text-xs text-slate-300">
            Kas:{" "}
            <span className="font-semibold text-emerald-400">
              {formatRupiah(economySummary.cashIdr)}
            </span>{" "}
            · Pribadi:{" "}
            <span className="font-semibold text-sky-400">
              {formatRupiah(economySummary.personalMoneyIdr)}
            </span>{" "}
            · Reputasi: {summary.reputation} · Kebersihan:{" "}
            {summary.overallCleanliness}% · Stamina: {summary.stamina}% ·
            Achievement: {progression.unlockedAchievementsCount}/
            {progression.totalAchievementsCount}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab("MENU");
              setShowUtilityDrawer(true);
            }}
            className="ttst-btn rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Menu
          </button>
          <Link
            href="/"
            className="ttst-btn rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Beranda
          </Link>
        </div>
      </header>

      <section
        aria-label="Kontrol Waktu & Kejadian Acak"
        className="ttst-card flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => dispatchTimeScale(0)}
            className={`rounded-md border px-2.5 py-1 font-semibold ${
              timeSummary.timeScale === 0
                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                : "border-slate-700 bg-slate-800 text-slate-300"
            }`}
          >
            Jeda
          </button>
          <button
            type="button"
            onClick={() => dispatchTimeScale(1)}
            className={`rounded-md border px-2.5 py-1 font-semibold ${
              timeSummary.timeScale === 1
                ? "border-sky-400 bg-sky-500/20 text-sky-200"
                : "border-slate-700 bg-slate-800 text-slate-300"
            }`}
          >
            1x
          </button>
          <button
            type="button"
            onClick={() => dispatchTimeScale(4)}
            className={`rounded-md border px-2.5 py-1 font-semibold ${
              timeSummary.timeScale === 4
                ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                : "border-slate-700 bg-slate-800 text-slate-300"
            }`}
          >
            4x Cepat
          </button>
          <button
            type="button"
            onClick={dispatchNextShift}
            className="rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 font-semibold text-slate-100 hover:bg-slate-700"
          >
            Shift Berikutnya
          </button>
          <button
            type="button"
            onClick={dispatchRandomEvent}
            className="rounded-md border border-purple-400/50 bg-purple-500/15 px-2.5 py-1 font-semibold text-purple-200 hover:bg-purple-500/25"
          >
            Picu Kejadian Acak
          </button>
        </div>

        <p className="text-slate-300">
          Antrean: {visitorSummary.queueLength} · Terlayani:{" "}
          {visitorSummary.servedCount} · Komplain:{" "}
          {visitorSummary.complaintCount} · Tip:{" "}
          {formatRupiah(visitorSummary.totalTipsIdr)}
        </p>
      </section>

      <main className="relative h-[34dvh] min-h-[220px] w-full flex-1">
        <PhaserGameContainer onSceneReady={handleSceneReady} />
      </main>

      <section
        aria-label="Aksi Kebersihan Toilet"
        className="ttst-card space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-slate-300">
            Objek Terdekat:{" "}
            {nearbyObject ? (
              <span className="font-semibold text-amber-300">
                {nearbyObject.label} ({nearbyObject.stateLabel})
              </span>
            ) : (
              <span className="text-slate-500">
                Dekati bilik toilet, wastafel, tempat sampah, atau rak sabun & tisu
              </span>
            )}
          </p>
          {nearbyObject ? (
            <span className="text-[11px] text-slate-400">
              Lantai {nearbyObject.metrics.floorDirt}% · Kloset{" "}
              {nearbyObject.metrics.toiletGrime}% · Wastafel{" "}
              {nearbyObject.metrics.sinkGrime}% · Sampah{" "}
              {nearbyObject.metrics.trashFill}% · Sabun{" "}
              {nearbyObject.metrics.soapLevel}% · Tisu{" "}
              {nearbyObject.metrics.tissueLevel}%
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_CLEANING_ACTIONS.map((action) => {
            const isAvailable = Boolean(
              nearbyObject && nearbyObject.availableActions.includes(action)
            );
            return (
              <button
                key={action}
                type="button"
                disabled={!isAvailable}
                onClick={() => dispatchCleaningAction(action)}
                className="rounded-lg border border-sky-500/40 bg-slate-800 px-2.5 py-2 text-[11px] font-bold tracking-wide text-sky-200 transition enabled:hover:bg-sky-500/20 enabled:active:scale-95 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-600"
              >
                {CLEANING_ACTION_LABELS[action]}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-400">
          Log Aksi:{" "}
          {lastInteraction
            ? lastInteraction.message
            : visitorSummary.recentLogs[0]?.message ??
              "Menunggu aktivitas shift, pengunjung, atau kejadian."}
        </p>
      </section>

      <section
        aria-label="Inventory, Pemasok, Gaji & Perbaikan"
        className="ttst-card space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-100">
              Inventory & Pemasok
            </span>
            {economySummary.inventory.map((item) => (
              <span
                key={item.id}
                className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200"
              >
                {item.name}:{" "}
                <strong className="text-emerald-300">
                  {item.quantity} {item.unitLabel}
                </strong>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400">Sumber Dana:</span>
            <button
              type="button"
              onClick={() => setFundSource("CASH")}
              className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${
                fundSource === "CASH"
                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                  : "border-slate-700 bg-slate-800 text-slate-400"
              }`}
            >
              Kas
            </button>
            <button
              type="button"
              onClick={() => setFundSource("PERSONAL")}
              className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${
                fundSource === "PERSONAL"
                  ? "border-sky-400 bg-sky-500/20 text-sky-200"
                  : "border-slate-700 bg-slate-800 text-slate-400"
              }`}
            >
              Uang Pribadi
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SUPPLIER_ORDER_OPTIONS.map((sup) => (
            <button
              key={sup.id}
              type="button"
              onClick={() => dispatchBuySupplier(sup.id)}
              className="rounded-lg border border-amber-400/40 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/15"
            >
              {sup.label} · {formatRupiah(sup.priceIdr)}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-2">
          <button
            type="button"
            onClick={dispatchPayWage}
            className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
          >
            Bayar Gaji Shift ({formatRupiah(economySummary.shiftWageIdr)}) ·
            Dibayar {economySummary.wagesPaidCount}x
          </button>

          <button
            type="button"
            onClick={() => dispatchTransferPersonal(5000)}
            className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
          >
            Setor Rp5.000 ke Pribadi
          </button>

          {REPAIR_TARGET_OPTIONS.map((rep) => (
            <button
              key={rep.id}
              type="button"
              onClick={() => dispatchRepair(rep.id)}
              className="rounded-lg border border-purple-400/40 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-purple-200 hover:bg-purple-500/15"
            >
              {rep.label} ({formatRupiah(rep.costIdr)})
            </button>
          ))}
        </div>
      </section>

      <section
        aria-label="Progresi, Statistik, Tutorial & Menu"
        className="ttst-card space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["PROGRESI", "STATISTIK", "TUTORIAL", "MENU"] as UtilityTab[]).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    setShowUtilityDrawer(true);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-bold ${
                    showUtilityDrawer && activeTab === tab
                      ? "border-sky-400 bg-sky-500/20 text-sky-200"
                      : "border-slate-700 bg-slate-800 text-slate-300"
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowUtilityDrawer((prev) => !prev)}
            className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-700"
          >
            {showUtilityDrawer ? "Sembunyikan Panel" : "Buka Panel"}
          </button>
        </div>

        {showUtilityDrawer && activeTab === "PROGRESI" ? (
          <div className="space-y-2 border-t border-slate-800 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-slate-200">
                Level <strong>{progression.level}</strong> ({progression.xp}/
                {progression.nextLevelXp} XP) · Jabatan:{" "}
                <strong className="text-sky-300">
                  {progression.careerTitle}
                </strong>
                {progression.nextCareerTitle
                  ? ` · Berikutnya: ${progression.nextCareerTitle}`
                  : " · Puncak Karier Tercapai"}
              </p>
              <span className="text-[11px] text-emerald-300">
                Achievement: {progression.unlockedAchievementsCount}/
                {progression.totalAchievementsCount}
              </span>
            </div>

            <div className="grid gap-1.5 sm:grid-cols-2">
              {progression.achievements.map((ach) => (
                <div
                  key={ach.id}
                  className={`rounded-lg border p-2 ${
                    ach.unlocked
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-slate-800 bg-slate-950/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-100">
                      {ach.title}
                    </span>
                    <span
                      className={`text-[10px] font-bold ${
                        ach.unlocked ? "text-emerald-300" : "text-slate-400"
                      }`}
                    >
                      {ach.unlocked ? "TERBUKA" : ach.progressLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {ach.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {showUtilityDrawer && activeTab === "STATISTIK" ? (
          <div className="grid gap-2 border-t border-slate-800 pt-2 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2">
              <p className="text-[11px] text-slate-400">Operasional Kebersihan</p>
              <p className="mt-0.5 font-semibold text-slate-100">
                Tugas Selesai: {summary.completedTasksCount} · Kebersihan:{" "}
                {summary.overallCleanliness}%
              </p>
              <p className="text-[11px] text-slate-400">
                Stamina: {summary.stamina}% · Reputasi: {summary.reputation}
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2">
              <p className="text-[11px] text-slate-400">Pengunjung & Pendapatan</p>
              <p className="mt-0.5 font-semibold text-slate-100">
                Terlayani: {visitorSummary.servedCount} · Komplain:{" "}
                {visitorSummary.complaintCount}
              </p>
              <p className="text-[11px] text-slate-400">
                Pendapatan Kotor: {formatRupiah(visitorSummary.earnedIdr)} · Tip:{" "}
                {formatRupiah(visitorSummary.totalTipsIdr)}
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2">
              <p className="text-[11px] text-slate-400">Keuangan & Cloud</p>
              <p className="mt-0.5 font-semibold text-slate-100">
                Kas: {formatRupiah(economySummary.cashIdr)} · Pribadi:{" "}
                {formatRupiah(economySummary.personalMoneyIdr)}
              </p>
              <p className="text-[11px] text-slate-400">
                Belanja Stok: {formatRupiah(economySummary.supplierSpendIdr)} ·
                Sync: {cloudSync.status}
              </p>
            </div>
          </div>
        ) : null}

        {showUtilityDrawer && activeTab === "TUTORIAL" ? (
          <div className="space-y-1.5 border-t border-slate-800 pt-2">
            {TUTORIAL_STEPS.map((step) => (
              <div
                key={step.title}
                className="rounded-lg border border-slate-800 bg-slate-950/60 p-2"
              >
                <p className="font-semibold text-sky-300">{step.title}</p>
                <p className="text-[11px] text-slate-300">{step.detail}</p>
              </div>
            ))}
          </div>
        ) : null}

        {showUtilityDrawer && activeTab === "MENU" ? (
          <div className="space-y-2 border-t border-slate-800 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-slate-300">
                Akun:{" "}
                {authSummary.uid
                  ? `${authSummary.isAnonymous ? "Tamu" : authSummary.email ?? "Pengguna"} (${authSummary.uid.slice(0, 8)}...)`
                  : "Belum masuk"}{" "}
                · Sync: {cloudSync.status}
              </p>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleGuestSignIn}
                  className="rounded-md border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                >
                  Masuk Tamu
                </button>
                <button
                  type="button"
                  onClick={dispatchSyncNow}
                  className="rounded-md border border-sky-400/50 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                >
                  Simpan & Sinkron
                </button>
                <button
                  type="button"
                  onClick={dispatchLoadSave}
                  className="rounded-md border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
                >
                  Muat Simpanan
                </button>
                <button
                  type="button"
                  onClick={dispatchToggleAutoSync}
                  className="rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                >
                  Auto-Sync: {cloudSync.autoSyncEnabled ? "ON" : "OFF"}
                </button>
                {authSummary.uid ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="rounded-md border border-rose-400/50 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
                  >
                    Keluar
                  </button>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Email akun..."
                className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-500"
              />
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Password (min 6 karakter)..."
                className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={handleEmailSignIn}
                className="rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-100 hover:bg-slate-700"
              >
                Masuk Email
              </button>
              <button
                type="button"
                onClick={handleEmailRegister}
                className="rounded-md border border-purple-400/50 bg-purple-500/15 px-2.5 py-1 text-[11px] font-semibold text-purple-200 hover:bg-purple-500/25"
              >
                Daftar Email
              </button>
            </div>

            {authMessage || cloudSync.lastErrorMessage ? (
              <p className="text-[11px] text-amber-300">
                {cloudSync.lastErrorMessage ?? authMessage}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section
        aria-label="Kontrol Gerak & Interaksi"
        className="ttst-card flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-3"
      >
        <VirtualJoystick onMoveVector={dispatchMoveVector} />

        <button
          type="button"
          onClick={dispatchInteract}
          disabled={!nearbyObject}
          className="ttst-btn-interact h-14 min-w-28 rounded-xl border border-emerald-400/50 bg-emerald-500 px-4 text-xs font-bold tracking-wide text-slate-950 transition enabled:active:scale-95 disabled:cursor-not-allowed disabled:border-slate-700 disabled:bg-slate-800 disabled:text-slate-500"
        >
          {nearbyObject ? "INTERAKSI [E]" : "DEKATI OBJEK"}
        </button>
      </section>
    </div>
  );
}
