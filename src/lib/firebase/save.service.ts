import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { CloudSavePayload } from "@/types/game.types";

const LOCAL_SAVE_KEY_PREFIX = "ttst_cloud_save_v1_";

export function saveProgressLocally(payload: CloudSavePayload): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(
      `${LOCAL_SAVE_KEY_PREFIX}${payload.uid}`,
      JSON.stringify(payload)
    );
  } catch {
    // Abaikan jika storage penuh atau diblokir browser
  }
}

export function loadProgressLocally(uid: string): CloudSavePayload | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(`${LOCAL_SAVE_KEY_PREFIX}${uid}`);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as CloudSavePayload;
  } catch {
    return null;
  }
}

export async function saveProgressToFirestore(
  payload: CloudSavePayload
): Promise<void> {
  saveProgressLocally(payload);

  const db = getFirestoreClient();
  if (!db) {
    return;
  }

  const saveRef = doc(db, "users", payload.uid, "saves", "active_shift");
  await setDoc(
    saveRef,
    {
      ...payload,
      serverUpdatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function loadProgressFromFirestore(
  uid: string
): Promise<CloudSavePayload | null> {
  const db = getFirestoreClient();
  if (!db) {
    return loadProgressLocally(uid);
  }

  const saveRef = doc(db, "users", uid, "saves", "active_shift");
  const snap = await getDoc(saveRef);

  if (!snap.exists()) {
    return loadProgressLocally(uid);
  }

  const data = snap.data() as Partial<CloudSavePayload>;
  if (!data.player || !data.world || !data.vitals || !data.economy) {
    return loadProgressLocally(uid);
  }

  const normalized: CloudSavePayload = {
    uid,
    updatedAtIso:
      typeof data.updatedAtIso === "string"
        ? data.updatedAtIso
        : new Date().toISOString(),
    stage:
      typeof data.stage === "string" ? data.stage : "TAHAP_08_FIREBASE",
    player: data.player,
    world: data.world,
    vitals: data.vitals,
    visitors: data.visitors ?? {
      servedCount: 0,
      complaintCount: 0,
      earnedIdr: 0,
      totalTipsIdr: 0,
    },
    economy: data.economy,
  };

  saveProgressLocally(normalized);
  return normalized;
}
