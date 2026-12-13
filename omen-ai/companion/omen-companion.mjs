#!/usr/bin/env node
/**
 * OMEN Desktop Companion
 * ----------------------
 * Browsers are (rightly) not allowed to run programs on your computer. This tiny
 * local service lets the OMEN AI web app launch games from executable paths on
 * THIS machine — and nothing else.
 *
 * Security model
 *  - Listens on 127.0.0.1 only (not reachable from your network).
 *  - Every request needs the pairing token printed on startup (stored in
 *    ~/.omen-companion.json). Paste it into OMEN → Settings → Gaming.
 *  - CORS is restricted to the OMEN origins you allow (OMEN_ORIGINS).
 *  - It only starts the exact executable you saved; no shell is involved, so
 *    arguments can't inject extra commands.
 *
 * Usage:  node companion/omen-companion.mjs
 * Env:    OMEN_COMPANION_PORT=47615
 *         OMEN_ORIGINS=http://localhost:3000,https://omen.example.com
 *         OMEN_COMPANION_RESET_TOKEN=1   (generate a new token)
 */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";

const VERSION = "1.0.0";
const PORT = Number(process.env.OMEN_COMPANION_PORT || 47615);
const ORIGINS = (process.env.OMEN_ORIGINS || "http://localhost:3000,http://127.0.0.1:3000").split(",").map((s) => s.trim()).filter(Boolean);
const CONFIG = path.join(os.homedir(), ".omen-companion.json");

function loadToken() {
  try {
    if (!process.env.OMEN_COMPANION_RESET_TOKEN) {
      const c = JSON.parse(fs.readFileSync(CONFIG, "utf8"));
      if (typeof c.token === "string" && c.token.length >= 32) return c.token;
    }
  } catch {}
  const token = crypto.randomBytes(24).toString("base64url");
  fs.writeFileSync(CONFIG, JSON.stringify({ token }, null, 2), { mode: 0o600 });
  return token;
}
const TOKEN = loadToken();

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/** Splits an argument string respecting "double quotes". */
function splitArgs(s) {
  const out = [];
  const re = /"([^"]*)"|(\S+)/g;
  let m;
  while ((m = re.exec(s || ""))) out.push(m[1] ?? m[2]);
  return out.slice(0, 64);
}

function cors(req, res) {
  const origin = req.headers.origin;
  if (origin && ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    // Chrome Private Network Access: allow a public HTTPS page to reach localhost after preflight.
    if (req.headers["access-control-request-private-network"]) res.setHeader("Access-Control-Allow-Private-Network", "true");
    return true;
  }
  return !origin; // non-browser clients (curl) have no Origin
}

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 10_000) reject(new Error("Body too large"));
    });
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
  });
}

function checkExecutable(p) {
  if (typeof p !== "string" || !p.trim()) return "Path is required";
  if (!path.isAbsolute(p)) return "Use an absolute path to the executable";
  if (!fs.existsSync(p)) return "File not found on this computer";
  const st = fs.statSync(p);
  if (process.platform === "darwin" && p.endsWith(".app") && st.isDirectory()) return null;
  if (!st.isFile()) return "Path is not a file";
  return null;
}

function launch(p, args) {
  const argv = splitArgs(args);
  let child;
  if (process.platform === "darwin" && p.endsWith(".app")) {
    child = spawn("open", ["-a", p, "--args", ...argv], { detached: true, stdio: "ignore" });
  } else {
    child = spawn(p, argv, { cwd: path.dirname(p), detached: true, stdio: "ignore", shell: false, windowsHide: false });
  }
  child.on("error", (e) => console.error(`[omen-companion] failed to start ${p}: ${e.message}`));
  child.unref();
}

const server = http.createServer(async (req, res) => {
  const allowed = cors(req, res);
  if (req.method === "OPTIONS") {
    res.writeHead(allowed ? 204 : 403);
    return res.end();
  }
  if (!allowed) return send(res, 403, { error: "Origin not allowed. Add it to OMEN_ORIGINS." });
  const auth = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!safeEqual(auth, TOKEN)) return send(res, 401, { error: "Invalid pairing token" });

  try {
    if (req.method === "GET" && req.url === "/status") {
      return send(res, 200, { ok: true, version: VERSION, platform: `${os.platform()} ${os.arch()}` });
    }
    if (req.method === "POST" && req.url === "/exists") {
      const { path: p } = await readJson(req);
      return send(res, 200, { exists: checkExecutable(p) === null });
    }
    if (req.method === "POST" && req.url === "/launch") {
      const { path: p, args } = await readJson(req);
      const problem = checkExecutable(p);
      if (problem) return send(res, 400, { error: problem });
      console.log(`[omen-companion] launching ${p} ${args || ""}`);
      launch(p, typeof args === "string" ? args : "");
      return send(res, 200, { ok: true });
    }
    send(res, 404, { error: "Not found" });
  } catch (e) {
    send(res, 400, { error: e.message });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`\n  ◆ OMEN Desktop Companion v${VERSION}`);
  console.log(`  Listening on http://127.0.0.1:${PORT}`);
  console.log(`  Allowed origins: ${ORIGINS.join(", ")}`);
  console.log(`\n  Pairing token (paste into OMEN → Settings → Gaming):\n\n    ${TOKEN}\n`);
});
