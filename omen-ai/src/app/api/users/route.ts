import { route, json } from "@/lib/http";
import { db } from "@/lib/db";
import { toPublicUser, USER_COLS } from "@/lib/social";

export const GET = route({ limit: [60, 60_000] }, async (req, { user }) => {
  const q = (req.nextUrl.searchParams.get("q") || "").replace(/[%_]/g, "").trim().slice(0, 40);
  if (q.length < 2) return json({ users: [] });
  const rows = db
    .prepare(`SELECT ${USER_COLS} FROM users u WHERE (u.username LIKE ? OR u.display_name LIKE ?) AND u.id != ? AND u.banned = 0 LIMIT 20`)
    .all(`%${q}%`, `%${q}%`, user.id) as Parameters<typeof toPublicUser>[0][];
  return json({ users: rows.map(toPublicUser) });
});
