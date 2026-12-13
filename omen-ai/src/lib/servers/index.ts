import "server-only";
import { minecraftJava } from "./minecraft-java";
import { minecraftBedrock, sourceA2S, tcpReachability } from "./udp-adapters";
import type { ServerAdapter, ServerStatus } from "./types";
import { resolveSafe } from "../net-guard";
import { db, now } from "../db";
import { notify } from "../notifications";
import { emitTo } from "../events";

export const ADAPTERS: Record<string, ServerAdapter> = {
  [minecraftJava.id]: minecraftJava,
  [minecraftBedrock.id]: minecraftBedrock,
  [sourceA2S.id]: sourceA2S,
  [tcpReachability.id]: tcpReachability,
};

export const ADAPTER_OPTIONS = [
  { id: "auto", name: "Auto-detect" },
  ...Object.values(ADAPTERS).map((a) => ({ id: a.id, name: a.name })),
];

/** Parses "host", "host:port", "[v6]:port". */
export function parseAddress(address: string): { host: string; port: number | null } {
  const a = address.trim();
  const v6 = a.match(/^\[([^\]]+)\](?::(\d+))?$/);
  if (v6) return { host: v6[1], port: v6[2] ? Number(v6[2]) : null };
  const m = a.match(/^([^:\s/]+)(?::(\d{1,5}))?$/);
  if (!m) throw new Error("Invalid server address");
  const port = m[2] ? Number(m[2]) : null;
  if (port !== null && (port < 1 || port > 65535)) throw new Error("Port out of range");
  return { host: m[1].toLowerCase(), port };
}

/** Order in which auto-detection tries protocols, based on the port hint. */
function autoCandidates(port: number | null): ServerAdapter[] {
  if (port === 19132 || port === 19133) return [minecraftBedrock, minecraftJava];
  if (port !== null && port >= 27000 && port <= 27200) return [sourceA2S, minecraftJava];
  if (port === null || port === 25565) return [minecraftJava, minecraftBedrock];
  return [minecraftJava, sourceA2S, minecraftBedrock];
}

export type QueryResult = { status: ServerStatus; adapter: string } | { error: string; adapter: string | null };

export async function queryAddress(address: string, adapterId = "auto", timeoutMs = 4000): Promise<QueryResult> {
  let parsed;
  try {
    parsed = parseAddress(address);
  } catch (e) {
    return { error: (e as Error).message, adapter: null };
  }
  const list = adapterId === "auto" ? autoCandidates(parsed.port) : [ADAPTERS[adapterId]].filter(Boolean);
  if (!list.length) return { error: "Unknown server type", adapter: null };
  let firstErr: string | null = null;
  for (const adapter of list) {
    try {
      const target = adapter.resolve
        ? await adapter.resolve(parsed.host, parsed.port)
        : { host: parsed.host, port: parsed.port ?? adapter.defaultPort };
      const ip = await resolveSafe(target.host);
      const status = await adapter.query({ host: target.host, ip, port: target.port, timeoutMs });
      return { status, adapter: adapter.id };
    } catch (e) {
      const msg = (e as Error).message || String(e);
      const friendly = /ENOTFOUND|EAI_AGAIN/.test(msg)
        ? "Address could not be resolved"
        : /ECONNREFUSED/.test(msg)
          ? "Connection refused — server is offline or the port is wrong"
          : /Timed out/.test(msg)
            ? "No response (timed out)"
            : /EHOSTUNREACH|ENETUNREACH/.test(msg)
              ? "Host unreachable"
              : msg;
      firstErr ??= friendly;
      if (/private network|could not be resolved/.test(friendly)) return { error: friendly, adapter: null };
    }
  }
  return { error: firstErr || "Server did not respond", adapter: adapterId === "auto" ? null : adapterId };
}

type ServerRow = {
  id: string;
  user_id: string;
  name: string;
  address: string;
  adapter: string;
  detected_adapter: string | null;
  online: number | null;
  favorite: number;
};

export async function refreshServer(row: ServerRow) {
  const adapter = row.adapter === "auto" && row.detected_adapter ? row.detected_adapter : row.adapter;
  let result = await queryAddress(row.address, adapter);
  if ("error" in result && adapter !== row.adapter) result = await queryAddress(row.address, row.adapter);
  const t = now();
  if ("status" in result) {
    const s = result.status;
    db.prepare(
      `UPDATE servers SET online = 1, motd = ?, players = ?, max_players = ?, version = ?, ping = ?,
       icon = COALESCE(?, icon), detected_adapter = ?, error = NULL, last_checked = ? WHERE id = ?`,
    ).run(s.motd.slice(0, 300), s.players, s.maxPlayers, s.version?.slice(0, 80) ?? null, s.ping, s.icon, result.adapter, t, row.id);
  } else {
    db.prepare("UPDATE servers SET online = 0, ping = NULL, players = NULL, error = ?, last_checked = ? WHERE id = ?").run(
      result.error.slice(0, 200),
      t,
      row.id,
    );
  }
  const nowOnline = "status" in result ? 1 : 0;
  if (row.online !== null && row.online !== nowOnline && row.favorite) {
    notify(row.user_id, {
      type: "server",
      title: `${row.name} is now ${nowOnline ? "online" : "offline"}`,
      body: row.address,
      link: "/app/servers",
    });
  }
  const updated = db.prepare("SELECT * FROM servers WHERE id = ?").get(row.id);
  emitTo(row.user_id, { type: "server", payload: updated });
  return { updated, result };
}

// ── Background poller: keeps favourite servers fresh and fires status notifications ──
const g = globalThis as unknown as { __omenServerPoller?: NodeJS.Timeout };
export function ensureServerPoller() {
  if (g.__omenServerPoller) return;
  g.__omenServerPoller = setInterval(async () => {
    const rows = db
      .prepare("SELECT * FROM servers WHERE favorite = 1 AND (last_checked IS NULL OR last_checked < ?) LIMIT 50")
      .all(now() - 4 * 60_000) as ServerRow[];
    for (const r of rows) await refreshServer(r).catch(() => {});
  }, 5 * 60_000);
  g.__omenServerPoller.unref?.();
}
