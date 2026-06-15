import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";
import type { AppData, CloudAuthResult } from "../types";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

export function isFirebaseConfigured() {
  return Object.values(firebaseConfig).every((value) => typeof value === "string" && value.trim().length > 0);
}

function ensureFirebase() {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured. Add your web app values to .env before using cloud sync.");
  }
  if (!app) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
  }
  return { app, auth: auth as Auth, db: db as Firestore, storage: storage as FirebaseStorage };
}

function authResult(user: { uid: string; displayName: string | null; email: string | null; photoURL: string | null }): CloudAuthResult {
  return {
    uid: user.uid,
    name: user.displayName || user.email?.split("@")[0] || "Cloud Household",
    email: user.email ?? undefined,
    avatarUrl: user.photoURL ?? undefined,
  };
}

function googleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

function shouldFallbackToRedirect(error: unknown) {
  const code = typeof error === "object" && error && "code" in error ? String((error as { code?: unknown }).code) : "";
  return ["auth/popup-blocked", "auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/operation-not-supported-in-this-environment"].includes(code);
}

function waitForAuthUser(firebaseAuth: Auth, timeoutMs = 1800) {
  return new Promise<User | null>((resolve) => {
    let settled = false;
    let unsubscribe = () => {};
    let timer = 0;
    const finish = (user: User | null) => {
      if (settled) return;
      settled = true;
      unsubscribe();
      window.clearTimeout(timer);
      resolve(user);
    };
    unsubscribe = onAuthStateChanged(firebaseAuth, finish, () => finish(null));
    timer = window.setTimeout(() => finish(firebaseAuth.currentUser), timeoutMs);
  });
}

function withoutUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((entry) => (entry === undefined ? null : withoutUndefined(entry))) as T;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, entry]) => entry !== undefined)
        .map(([key, entry]) => [key, withoutUndefined(entry)]),
    ) as T;
  }
  return value;
}

export async function signInEmail(email: string, password: string) {
  const { auth: firebaseAuth } = ensureFirebase();
  const result = await signInWithEmailAndPassword(firebaseAuth, email, password);
  return authResult(result.user);
}

export async function signUpEmail(name: string, email: string, password: string) {
  const { auth: firebaseAuth } = ensureFirebase();
  const result = await createUserWithEmailAndPassword(firebaseAuth, email, password);
  await updateProfile(result.user, { displayName: name });
  return authResult({ ...result.user, displayName: name });
}

export async function resetPassword(email: string) {
  const { auth: firebaseAuth } = ensureFirebase();
  await sendPasswordResetEmail(firebaseAuth, email);
}

export async function signInGoogle() {
  const { auth: firebaseAuth } = ensureFirebase();
  await setPersistence(firebaseAuth, browserLocalPersistence);
  const provider = googleProvider();
  try {
    const result = await signInWithPopup(firebaseAuth, provider);
    return authResult(result.user);
  } catch (error) {
    if (!shouldFallbackToRedirect(error)) throw error;
    await signInWithRedirect(firebaseAuth, provider);
    return null;
  }
}

export async function consumeGoogleRedirect() {
  const { auth: firebaseAuth } = ensureFirebase();
  const result = await getRedirectResult(firebaseAuth);
  if (result) return authResult(result.user);
  const user = firebaseAuth.currentUser ?? (await waitForAuthUser(firebaseAuth));
  return user ? authResult(user) : null;
}

export async function cloudSignOut() {
  const { auth: firebaseAuth } = ensureFirebase();
  await signOut(firebaseAuth);
}

const collectionNames = [
  "categories",
  "paymentMethods",
  "groceryLists",
  "groceryItems",
  "masterGroceryItems",
  "masterGroceryLists",
  "expenses",
  "budgets",
  "recurringBills",
  "notifications",
  "syncQueue",
] as const;

type CollectionName = (typeof collectionNames)[number];

async function replaceCollection<T extends { id: string }>(firestore: Firestore, userId: string, name: CollectionName, items: T[]) {
  const ref = collection(firestore, "users", userId, name);
  const existing = await getDocs(ref);
  await Promise.all(existing.docs.map((snapshot) => deleteDoc(snapshot.ref)));
  await Promise.all(items.map((item) => setDoc(doc(firestore, "users", userId, name, item.id), withoutUndefined(item))));
}

export async function pushAppDataToCloud(userId: string, data: AppData) {
  const { db: firestore } = ensureFirebase();
  const profile = { ...data.profile, id: userId, accessMode: "cloud", lastSyncAt: new Date().toISOString() };
  await setDoc(doc(firestore, "users", userId), withoutUndefined({
    schemaVersion: data.schemaVersion,
    profile,
    settings: data.settings,
    updatedAt: new Date().toISOString(),
  }));
  await replaceCollection(firestore, userId, "categories", data.categories);
  await replaceCollection(firestore, userId, "paymentMethods", data.paymentMethods);
  await replaceCollection(firestore, userId, "groceryLists", data.groceryLists);
  await replaceCollection(firestore, userId, "groceryItems", data.groceryItems);
  await replaceCollection(firestore, userId, "masterGroceryItems", data.masterGroceryItems);
  await replaceCollection(firestore, userId, "masterGroceryLists", data.masterGroceryLists);
  await replaceCollection(firestore, userId, "expenses", data.expenses);
  await replaceCollection(firestore, userId, "budgets", data.budgets);
  await replaceCollection(firestore, userId, "recurringBills", data.recurringBills);
  await replaceCollection(firestore, userId, "notifications", data.notifications);
  await replaceCollection(firestore, userId, "syncQueue", []);
}

async function readCollection<T>(firestore: Firestore, userId: string, name: CollectionName) {
  const snapshots = await getDocs(collection(firestore, "users", userId, name));
  return snapshots.docs.map((snapshot) => snapshot.data() as T);
}

export async function pullAppDataFromCloud(userId: string, fallback: AppData): Promise<AppData | null> {
  const { db: firestore } = ensureFirebase();
  const userSnapshot = await getDoc(doc(firestore, "users", userId));
  if (!userSnapshot.exists()) return null;
  const root = userSnapshot.data() as Pick<AppData, "schemaVersion" | "profile" | "settings">;
  return {
    schemaVersion: 1,
    profile: { ...fallback.profile, ...root.profile, id: userId, accessMode: "cloud" },
    settings: { ...fallback.settings, ...root.settings },
    categories: await readCollection(firestore, userId, "categories"),
    paymentMethods: await readCollection(firestore, userId, "paymentMethods"),
    groceryLists: await readCollection(firestore, userId, "groceryLists"),
    groceryItems: await readCollection(firestore, userId, "groceryItems"),
    masterGroceryItems: await readCollection(firestore, userId, "masterGroceryItems"),
    masterGroceryLists: await readCollection(firestore, userId, "masterGroceryLists"),
    expenses: await readCollection(firestore, userId, "expenses"),
    budgets: await readCollection(firestore, userId, "budgets"),
    recurringBills: await readCollection(firestore, userId, "recurringBills"),
    notifications: await readCollection(firestore, userId, "notifications"),
    syncQueue: [],
  };
}
