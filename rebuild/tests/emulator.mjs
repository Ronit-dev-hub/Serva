import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  getDoc,
  runTransaction,
  terminate,
} from "firebase/firestore";
import {
  emptyState,
  saveAccount,
  saveTransaction,
} from "../src/domain/finance.js";
const config = { projectId: "demo-serva-rebuild", apiKey: "demo-api-key" };
const a = initializeApp(config, "integration-a"),
  b = initializeApp(config, "integration-b");
const aa = getAuth(a),
  ba = getAuth(b),
  ad = getFirestore(a),
  bd = getFirestore(b);
for (const auth of [aa, ba])
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
for (const db of [ad, bd]) connectFirestoreEmulator(db, "127.0.0.1", 8080);
try {
  const email = `synthetic-${Date.now()}@example.test`,
    password = "Synthetic-emulator-only-8672";
  await createUserWithEmailAndPassword(aa, email, password);
  const owner = aa.currentUser.uid;
  const ref = doc(ad, "users", owner, "rebuildWorkspaces", "main");
  let s = saveAccount(emptyState(), {
    name: "Synthetic bank",
    type: "Bank account",
    balance: 1000,
  });
  s = saveTransaction(s, {
    type: "Income",
    causeClass: "Physical Compensation",
    sourceAccount: s.accounts[0].id,
    amount: 2000,
    date: "2026-10-20",
  });
  await runTransaction(ad, async (tx) => {
    assert.equal((await tx.get(ref)).exists(), false);
    tx.set(ref, { state: { ...s, revision: 1 } });
  });
  await signOut(aa);
  await signInWithEmailAndPassword(aa, email, password);
  assert.equal((await getDoc(ref)).data().state.accounts[0].balance, 3000);
  await createUserWithEmailAndPassword(
    ba,
    `synthetic-other-${Date.now()}@example.test`,
    password,
  );
  await assert.rejects(
    () => getDoc(doc(bd, "users", owner, "rebuildWorkspaces", "main")),
    (e) => e.code === "permission-denied",
  );
  await assert.rejects(
    () =>
      setDoc(doc(bd, "users", owner, "rebuildWorkspaces", "main"), {
        state: emptyState(),
      }),
    (e) => e.code === "permission-denied",
  );
  await assert.rejects(
    () => setDoc(doc(ad, "accounts", "must-not-write"), { balance: 1 }),
    (e) => e.code === "permission-denied",
  );
  console.log(
    "PASS: emulator signup, login, atomic ledger persistence, reload, cross-user read/write denial, and original-collection write denial.",
  );
} finally {
  await Promise.all([signOut(aa), signOut(ba)]);
  await Promise.all([terminate(ad), terminate(bd)]);
  await Promise.all([deleteApp(a), deleteApp(b)]);
}
