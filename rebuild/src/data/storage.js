import { emptyState } from "../domain/finance.js";
import { importSnapshot } from "../domain/import.js";
const key = (mode) => `serva.rebuild.v1.${mode}`;
export function loadWorkspace(mode) {
  const raw = localStorage.getItem(key(mode));
  return raw ? importSnapshot(JSON.parse(raw)) : emptyState();
}
export function persistWorkspace(mode, s, expectedRevision) {
  const raw = localStorage.getItem(key(mode));
  const revision = raw ? JSON.parse(raw).revision || 0 : 0;
  if (revision !== expectedRevision)
    throw Error("This workspace changed in another tab. Reload before saving.");
  const next = { ...s, version: 1, revision: revision + 1 };
  localStorage.setItem(key(mode), JSON.stringify(next));
  return next;
}

// Called only after explicit import confirmation. Keep a durable, downloadable pre-import copy.
export function preserveBeforeImport(mode) {
  const raw = localStorage.getItem(key(mode));
  if (raw) localStorage.setItem(`${key(mode)}.before-import`, raw);
}
export function beforeImportCopy(mode) {
  return localStorage.getItem(`${key(mode)}.before-import`);
}
export function recoverWorkspace(mode, state) {
  preserveBeforeImport(mode);
  const next = { ...state, version: 1, revision: 1 };
  localStorage.setItem(key(mode), JSON.stringify(next));
  return next;
}
