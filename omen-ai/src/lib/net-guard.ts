import "server-only";
import dns from "node:dns/promises";
import net from "node:net";

/**
 * SSRF protection for anything the server connects to on a user's behalf
 * (download URLs, game-server queries). Private / loopback / link-local
 * ranges are refused unless ALLOW_PRIVATE_NETWORK is enabled.
 */
export function privateNetworkAllowed() {
  const v = process.env.ALLOW_PRIVATE_NETWORK;
  if (v === "true") return true;
  if (v === "false") return false;
  return process.env.NODE_ENV !== "production";
}

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivateIp(v6.slice(7));
  return v6 === "::" || v6 === "::1" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe80");
}

export class BlockedHostError extends Error {}

/** Resolves a hostname and returns a vetted IP address to connect to. */
export async function resolveSafe(host: string): Promise<string> {
  const h = host.replace(/^\[|\]$/g, "");
  let ip = h;
  if (!net.isIP(h)) {
    const res = await dns.lookup(h, { all: false });
    ip = res.address;
  }
  if (isPrivateIp(ip) && !privateNetworkAllowed()) {
    throw new BlockedHostError("Connections to private network addresses are disabled on this server.");
  }
  return ip;
}
