import { projectSchema, type Project } from "../core/design";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("Local storage is not available in this browser."));
    const req = indexedDB.open("qivaro", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("projects", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new Error("Local storage is blocked, for example by private browsing."));
  });
}

async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction("projects", mode);
    const req = work(tx.objectStore("projects"));
    tx.oncomplete = () => (db.close(), resolve(req.result));
    tx.onabort = tx.onerror = () => {
      db.close();
      reject(new Error(tx.error?.name === "QuotaExceededError" ? "Browser storage is full. Delete some projects." : "The project could not be stored."));
    };
  });
}

export const listProjects = async (): Promise<Project[]> =>
  (await run<unknown[]>("readonly", (s) => s.getAll())).flatMap((p) => {
    const r = projectSchema.safeParse(p);
    return r.success ? [r.data] : [];
  });
export const saveProject = (p: Project) => run("readwrite", (s) => s.put(projectSchema.parse(p)));
export const deleteProject = (id: string) => run("readwrite", (s) => s.delete(id));
export const clearProjects = () => run("readwrite", (s) => s.clear());
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
