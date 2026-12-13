import "server-only";
import { EventEmitter } from "node:events";

/**
 * In-process pub/sub that powers the real-time SSE stream (/api/events).
 * Events are addressed to a user id. Presence is derived from open streams.
 */
export type OmenEvent =
  | { type: "notification"; payload: unknown }
  | { type: "download"; payload: unknown }
  | { type: "presence"; payload: { userId: string; online: boolean; status: string } }
  | { type: "server"; payload: unknown }
  | { type: "community"; payload: { postId: string } }
  | { type: "friends"; payload: unknown };

type G = { __omenBus?: EventEmitter; __omenConns?: Map<string, number> };
const g = globalThis as unknown as G;
export const bus = (g.__omenBus ??= (() => {
  const e = new EventEmitter();
  e.setMaxListeners(0);
  return e;
})());
const connections = (g.__omenConns ??= new Map());

export function emitTo(userId: string, event: OmenEvent) {
  bus.emit(`user:${userId}`, event);
}

export function isConnected(userId: string) {
  return (connections.get(userId) ?? 0) > 0;
}

export function trackConnection(userId: string, delta: 1 | -1) {
  const n = Math.max(0, (connections.get(userId) ?? 0) + delta);
  if (n === 0) connections.delete(userId);
  else connections.set(userId, n);
  return n;
}
