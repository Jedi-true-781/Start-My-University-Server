import { z } from "zod";
import { route, json, parseBody, HttpError } from "@/lib/http";
import { db } from "@/lib/db";
import { notify } from "@/lib/notifications";

const schema = z.object({ action: z.enum(["dismiss", "hide", "unhide", "delete", "ban", "unban"]) });

export const POST = route<{ id: string }>({ admin: true }, async (req, { user, params }) => {
  const { action } = await parseBody(req, schema);
  const r = db.prepare("SELECT * FROM reports WHERE id = ?").get(params.id) as { target_type: string; target_id: string } | undefined;
  if (!r) throw new HttpError(404, "Report not found");
  const table = r.target_type === "post" ? "posts" : r.target_type === "comment" ? "comments" : r.target_type === "group" ? "groups" : null;
  let ownerId: string | null = null;
  if (table === "posts" || table === "comments") ownerId = (db.prepare(`SELECT user_id FROM ${table} WHERE id = ?`).get(r.target_id) as { user_id: string } | undefined)?.user_id ?? null;
  if (table === "groups") ownerId = (db.prepare("SELECT owner_id FROM groups WHERE id = ?").get(r.target_id) as { owner_id: string } | undefined)?.owner_id ?? null;
  if (r.target_type === "user") ownerId = r.target_id;

  switch (action) {
    case "hide":
    case "unhide":
      if (table !== "posts" && table !== "comments") throw new HttpError(400, "Only posts and comments can be hidden.");
      db.prepare(`UPDATE ${table} SET hidden = ? WHERE id = ?`).run(action === "hide" ? 1 : 0, r.target_id);
      if (action === "hide" && ownerId) notify(ownerId, { type: "system", title: "A moderator hid your content", body: "It broke the community guidelines." });
      break;
    case "delete":
      if (!table) throw new HttpError(400, "Use ban for users.");
      db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(r.target_id);
      break;
    case "ban":
    case "unban":
      if (!ownerId) throw new HttpError(400, "No user to act on.");
      if (ownerId === user.id) throw new HttpError(400, "You can't ban yourself.");
      db.prepare("UPDATE users SET banned = ? WHERE id = ? AND role != 'admin'").run(action === "ban" ? 1 : 0, ownerId);
      if (action === "ban") db.prepare("DELETE FROM sessions WHERE user_id = ?").run(ownerId);
      break;
  }
  const status = action === "dismiss" ? "dismissed" : action === "unhide" || action === "unban" ? "open" : "actioned";
  db.prepare("UPDATE reports SET status = ?, resolved_by = ? WHERE id = ?").run(status, user.id, params.id);
  return json({ ok: true, status });
});
