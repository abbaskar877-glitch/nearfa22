import { useCallback, useEffect, useState } from "react";

export interface UserTask {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface UserTasksStore {
  items: UserTask[];
  updatedAt: number;
}

export const USER_TASKS_STORAGE_KEY = "nearfa-user-tasks-v1";
export const USER_TASKS_EVENT = "nearfa-user-tasks-change";
const MAX_USER_TASKS = 80;

function makeTaskId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `t_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  }
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeTask(raw: unknown): UserTask | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<UserTask>;
  const text = typeof obj.text === "string" ? obj.text.trim().slice(0, 160) : "";
  if (!text) return null;
  const id = typeof obj.id === "string" && obj.id.trim() ? obj.id.trim().slice(0, 48) : makeTaskId();
  const createdAt = Number.isFinite(Number(obj.createdAt)) && Number(obj.createdAt) > 0
    ? Math.floor(Number(obj.createdAt))
    : Date.now();
  const updatedAt = Number.isFinite(Number(obj.updatedAt)) && Number(obj.updatedAt) > 0
    ? Math.floor(Number(obj.updatedAt))
    : createdAt;
  return {
    id,
    text,
    done: Boolean(obj.done),
    createdAt,
    updatedAt,
  };
}

function normalizeStore(raw: unknown): UserTasksStore {
  if (!raw || typeof raw !== "object") return { items: [], updatedAt: 0 };
  const rawObj = raw as { items?: unknown[]; updatedAt?: unknown };
  const rawItems = Array.isArray(raw) ? raw : Array.isArray(rawObj.items) ? rawObj.items : [];
  const items: UserTask[] = [];
  const seen = new Set<string>();
  for (const entry of rawItems) {
    const task = normalizeTask(entry);
    if (!task || seen.has(task.id)) continue;
    seen.add(task.id);
    items.push(task);
    if (items.length >= MAX_USER_TASKS) break;
  }
  const updatedAt = Number.isFinite(Number(rawObj.updatedAt)) && Number(rawObj.updatedAt) > 0
    ? Math.floor(Number(rawObj.updatedAt))
    : items.reduce((max, t) => Math.max(max, t.updatedAt), 0);
  return { items, updatedAt };
}

export function readUserTasksStore(): UserTasksStore {
  if (typeof window === "undefined") return { items: [], updatedAt: 0 };
  try {
    const raw = localStorage.getItem(USER_TASKS_STORAGE_KEY);
    if (!raw) return { items: [], updatedAt: 0 };
    return normalizeStore(JSON.parse(raw));
  } catch {
    return { items: [], updatedAt: 0 };
  }
}

function writeUserTasksStore(store: UserTasksStore, emit = true): UserTasksStore {
  const normalized = normalizeStore(store);
  try {
    localStorage.setItem(USER_TASKS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage quota errors
  }
  if (emit && typeof window !== "undefined") {
    window.dispatchEvent(new Event(USER_TASKS_EVENT));
  }
  return normalized;
}

export function addUserTask(text: string): UserTask | null {
  const clean = text.trim().slice(0, 160);
  if (!clean) return null;
  const now = Date.now();
  const task: UserTask = {
    id: makeTaskId(),
    text: clean,
    done: false,
    createdAt: now,
    updatedAt: now,
  };
  const curr = readUserTasksStore();
  writeUserTasksStore({
    items: [task, ...curr.items].slice(0, MAX_USER_TASKS),
    updatedAt: now,
  });
  return task;
}

export function toggleUserTask(id: string): void {
  const curr = readUserTasksStore();
  const now = Date.now();
  let changed = false;
  const items = curr.items.map((t) => {
    if (t.id !== id) return t;
    changed = true;
    return { ...t, done: !t.done, updatedAt: now };
  });
  if (changed) {
    writeUserTasksStore({ items, updatedAt: now });
  }
}

export function deleteUserTask(id: string): void {
  const curr = readUserTasksStore();
  const items = curr.items.filter((t) => t.id !== id);
  if (items.length !== curr.items.length) {
    writeUserTasksStore({ items, updatedAt: Date.now() });
  }
}

export function clearCompletedUserTasks(): void {
  const curr = readUserTasksStore();
  const items = curr.items.filter((t) => !t.done);
  if (items.length !== curr.items.length) {
    writeUserTasksStore({ items, updatedAt: Date.now() });
  }
}

export function mergeUserTasks(remote: unknown, emit = false): UserTasksStore {
  const local = readUserTasksStore();
  const rem = normalizeStore(remote);
  if (rem.items.length === 0) return local;
  if (local.items.length === 0 && rem.items.length > 0) {
    return writeUserTasksStore(rem, emit);
  }
  const byId = new Map<string, UserTask>();
  for (const t of local.items) byId.set(t.id, t);
  for (const rt of rem.items) {
    const lt = byId.get(rt.id);
    if (!lt || rt.updatedAt > lt.updatedAt) {
      byId.set(rt.id, rt);
    }
  }
  const mergedItems = Array.from(byId.values())
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_USER_TASKS);
  return writeUserTasksStore(
    {
      items: mergedItems,
      updatedAt: Math.max(local.updatedAt, rem.updatedAt),
    },
    emit,
  );
}

export function useUserTasks() {
  const [store, setStore] = useState<UserTasksStore>(() => readUserTasksStore());

  useEffect(() => {
    const sync = () => setStore(readUserTasksStore());
    sync();
    window.addEventListener(USER_TASKS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(USER_TASKS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const addTask = useCallback((text: string) => addUserTask(text), []);
  const toggleTask = useCallback((id: string) => toggleUserTask(id), []);
  const deleteTask = useCallback((id: string) => deleteUserTask(id), []);
  const clearCompleted = useCallback(() => clearCompletedUserTasks(), []);

  const completedCount = store.items.filter((t) => t.done).length;
  const totalCount = store.items.length;

  return {
    tasks: store.items,
    completedCount,
    totalCount,
    addTask,
    toggleTask,
    deleteTask,
    clearCompleted,
  };
}
