import { route, json } from "@/lib/http";
import { db, now } from "@/lib/db";
import { currentSessionId } from "@/lib/auth";

export const GET = route({}, async (_req, { user }) => {
  const sid = await currentSessionId();
  const rows = db
    .prepare("SELECT id, user_agent, created_at, expires_at FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC")
    .all(user.id, now()) as { id: string; user_agent: string; created_at: number; expires_at: number }[];
  return json({
    sessions: rows.map((r) => ({ id: r.id.slice(0, 12), userAgent: r.user_agent, createdAt: r.created_at, current: r.id === sid })),
  });
});

/** Sign out every other device. */
export const DELETE = route({}, async (_req, { user }) => {
  const sid = await currentSessionId();
  const r = db.prepare("DELETE FROM sessions WHERE user_id = ? AND id != ?").run(user.id, sid);
  return json({ ok: true, removed: r.changes });
});
