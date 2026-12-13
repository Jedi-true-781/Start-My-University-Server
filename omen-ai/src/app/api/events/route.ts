import { getCurrentUserRow } from "@/lib/auth";
import { bus, trackConnection, type OmenEvent } from "@/lib/events";
import { friendIds } from "@/lib/social";
import { emitTo } from "@/lib/events";
import { db, now } from "@/lib/db";
import { getPrefs } from "@/lib/prefs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Server-Sent Events stream: notifications, presence, downloads, server status, community. */
export async function GET(req: Request) {
  const user = await getCurrentUserRow();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream({
    start(controller) {
      const write = (s: string) => {
        try {
          controller.enqueue(encoder.encode(s));
        } catch {}
      };
      const onEvent = (e: OmenEvent) => write(`event: ${e.type}\ndata: ${JSON.stringify(e.payload)}\n\n`);
      const onCommunity = (p: { postId: string }) => write(`event: community\ndata: ${JSON.stringify(p)}\n\n`);
      bus.on(`user:${user.id}`, onEvent);
      bus.on("community", onCommunity);

      const visible = user.status !== "invisible" && getPrefs(user.id).privacy.showOnlineStatus;
      const first = trackConnection(user.id, 1) === 1;
      db.prepare("UPDATE users SET last_seen = ? WHERE id = ?").run(now(), user.id);
      const announce = (online: boolean) => {
        if (!visible) return;
        for (const f of friendIds(user.id)) emitTo(f, { type: "presence", payload: { userId: user.id, online, status: online ? user.status : "offline" } });
      };
      if (first) announce(true);

      write(`retry: 5000\nevent: ready\ndata: {}\n\n`);
      const ping = setInterval(() => write(`: ping\n\n`), 25_000);

      let done = false;
      cleanup = () => {
        if (done) return;
        done = true;
        clearInterval(ping);
        bus.off(`user:${user.id}`, onEvent);
        bus.off("community", onCommunity);
        if (trackConnection(user.id, -1) === 0) {
          db.prepare("UPDATE users SET last_seen = ? WHERE id = ?").run(now(), user.id);
          announce(false);
        }
      };
      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {}
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" },
  });
}
