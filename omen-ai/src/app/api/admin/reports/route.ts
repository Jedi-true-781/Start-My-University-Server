import { route, json } from "@/lib/http";
import { db } from "@/lib/db";

type R = { id: string; target_type: string; target_id: string; reason: string; status: string; created_at: number; reporter: string };

export const GET = route({ admin: true }, async (req) => {
  const status = req.nextUrl.searchParams.get("status") === "closed" ? "closed" : "open";
  const reports = db
    .prepare(
      `SELECT r.*, u.username AS reporter FROM reports r JOIN users u ON u.id = r.reporter_id
       WHERE ${status === "open" ? "r.status = 'open'" : "r.status != 'open'"} ORDER BY r.created_at DESC LIMIT 200`,
    )
    .all() as R[];
  const withTarget = reports.map((r) => {
    let preview = "";
    let ownerId: string | null = null;
    let hidden = false;
    if (r.target_type === "post" || r.target_type === "comment") {
      const t = db.prepare(`SELECT content, user_id, hidden FROM ${r.target_type === "post" ? "posts" : "comments"} WHERE id = ?`).get(r.target_id) as
        | { content: string; user_id: string; hidden: number }
        | undefined;
      preview = t?.content ?? "(deleted)";
      ownerId = t?.user_id ?? null;
      hidden = Boolean(t?.hidden);
    } else if (r.target_type === "user") {
      const t = db.prepare("SELECT username, banned FROM users WHERE id = ?").get(r.target_id) as { username: string; banned: number } | undefined;
      preview = t ? `@${t.username}${t.banned ? " (banned)" : ""}` : "(deleted)";
      ownerId = r.target_id;
    } else {
      const t = db.prepare("SELECT name, owner_id FROM groups WHERE id = ?").get(r.target_id) as { name: string; owner_id: string } | undefined;
      preview = t?.name ?? "(deleted)";
      ownerId = t?.owner_id ?? null;
    }
    const owner = ownerId ? (db.prepare("SELECT username FROM users WHERE id = ?").get(ownerId) as { username: string } | undefined) : undefined;
    return { id: r.id, targetType: r.target_type, targetId: r.target_id, reason: r.reason, status: r.status, createdAt: r.created_at, reporter: r.reporter, preview, hidden, ownerId, ownerUsername: owner?.username ?? null };
  });
  return json({ reports: withTarget });
});
