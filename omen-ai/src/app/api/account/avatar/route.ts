import { route, json, HttpError } from "@/lib/http";
import { db } from "@/lib/db";

const MAX = 1024 * 1024;

function sniff(buf: Buffer): string | null {
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (buf.subarray(0, 4).toString("latin1") === "GIF8") return "image/gif";
  return null;
}

export const POST = route({ limit: [10, 60_000] }, async (req, { user }) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "No image uploaded");
  if (file.size > MAX) throw new HttpError(400, "Image must be 1 MB or smaller");
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf); // trust the bytes, not the file extension
  if (!type) throw new HttpError(400, "Only PNG, JPEG, WebP or GIF images are allowed");
  db.prepare("UPDATE users SET avatar = ?, avatar_type = ?, avatar_version = avatar_version + 1 WHERE id = ?").run(buf, type, user.id);
  const v = db.prepare("SELECT avatar_version FROM users WHERE id = ?").get(user.id) as { avatar_version: number };
  return json({ avatarUrl: `/api/avatars/${user.id}?v=${v.avatar_version}` });
});

export const DELETE = route({}, async (_req, { user }) => {
  db.prepare("UPDATE users SET avatar = NULL, avatar_type = NULL, avatar_version = avatar_version + 1 WHERE id = ?").run(user.id);
  return json({ avatarUrl: null });
});
