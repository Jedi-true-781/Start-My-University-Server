import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import type { BetaContentBlockParam, BetaMessageParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { route, parseBody, json, HttpError } from "@/lib/http";
import { db, newId, now } from "@/lib/db";
import { AI_MODEL, aiConfigured, anthropic, PERSONAS, systemPrompt, type PersonaId } from "@/lib/ai";
import { getPrefs } from "@/lib/prefs";
import { notify } from "@/lib/notifications";

export const runtime = "nodejs";
export const maxDuration = 300;

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
const TEXT_TYPES = /^(text\/|application\/(json|xml|javascript|x-yaml|x-sh|sql))/;

const attachment = z.object({
  name: z.string().trim().min(1).max(150),
  mediaType: z.string().max(100),
  data: z.string().max(14_000_000), // base64
});

const schema = z.object({
  conversationId: z.string().uuid().optional(),
  persona: z.enum(Object.keys(PERSONAS) as [PersonaId, ...PersonaId[]]).default("standard"),
  content: z.string().max(30_000).default(""),
  attachments: z.array(attachment).max(5).default([]),
  regenerate: z.boolean().default(false),
  notify: z.boolean().default(false),
});

type AttRow = { message_id: string; name: string; media_type: string; kind: string; data: Buffer };

function classify(a: { mediaType: string; name: string }): "image" | "pdf" | "text" {
  if (IMAGE_TYPES.includes(a.mediaType)) return "image";
  if (a.mediaType === "application/pdf") return "pdf";
  if (TEXT_TYPES.test(a.mediaType) || /\.(txt|md|csv|json|log|ya?ml|ini|cfg|toml|xml|html|css|js|ts|tsx|jsx|py|java|c|cpp|h|cs|go|rs|rb|php|sh|sql|lua)$/i.test(a.name))
    return "text";
  throw new HttpError(400, `Unsupported file type: ${a.name}. Upload images, PDFs or text/code files.`);
}

function toBlocks(text: string, atts: AttRow[]): BetaContentBlockParam[] {
  const blocks: BetaContentBlockParam[] = [];
  for (const a of atts) {
    if (a.kind === "image")
      blocks.push({ type: "image", source: { type: "base64", media_type: a.media_type as "image/png", data: a.data.toString("base64") } });
    else if (a.kind === "pdf")
      blocks.push({ type: "document", title: a.name, source: { type: "base64", media_type: "application/pdf", data: a.data.toString("base64") } });
    else blocks.push({ type: "document", title: a.name, source: { type: "text", media_type: "text/plain", data: a.data.toString("utf8") } });
  }
  blocks.push({ type: "text", text: text || "(see attached files)" });
  return blocks;
}

export const POST = route({ limit: [20, 60_000] }, async (req, { user }) => {
  if (!aiConfigured())
    throw new HttpError(503, "The AI assistant isn't configured on this server. An administrator must set ANTHROPIC_API_KEY.", {
      code: "ai_not_configured",
    });
  const body = await parseBody(req, schema);
  const totalBytes = body.attachments.reduce((n, a) => n + a.data.length * 0.75, 0);
  if (totalBytes > 15 * 1024 * 1024) throw new HttpError(400, "Attachments are limited to 15 MB in total.");
  if (!body.regenerate && !body.content.trim() && !body.attachments.length) throw new HttpError(400, "Message is empty.");

  const prefs = getPrefs(user.id);
  let conversationId = body.conversationId;
  let persona: PersonaId = body.persona;
  let userMessageId: string | null = null;

  if (conversationId) {
    const conv = db.prepare("SELECT * FROM conversations WHERE id = ? AND user_id = ?").get(conversationId, user.id) as
      | { persona: PersonaId }
      | undefined;
    if (!conv) throw new HttpError(404, "Conversation not found");
    db.prepare("UPDATE conversations SET persona = ?, updated_at = ? WHERE id = ?").run(persona, now(), conversationId);
  } else {
    if (body.regenerate) throw new HttpError(400, "Nothing to regenerate.");
    conversationId = newId();
    const title = (body.content.trim().split("\n")[0] || body.attachments[0]?.name || "New chat").slice(0, 60);
    db.prepare("INSERT INTO conversations (id, user_id, title, persona, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)").run(
      conversationId,
      user.id,
      title,
      persona,
      now(),
      now(),
    );
  }

  if (body.regenerate) {
    const last = db
      .prepare("SELECT id, role FROM messages WHERE conversation_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1")
      .get(conversationId) as { id: string; role: string } | undefined;
    if (last?.role === "assistant") db.prepare("DELETE FROM messages WHERE id = ?").run(last.id);
  } else {
    const kinds = body.attachments.map(classify);
    userMessageId = newId();
    db.transaction(() => {
      db.prepare("INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, 'user', ?, ?)").run(
        userMessageId,
        conversationId,
        body.content,
        now(),
      );
      body.attachments.forEach((a, i) =>
        db
          .prepare("INSERT INTO attachments (id, message_id, name, media_type, kind, data) VALUES (?, ?, ?, ?, ?, ?)")
          .run(newId(), userMessageId, a.name, a.mediaType, kinds[i], Buffer.from(a.data, "base64")),
      );
    })();
  }

  // Build history (last 40 turns) from the database — the client never supplies prior turns.
  const rows = (
    db
      .prepare("SELECT id, role, content FROM messages WHERE conversation_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 40")
      .all(conversationId) as { id: string; role: "user" | "assistant"; content: string }[]
  ).reverse();
  while (rows.length && rows[0].role !== "user") rows.shift();
  if (!rows.length || rows[rows.length - 1].role !== "user") throw new HttpError(400, "Nothing to respond to.");
  const ids = rows.map((r) => r.id);
  const atts = db
    .prepare(`SELECT message_id, name, media_type, kind, data FROM attachments WHERE message_id IN (${ids.map(() => "?").join(",")})`)
    .all(...ids) as AttRow[];
  const messages: BetaMessageParam[] = rows.map((r) => {
    const mine = atts.filter((a) => a.message_id === r.id);
    if (r.role === "user" && mine.length) return { role: "user", content: toBlocks(r.content, mine) };
    return { role: r.role, content: r.content || "…" };
  });

  const encoder = new TextEncoder();
  const convId = conversationId;
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: unknown) => {
        try {
          controller.enqueue(encoder.encode(JSON.stringify(o) + "\n"));
        } catch {}
      };
      send({ type: "meta", conversationId: convId, userMessageId, persona });
      let text = "";
      try {
        const s = anthropic().beta.messages.stream(
          {
            model: AI_MODEL,
            max_tokens: 16000,
            system: systemPrompt(persona, prefs.ai.responseLength, user.display_name),
            messages,
            output_config: { effort: "medium" },
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
          },
          { signal: req.signal },
        );
        for await (const ev of s) {
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
            text += ev.delta.text;
            send({ type: "delta", text: ev.delta.text });
          }
        }
        const final = await s.finalMessage();
        if (final.stop_reason === "refusal" && !text) {
          text = "I can't help with that request.";
          send({ type: "delta", text });
        } else if (final.stop_reason === "max_tokens") {
          const note = "\n\n_(Response reached the length limit — ask me to continue.)_";
          text += note;
          send({ type: "delta", text: note });
        }
        const messageId = newId();
        db.prepare("INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, 'assistant', ?, ?)").run(
          messageId,
          convId,
          text,
          now(),
        );
        db.prepare("UPDATE conversations SET updated_at = ? WHERE id = ?").run(now(), convId);
        send({ type: "done", messageId });
        if (body.notify)
          notify(user.id, { type: "ai", title: "OMEN AI replied", body: text.slice(0, 140), link: `/app/ai?c=${convId}` });
      } catch (e) {
        let msg = "The AI service failed to respond. Please try again.";
        if (e instanceof Anthropic.RateLimitError) msg = "The AI service is busy (rate limited). Try again in a moment.";
        else if (e instanceof Anthropic.AuthenticationError) msg = "The server's AI API key was rejected. Contact the administrator.";
        else if (e instanceof Anthropic.APIUserAbortError) msg = "Stopped.";
        else if (e instanceof Anthropic.APIError) msg = `AI service error (${e.status ?? "network"}).`;
        console.error("[omen] AI error", e);
        if (text) {
          db.prepare("INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, 'assistant', ?, ?)").run(
            newId(),
            convId,
            text + "\n\n_(interrupted)_",
            now(),
          );
        }
        send({ type: "error", error: msg });
      } finally {
        try {
          controller.close();
        } catch {}
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
});

export const GET = () => json({ error: "Use POST" }, { status: 405 });
