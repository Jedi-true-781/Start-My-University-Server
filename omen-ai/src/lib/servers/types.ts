export type ServerStatus = {
  online: boolean;
  motd: string;
  players: number | null;
  maxPlayers: number | null;
  version: string | null;
  ping: number | null;
  icon: string | null; // data: URI (PNG) when the protocol provides one
  map?: string | null;
  game?: string | null;
  playerSample?: string[];
};

export type QueryTarget = { host: string; ip: string; port: number; timeoutMs: number };

/**
 * A game-specific query protocol. Add a new game by implementing this
 * interface and registering it in ./index.ts — nothing else changes.
 */
export interface ServerAdapter {
  id: string;
  name: string;
  defaultPort: number;
  /** Optional hook to rewrite host/port (e.g. Minecraft SRV records). */
  resolve?(host: string, port: number | null): Promise<{ host: string; port: number }>;
  query(target: QueryTarget): Promise<ServerStatus>;
}
