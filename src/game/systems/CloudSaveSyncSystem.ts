import {
  loadProgressFromFirestore,
  saveProgressToFirestore,
} from "@/lib/firebase/save.service";
import {
  CloudSavePayload,
  CloudSyncStatus,
  CloudSyncSummary,
} from "@/types/game.types";

const AUTO_SYNC_INTERVAL_MS = 25000;

export class CloudSaveSyncSystem {
  private currentUid: string | null = null;
  private isConfigured = false;
  private autoSyncEnabled = true;
  private status: CloudSyncStatus = "IDLE";
  private lastSyncedAtIso: string | null = null;
  private lastErrorMessage: string | null = null;
  private latestPayloadBuilder: (() => Omit<CloudSavePayload, "uid" | "updatedAtIso">) | null =
    null;

  private elapsedSinceSyncMs = 0;
  private isSyncInFlight = false;

  constructor() {
    this.emitSummary();
  }

  public setAuthContext(uid: string | null, configured: boolean): void {
    this.currentUid = uid;
    this.isConfigured = configured;

    if (!configured) {
      this.status = "OFFLINE_CONFIG";
      this.lastErrorMessage = null;
      this.emitSummary();
      return;
    }

    if (!uid) {
      this.status = "IDLE";
      this.emitSummary();
      return;
    }

    if (this.status === "OFFLINE_CONFIG") {
      this.status = "IDLE";
    }
    this.emitSummary();
  }

  public registerPayloadBuilder(
    builder: () => Omit<CloudSavePayload, "uid" | "updatedAtIso">
  ): void {
    this.latestPayloadBuilder = builder;
  }

  public setAutoSyncEnabled(enabled: boolean): void {
    this.autoSyncEnabled = enabled;
    this.emitSummary();
  }

  public update(deltaMs: number): void {
    if (!this.autoSyncEnabled || !this.currentUid || !this.latestPayloadBuilder) {
      return;
    }

    this.elapsedSinceSyncMs += deltaMs;
    if (this.elapsedSinceSyncMs >= AUTO_SYNC_INTERVAL_MS && !this.isSyncInFlight) {
      this.elapsedSinceSyncMs = 0;
      void this.syncNow();
    }
  }

  public async syncNow(): Promise<boolean> {
    if (!this.latestPayloadBuilder) {
      return false;
    }

    const effectiveUid = this.currentUid ?? "guest_local";

    if (!this.isConfigured) {
      const localPayload: CloudSavePayload = {
        ...this.latestPayloadBuilder(),
        uid: effectiveUid,
        updatedAtIso: new Date().toISOString(),
      };
      await saveProgressToFirestore(localPayload);
      this.status = "OFFLINE_CONFIG";
      this.lastSyncedAtIso = localPayload.updatedAtIso;
      this.lastErrorMessage = null;
      this.emitSummary();
      return true;
    }

    if (!this.currentUid) {
      this.status = "IDLE";
      this.lastErrorMessage = "Masuk akun atau mode tamu untuk sinkronisasi cloud.";
      this.emitSummary();
      return false;
    }

    if (this.isSyncInFlight) {
      return false;
    }

    this.isSyncInFlight = true;
    this.status = "SYNCING";
    this.lastErrorMessage = null;
    this.emitSummary();

    try {
      const payload: CloudSavePayload = {
        ...this.latestPayloadBuilder(),
        uid: this.currentUid,
        updatedAtIso: new Date().toISOString(),
      };

      await saveProgressToFirestore(payload);
      this.status = "SYNCED";
      this.lastSyncedAtIso = payload.updatedAtIso;
      this.lastErrorMessage = null;
      this.emitSummary();
      return true;
    } catch (err) {
      this.status = "ERROR";
      this.lastErrorMessage =
        err instanceof Error
          ? err.message
          : "Gagal sinkronisasi progres ke Firestore.";
      this.emitSummary();
      return false;
    } finally {
      this.isSyncInFlight = false;
    }
  }

  public async loadLatestSave(): Promise<CloudSavePayload | null> {
    const effectiveUid = this.currentUid ?? "guest_local";

    if (!this.isConfigured || !this.currentUid) {
      return loadProgressFromFirestore(effectiveUid);
    }

    this.status = "SYNCING";
    this.lastErrorMessage = null;
    this.emitSummary();

    try {
      const loaded = await loadProgressFromFirestore(this.currentUid);
      this.status = "SYNCED";
      if (loaded?.updatedAtIso) {
        this.lastSyncedAtIso = loaded.updatedAtIso;
      }
      this.emitSummary();

      if (loaded && typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent<CloudSavePayload>("ttst:cloud-save-loaded", {
            detail: loaded,
          })
        );
      }

      return loaded;
    } catch (err) {
      this.status = "ERROR";
      this.lastErrorMessage =
        err instanceof Error
          ? err.message
          : "Gagal memuat simpanan dari Firestore.";
      this.emitSummary();
      return null;
    }
  }

  public emitSummary(): void {
    if (typeof window === "undefined") {
      return;
    }

    const summary: CloudSyncSummary = {
      status: this.status,
      lastSyncedAtIso: this.lastSyncedAtIso,
      lastErrorMessage: this.lastErrorMessage,
      autoSyncEnabled: this.autoSyncEnabled,
    };

    window.dispatchEvent(
      new CustomEvent<CloudSyncSummary>("ttst:cloud-sync-summary", {
        detail: summary,
      })
    );
  }
}
