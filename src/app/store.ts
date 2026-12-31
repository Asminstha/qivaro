import { useSyncExternalStore } from "react";
import { DEFAULT_DESIGN, type Design, type Project } from "../core/design";
import { typeById, type Values } from "../core/payloads";

export function createStore<T extends object>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();
  const subscribe = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));
  return {
    get: () => state,
    set(patch: Partial<T>) {
      state = { ...state, ...patch };
      listeners.forEach((fn) => fn());
    },
    use: () => useSyncExternalStore(subscribe, () => state, () => initial),
  };
}

export const generator = createStore({
  type: "url",
  values: {} as Values,
  design: DEFAULT_DESIGN as Design,
  name: "",
  projectId: null as string | null,
  dirty: false,
});

// Content typed for one type is kept while the visitor looks at another.
const drafts = new Map<string, Values>();
export const setType = (type: string) => {
  const current = generator.get();
  const next = typeById(type).id;
  if (current.type === next) return;
  drafts.set(current.type, current.values);
  const values = drafts.get(next) ?? {};
  generator.set({ type: next, values, projectId: null, name: "", dirty: Object.keys(values).length > 0 });
};
export const setValue = (name: string, value: string) =>
  generator.set({ values: { ...generator.get().values, [name]: value }, dirty: true });
export const setDesign = (patch: Partial<Design>) =>
  generator.set({ design: { ...generator.get().design, ...patch }, dirty: true });
export const resetGenerator = () => (drafts.clear(), generator.set({ values: {}, design: DEFAULT_DESIGN, name: "", projectId: null, dirty: false }));
export const loadProject = (p: Project) =>
  generator.set({ type: p.type, values: p.values, design: p.design, name: p.name, projectId: p.id, dirty: false });

export const toast = createStore({ message: "", id: 0 });
export const notify = (message: string) => toast.set({ message, id: toast.get().id + 1 });
