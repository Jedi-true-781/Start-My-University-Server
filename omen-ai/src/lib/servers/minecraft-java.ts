import "server-only";
import net from "node:net";
import dns from "node:dns/promises";
import type { ServerAdapter, ServerStatus } from "./types";

/** Minecraft: Java Edition — Server List Ping (TCP, protocol ≥ 1.7). */

function varint(n: number): Buffer {
  const bytes: number[] = [];
  let v = n >>> 0;
  do {
    let b = v & 0x7f;
    v >>>= 7;
    if (v !== 0) b |= 0x80;
    bytes.push(b);
  } while (v !== 0);
  return Buffer.from(bytes);
}

function readVarint(buf: Buffer, offset: number): [value: number, size: number] | null {
  let value = 0;
  let size = 0;
  let b: number;
  do {
    if (offset + size >= buf.length) return null;
    b = buf[offset + size];
    value |= (b & 0x7f) << (7 * size);
    size++;
    if (size > 5) throw new Error("VarInt too big");
  } while (b & 0x80);
  return [value, size];
}

const packet = (id: number, payload: Buffer) => {
  const body = Buffer.concat([varint(id), payload]);
  return Buffer.concat([varint(body.length), body]);
};

type Chat = string | { text?: string; extra?: Chat[]; translate?: string };
export function chatToText(c: Chat | undefined): string {
  if (!c) return "";
  if (typeof c === "string") return c;
  return (c.text || c.translate || "") + (c.extra || []).map(chatToText).join("");
}
export const stripFormatting = (s: string) => s.replace(/§[0-9a-fk-orx]/gi, "");

export const minecraftJava: ServerAdapter = {
  id: "minecraft-java",
  name: "Minecraft: Java Edition",
  defaultPort: 25565,
  async resolve(host, port) {
    if (port) return { host, port };
    if (net.isIP(host)) return { host, port: 25565 };
    try {
      const srv = await dns.resolveSrv(`_minecraft._tcp.${host}`);
      if (srv[0]) return { host: srv[0].name, port: srv[0].port };
    } catch {}
    return { host, port: 25565 };
  },
  query({ host, ip, port, timeoutMs }) {
    return new Promise<ServerStatus>((resolve, reject) => {
      const socket = net.createConnection({ host: ip, port });
      let buf = Buffer.alloc(0);
      let status: Record<string, unknown> | null = null;
      let pingSent = 0;
      const timer = setTimeout(() => finish(new Error("Timed out")), timeoutMs);
      const started = Date.now();
      let connectMs = 0;

      function finish(err?: Error, ping?: number) {
        clearTimeout(timer);
        socket.destroy();
        if (err && !status) return reject(err);
        const s = status || {};
        const players = s.players as { online?: number; max?: number; sample?: { name: string }[] } | undefined;
        const version = s.version as { name?: string } | undefined;
        resolve({
          online: true,
          motd: stripFormatting(chatToText(s.description as Chat)).trim(),
          players: players?.online ?? null,
          maxPlayers: players?.max ?? null,
          version: version?.name ? stripFormatting(version.name) : null,
          ping: ping ?? connectMs,
          icon: typeof s.favicon === "string" && s.favicon.startsWith("data:image/png;base64,") ? s.favicon : null,
          playerSample: (players?.sample || []).map((p) => stripFormatting(p.name)).slice(0, 12),
        });
      }

      socket.on("connect", () => {
        connectMs = Date.now() - started;
        const hostBuf = Buffer.from(host, "utf8");
        const portBuf = Buffer.alloc(2);
        portBuf.writeUInt16BE(port);
        const handshake = Buffer.concat([varint(767), varint(hostBuf.length), hostBuf, portBuf, varint(1)]);
        socket.write(packet(0x00, handshake));
        socket.write(packet(0x00, Buffer.alloc(0)));
      });
      socket.on("data", (chunk: Buffer) => {
        buf = Buffer.concat([buf, chunk]);
        try {
          while (true) {
            const len = readVarint(buf, 0);
            if (!len) return;
            const [plen, lsize] = len;
            if (buf.length < lsize + plen) return;
            const pkt = buf.subarray(lsize, lsize + plen);
            buf = buf.subarray(lsize + plen);
            const id = readVarint(pkt, 0);
            if (!id) return;
            if (id[0] === 0x00 && !status) {
              const sl = readVarint(pkt, id[1]);
              if (!sl) return;
              const str = pkt.subarray(id[1] + sl[1], id[1] + sl[1] + sl[0]).toString("utf8");
              status = JSON.parse(str);
              const payload = Buffer.alloc(8);
              payload.writeBigInt64BE(BigInt(Date.now()));
              pingSent = Date.now();
              socket.write(packet(0x01, payload));
            } else if (id[0] === 0x01) {
              return finish(undefined, Date.now() - pingSent);
            }
          }
        } catch (e) {
          finish(e as Error);
        }
      });
      socket.on("error", (e) => finish(e));
      socket.on("close", () => finish(new Error("Connection closed")));
    });
  },
};
