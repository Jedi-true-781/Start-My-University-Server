"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "@/lib/client/api";
import type { Notification, Prefs, User } from "@/lib/client/types";
import { t as translate, type StringKey } from "@/lib/client/i18n";

type Listener = (data: unknown) => void;

type Ctx = {
  user: User;
  setUser: (u: User) => void;
  prefs: Prefs;
  updatePrefs: (patch: Partial<Prefs> | ((p: Prefs) => Prefs)) => Promise<void>;
  notifications: Notification[];
  unread: number;
  refreshNotifications: () => Promise<void>;
  markRead: (ids?: string[]) => Promise<void>;
  clearNotifications: () => Promise<void>;
  on: (event: string, fn: Listener) => () => void;
  connected: boolean;
  t: (key: StringKey) => string;
};

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
};

export function applyPrefsToDocument(p: Prefs) {
  const el = document.documentElement;
  el.dataset.theme = p.theme;
  el.dataset.accent = p.accent;
  el.dataset.motion = p.reduceMotion ? "reduce" : "full";
  el.dataset.contrast = p.highContrast ? "high" : "normal";
  el.lang = p.language;
  el.style.setProperty("--font-scale", String(p.fontScale));
}

export function AppProvider({ initialUser, initialPrefs, children }: { initialUser: User; initialPrefs: Prefs; children: ReactNode }) {
  const [user, setUser] = useState(initialUser);
  const [prefs, setPrefs] = useState(initialPrefs);
  const prefsRef = useRef(prefs);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [connected, setConnected] = useState(false);
  const listeners = useRef(new Map<string, Set<Listener>>());

  useEffect(() => {
    prefsRef.current = prefs;
    applyPrefsToDocument(prefs);
  }, [prefs]);

  const updatePrefs = useCallback(async (patch: Partial<Prefs> | ((p: Prefs) => Prefs)) => {
    const next = typeof patch === "function" ? patch(prefsRef.current) : { ...prefsRef.current, ...patch };
    const prev = prefsRef.current;
    setPrefs(next);
    try {
      await api("/api/preferences", { method: "PUT", body: next });
    } catch (e) {
      setPrefs(prev);
      throw e;
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    const r = await api<{ notifications: Notification[]; unread: number }>("/api/notifications");
    setNotifications(r.notifications);
    setUnread(r.unread);
  }, []);

  const markRead = useCallback(async (ids?: string[]) => {
    await api("/api/notifications", { body: ids ? { ids } : { all: true } });
    setNotifications((n) => n.map((x) => (!ids || ids.includes(x.id) ? { ...x, read: 1 } : x)));
    setUnread((u) => (ids ? Math.max(0, u - ids.length) : 0));
  }, []);

  const clearNotifications = useCallback(async () => {
    await api("/api/notifications", { method: "DELETE" });
    setNotifications([]);
    setUnread(0);
  }, []);

  const on = useCallback((event: string, fn: Listener) => {
    const set = listeners.current.get(event) || new Set();
    set.add(fn);
    listeners.current.set(event, set);
    return () => set.delete(fn);
  }, []);

  // Real-time stream (SSE) with automatic reconnect handled by EventSource.
  useEffect(() => {
    refreshNotifications().catch(() => {});
    const es = new EventSource("/api/events");
    const dispatch = (type: string) => (e: MessageEvent) => {
      let data: unknown = null;
      try {
        data = JSON.parse(e.data);
      } catch {}
      if (type === "notification") {
        setNotifications((n) => [data as Notification, ...n].slice(0, 100));
        setUnread((u) => u + 1);
      }
      listeners.current.get(type)?.forEach((fn) => fn(data));
    };
    es.addEventListener("ready", () => setConnected(true));
    es.onerror = () => setConnected(false);
    for (const type of ["notification", "download", "presence", "server", "community", "friends"]) es.addEventListener(type, dispatch(type));
    return () => es.close();
  }, [refreshNotifications]);

  const t = useCallback((key: StringKey) => translate(prefs.language, key), [prefs.language]);

  return (
    <AppCtx.Provider value={{ user, setUser, prefs, updatePrefs, notifications, unread, refreshNotifications, markRead, clearNotifications, on, connected, t }}>
      {children}
    </AppCtx.Provider>
  );
}
