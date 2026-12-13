import { route, json } from "@/lib/http";
import { db } from "@/lib/db";

export const GET = route({}, async (req, { user }) => {
  const q = (req.nextUrl.searchParams.get("q") || "").slice(0, 100);
  const rows = db
    .prepare(
      `SELECT id, title, persona, created_at, updated_at FROM conversations
       WHERE user_id = ? AND title LIKE ? ORDER BY updated_at DESC LIMIT 200`,
    )
    .all(user.id, `%${q.replace(/[%_]/g, "")}%`);
  return json({ conversations: rows });
});
