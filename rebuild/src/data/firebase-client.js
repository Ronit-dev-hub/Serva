// No production write path: writes require explicit demo project + emulator connections.
import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  setPersistence,
  inMemoryPersistence,
  connectAuthEmulator,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  runTransaction,
} from "firebase/firestore";
import { importSnapshot } from "../domain/import.js";
import { emptyState } from "../domain/finance.js";
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
};
export const firebaseConfigured = Boolean(config.apiKey && config.projectId);
export const emulatorEnabled =
  import.meta.env.VITE_FIREBASE_EMULATORS === "true" &&
  config.projectId?.startsWith("demo-");
let client;
async function connect() {
  if (!firebaseConfigured)
    throw Error(
      "Firebase is not configured. Local workspaces and JSON import are available. See README.",
    );
  if (client) return client;
  const app =
    getApps().find((a) => a.name === "serva-rebuild") ||
    initializeApp(config, "serva-rebuild");
  const auth = getAuth(app),
    db = getFirestore(app);
  if (emulatorEnabled) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  await setPersistence(auth, inMemoryPersistence);
  client = { auth, db };
  return client;
}
export async function login(email, password, signup = false) {
  const { auth } = await connect();
  if (signup && !emulatorEnabled)
    throw Error("Account creation is available only in the isolated emulator.");
  await (signup ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(
    auth,
    email,
    password,
  );
}
export async function logout() {
  if (client) await signOut(client.auth);
}
export async function readCloudSnapshot() {
  const { auth, db } = await connect();
  const user = auth.currentUser;
  if (!user) throw Error("Sign in first.");
  if (emulatorEnabled) {
    const result = await getDoc(
      doc(db, "users", user.uid, "rebuildWorkspaces", "main"),
    );
    return result.exists() ? importSnapshot(result.data().state) : emptyState();
  }
  const names = [
    "accounts",
    "transactions",
    "historicalAssets",
    "categories",
    "budgetCategories",
  ];
  const results = await Promise.all(
    names.map(async (name) => {
      const snap = await getDocs(
        query(collection(db, name), where("userId", "==", user.uid)),
      );
      return [name, snap.docs.map((d) => ({ ...d.data(), id: d.id }))];
    }),
  );
  const profile = await getDoc(doc(db, "users", user.uid));
  return importSnapshot({
    ...Object.fromEntries(results),
    profile: profile.exists() ? profile.data() : {},
  });
}
export async function saveEmulator(state, expectedRevision) {
  if (!emulatorEnabled) throw Error("Remote writes are disabled.");
  const { auth, db } = await connect();
  if (!auth.currentUser) throw Error("Sign in first.");
  const ref = doc(
    db,
    "users",
    auth.currentUser.uid,
    "rebuildWorkspaces",
    "main",
  );
  return runTransaction(db, async (tx) => {
    const prior = await tx.get(ref),
      revision = prior.exists() ? prior.data().state.revision || 0 : 0;
    if (revision !== expectedRevision)
      throw Error(
        "The emulator workspace changed elsewhere. Reconnect before saving.",
      );
    const next = JSON.parse(
      JSON.stringify({ ...state, revision: revision + 1 }),
    );
    tx.set(ref, { state: next });
    return next;
  });
}
