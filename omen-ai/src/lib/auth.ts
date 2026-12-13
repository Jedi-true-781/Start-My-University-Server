import "server-only";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { db, newId, now } from "./db";

export const SESSION_COOKIE = "omen_session";
const SESSION_TTL = 1000 * 60 * 60 * 24 * 30; // 30 days

export type UserRow = {
  id: string;
  email: string;
  username: string;
  display_name: string;
  password_hash: string;
  bio: string;
  avatar_version: number;
  avatar_type: string | null;
  role: "user" | "admin";
  status: string;
  banned: number;
  last_seen: number;
  created_at: number;
};

export type SessionUser = {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  role: "user" | "admin";
  status: string;
  createdAt: number;
};

export function avatarUrl(u: { id: string; avatar_type: string | null; avatar_version: number }) {
  return u.avatar_type ? `/api/avatars/${u.id}?v=${u.avatar_version}` : null;
}

export function toSessionUser(u: UserRow): SessionUser {
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    displayName: u.display_name,
    bio: u.bio,
    avatarUrl: avatarUrl(u),
    role: u.role,
    status: u.status,
    createdAt: u.created_at,
  };
}

// ── Password hashing (scrypt, per-user salt, constant-time compare) ──
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [alg, N, r, p, saltB64, hashB64] = stored.split("$");
  if (alg !== "scrypt") return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = crypto.scryptSync(password, Buffer.from(saltB64, "base64"), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return crypto.timingSafeEqual(expected, actual);
}

// A dummy hash so that login timing doesn't reveal whether an email exists.
const DUMMY_HASH = hashPassword(crypto.randomBytes(16).toString("hex"));
export function burnPasswordCheck(password: string) {
  verifyPassword(password, DUMMY_HASH);
}

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

// ── Sessions: random token in an httpOnly cookie, only its hash in the DB ──
export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("base64url");
  const h = await headers();
  db.prepare(
    "INSERT INTO sessions (id, user_id, user_agent, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
  ).run(sha256(token), userId, (h.get("user-agent") || "").slice(0, 200), now(), now() + SESSION_TTL);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL / 1000,
  });
}

export async function currentSessionId(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  return token ? sha256(token) : null;
}

export async function destroySession() {
  const sid = await currentSessionId();
  if (sid) db.prepare("DELETE FROM sessions WHERE id = ?").run(sid);
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getCurrentUserRow(): Promise<UserRow | null> {
  const sid = await currentSessionId();
  if (!sid) return null;
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > ?`,
    )
    .get(sid, now()) as UserRow | undefined;
  if (!row || row.banned) return null;
  return row;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const row = await getCurrentUserRow();
  return row ? toSessionUser(row) : null;
}

export function createUser(input: { email: string; username: string; password: string }) {
  const id = newId();
  const admins = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const count = (db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }).c;
  const role = admins.includes(input.email.toLowerCase()) || (admins.length === 0 && count === 0) ? "admin" : "user";
  db.prepare(
    `INSERT INTO users (id, email, username, display_name, password_hash, role, created_at, last_seen)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, input.email, input.username, input.username, hashPassword(input.password), role, now(), now());
  db.prepare("INSERT INTO preferences (user_id, data) VALUES (?, '{}')").run(id);
  return id;
}
