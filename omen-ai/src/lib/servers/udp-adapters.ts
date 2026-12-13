import "server-only";
import dgram from "node:dgram";
import net from "node:net";
import crypto from "node:crypto";
import type { ServerAdapter, ServerStatus } from "./types";
import { stripFormatting } from "./minecraft-java";

function udpExchange(
  ip: string,
  port: number,
  timeoutMs: number,
  first: Buffer,
  onMessage: (msg: Buffer, send: (b: Buffer) => void) => ServerStatus | null,
): Promise<{ status: ServerStatus; rtt: number }> {
  return new Promise((resolve, reject) => {
    const sock = dgram.createSocket(net.isIPv6(ip) ? "udp6" : "udp4");
    let sentAt = 0;
    const timer = setTimeout(() => done(new Error("Timed out")), timeoutMs);
    const send = (b: Buffer) => {
      sentAt = Date.now();
      sock.send(b, port, ip);
    };
    function done(err: Error | null, status?: ServerStatus) {
      clearTimeout(timer);
      try {
        sock.close();
      } catch {}
      if (err) reject(err);
      else resolve({ status: status!, rtt: Date.now() - sentAt });
    }
    sock.on("error", (e) => done(e));
    sock.on("message", (msg) => {
      try {
        const st = onMessage(msg, send);
        if (st) done(null, st);
      } catch (e) {
        done(e as Error);
      }
    });
    send(first);
  });
}

/** Minecraft: Bedrock Edition — RakNet Unconnected Ping (UDP). */
const RAKNET_MAGIC = Buffer.from("00ffff00fefefefefdfdfdfd12345678", "hex");

export const minecraftBedrock: ServerAdapter = {
  id: "minecraft-bedrock",
  name: "Minecraft: Bedrock Edition",
  defaultPort: 19132,
  async query({ ip, port, timeoutMs }) {
    const ping = Buffer.alloc(33);
    ping.writeUInt8(0x01, 0);
    ping.writeBigInt64BE(BigInt(Date.now()), 1);
    RAKNET_MAGIC.copy(ping, 9);
    crypto.randomBytes(8).copy(ping, 25);
    const { status, rtt } = await udpExchange(ip, port, timeoutMs, ping, (msg) => {
      if (msg[0] !== 0x1c) return null;
      const len = msg.readUInt16BE(33);
      const parts = msg.subarray(35, 35 + len).toString("utf8").split(";");
      // MCPE;MOTD;protocol;version;players;max;serverId;subMotd;gamemode;...
      return {
        online: true,
        motd: stripFormatting([parts[1], parts[7]].filter(Boolean).join(" — ")),
        players: Number(parts[4]) || 0,
        maxPlayers: Number(parts[5]) || 0,
        version: parts[3] ? `Bedrock ${parts[3]}` : null,
        ping: null,
        icon: null,
        game: parts[8] || null,
      };
    });
    return { ...status, ping: rtt };
  },
};

/** Valve Source / Steam A2S_INFO (UDP) — CS2, TF2, GMod, Rust, ARK, Valheim (query port) … */
export const sourceA2S: ServerAdapter = {
  id: "source",
  name: "Source / Steam (A2S)",
  defaultPort: 27015,
  async query({ ip, port, timeoutMs }) {
    const base = Buffer.concat([Buffer.from([0xff, 0xff, 0xff, 0xff, 0x54]), Buffer.from("Source Engine Query\0", "latin1")]);
    const { status, rtt } = await udpExchange(ip, port, timeoutMs, base, (msg, send) => {
      if (msg.readInt32LE(0) !== -1) throw new Error("Split packets are not supported");
      const type = msg[4];
      if (type === 0x41) {
        // challenge — resend with the 4-byte challenge appended
        send(Buffer.concat([base, msg.subarray(5, 9)]));
        return null;
      }
      if (type !== 0x49) return null;
      let o = 6; // skip header + protocol byte
      const str = () => {
        const end = msg.indexOf(0, o);
        const s = msg.subarray(o, end).toString("utf8");
        o = end + 1;
        return s;
      };
      const name = str();
      const map = str();
      str(); // folder
      const game = str();
      o += 2; // app id
      const players = msg[o++];
      const max = msg[o++];
      const bots = msg[o++];
      o += 4; // server type, env, visibility, vac
      const version = o < msg.length ? str() : "";
      return {
        online: true,
        motd: name,
        players: Math.max(0, players - bots),
        maxPlayers: max,
        version: version || null,
        ping: null,
        icon: null,
        map,
        game,
      };
    });
    return { ...status, ping: rtt };
  },
};

/** Generic reachability check for games without a supported query protocol. */
export const tcpReachability: ServerAdapter = {
  id: "tcp",
  name: "Generic (TCP reachability only)",
  defaultPort: 80,
  query({ ip, port, timeoutMs }) {
    return new Promise((resolve, reject) => {
      const started = Date.now();
      const s = net.createConnection({ host: ip, port });
      const t = setTimeout(() => {
        s.destroy();
        reject(new Error("Timed out"));
      }, timeoutMs);
      s.on("connect", () => {
        clearTimeout(t);
        s.destroy();
        resolve({ online: true, motd: "", players: null, maxPlayers: null, version: null, ping: Date.now() - started, icon: null });
      });
      s.on("error", (e) => {
        clearTimeout(t);
        reject(e);
      });
    });
  },
};
