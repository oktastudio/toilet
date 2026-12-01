import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  Unsubscribe,
  User,
} from "firebase/auth";
import { getFirebaseAuthClient, isFirebaseConfigured } from "@/lib/firebase/client";
import { FirebaseAuthSummary } from "@/types/game.types";

export function toAuthSummary(
  user: User | null,
  loading = false
): FirebaseAuthSummary {
  return {
    configured: isFirebaseConfigured(),
    uid: user?.uid ?? null,
    email: user?.email ?? null,
    isAnonymous: user ? Boolean(user.isAnonymous) : false,
    loading,
  };
}

export function subscribeFirebaseAuth(
  callback: (summary: FirebaseAuthSummary) => void
): Unsubscribe | null {
  const auth = getFirebaseAuthClient();
  if (!auth) {
    callback(toAuthSummary(null, false));
    return null;
  }

  return onAuthStateChanged(auth, (user) => {
    callback(toAuthSummary(user, false));
  });
}

export async function signInGuestAnonymous(): Promise<FirebaseAuthSummary> {
  const auth = getFirebaseAuthClient();
  if (!auth) {
    return toAuthSummary(null, false);
  }

  if (auth.currentUser) {
    return toAuthSummary(auth.currentUser, false);
  }

  const credential = await signInAnonymously(auth);
  return toAuthSummary(credential.user, false);
}

export async function signInWithEmailAccount(
  email: string,
  password: string
): Promise<FirebaseAuthSummary> {
  const auth = getFirebaseAuthClient();
  if (!auth) {
    throw new Error("Konfigurasi Firebase belum diatur.");
  }

  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return toAuthSummary(credential.user, false);
}

export async function registerWithEmailAccount(
  email: string,
  password: string
): Promise<FirebaseAuthSummary> {
  const auth = getFirebaseAuthClient();
  if (!auth) {
    throw new Error("Konfigurasi Firebase belum diatur.");
  }

  const credential = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
  return toAuthSummary(credential.user, false);
}

export async function signOutFirebaseAccount(): Promise<FirebaseAuthSummary> {
  const auth = getFirebaseAuthClient();
  if (!auth) {
    return toAuthSummary(null, false);
  }

  await signOut(auth);
  return toAuthSummary(null, false);
}
