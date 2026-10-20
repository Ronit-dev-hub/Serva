// Keep the local-first application independent of Firebase SDK loading.
export const firebaseConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID,
);
export const emulatorEnabled =
  import.meta.env.VITE_FIREBASE_EMULATORS === "true" &&
  import.meta.env.VITE_FIREBASE_PROJECT_ID?.startsWith("demo-");
const client = () => import("./firebase-client.js");
export const login = async (...args) => (await client()).login(...args);
export const logout = async () => {
  if (firebaseConfigured) await (await client()).logout();
};
export const readCloudSnapshot = async () =>
  (await client()).readCloudSnapshot();
export const saveEmulator = async (...args) =>
  (await client()).saveEmulator(...args);
