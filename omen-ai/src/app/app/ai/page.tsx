"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Bot,
  Check,
  Code2,
  Copy,
  FileText,
  Gamepad2,
  History,
  ImageIcon,
  MessageSquare,
  Palette,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Square,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { Avatar, Button, Skeleton, cx, useConfirm, useToast } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { OmenMark } from "@/components/Logo";
import { api, timeAgo } from "@/lib/client/api";

type PersonaId = "standard" | "gaming" | "coding" | "creative" | "tech";
type Conv = { id: string; title: string; persona: PersonaId; updated_at: number };
type Att = { name: string; mediaType: string; data: string; preview?: string; size: number };
type Msg = { id: string; role: "user" | "assistant"; content: string; attachments?: { name: string; kind: string }[]; pending?: boolean; error?: string };

const PERSONAS: { id: PersonaId; name: string; icon: typeof Bot; blurb: string; prompts: string[] }[] = [
  { id: "standard", name: "Standard AI", icon: Sparkles, blurb: "Helpful at anything", prompts: ["Explain quantum computing like I'm 15", "Help me plan a study schedule for finals", "Summarize the causes of World War I"] },
  { id: "gaming", name: "Gaming Expert", icon: Gamepad2, blurb: "Tips, builds & recommendations", prompts: ["Recommend co-op survival games like Valheim", "Best beginner tips for Minecraft survival", "How do I get better aim in FPS games?"] },
  { id: "coding", name: "Coding Assistant", icon: Code2, blurb: "Write, explain & debug code", prompts: ["Write a Python Discord bot that rolls dice", "Explain async/await in JavaScript with examples", "Write a Minecraft Spigot command in Java"] },
  { id: "creative", name: "Creative Assistant", icon: Palette, blurb: "Stories, lore & game ideas", prompts: ["Invent a fantasy faction for my RPG campaign", "Write a short sci-fi story intro", "Pitch 5 unique indie game concepts"] },
  { id: "tech", name: "Tech Support", icon: Wrench, blurb: "Crashes, lag & drivers", prompts: ["My game crashes on launch — how do I troubleshoot?", "How do I reduce ping and packet loss?", "My FPS dropped after a driver update"] },
];

const MAX_FILE = 10 * 1024 * 1024;

function readFile(file: File): Promise<Att> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_FILE) return reject(new Error(`${file.name} is larger than 10 MB`));
    const r = new FileReader();
    r.onload = () => {
      const url = String(r.result);
      const data = url.slice(url.indexOf(",") + 1);
      const mediaType = file.type || (/\.(md|txt|log|csv|json|ya?ml|py|js|ts|java|c|cpp|cs|go|rs|lua|sh|sql|xml|html|css)$/i.test(file.name) ? "text/plain" : "application/octet-stream");
      resolve({ name: file.name, mediaType, data, size: file.size, preview: file.type.startsWith("image/") ? url : undefined });
    };
    r.onerror = () => reject(new Error(`Couldn't read ${file.name}`));
    r.readAsDataURL(file);
  });
}

function ChatInner() {
  const { user, prefs } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const sp = useSearchParams();
  const [status, setStatus] = useState<{ configured: boolean; model: string } | null>(null);
  const [convs, setConvs] = useState<Conv[]>([]);
  const [convsLoading, setConvsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(sp.get("c"));
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loadingConv, setLoadingConv] = useState(false);
  const [persona, setPersona] = useState<PersonaId>(prefs.ai.defaultPersona);
  const [input, setInput] = useState("");
  const [atts, setAtts] = useState<Att[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);

  const loadConvs = useCallback(async () => {
    try {
      const r = await api<{ conversations: Conv[] }>("/api/ai/conversations");
      setConvs(r.conversations);
    } finally {
      setConvsLoading(false);
    }
  }, []);

  useEffect(() => {
    api<{ configured: boolean; model: string }>("/api/ai/status").then(setStatus).catch(() => {});
    loadConvs();
  }, [loadConvs]);

  // load conversation
  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    if (streaming) return;
    let cancel = false;
    setLoadingConv(true);
    api<{ conversation: Conv; messages: Msg[] }>(`/api/ai/conversations/${activeId}`)
      .then((r) => {
        if (cancel) return;
        setMessages(r.messages);
        setPersona(r.conversation.persona);
      })
      .catch((e) => {
        toast("error", e.message);
        setActiveId(null);
      })
      .finally(() => !cancel && setLoadingConv(false));
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 220) + "px";
  }, [input]);

  const filtered = useMemo(() => convs.filter((c) => c.title.toLowerCase().includes(search.toLowerCase())), [convs, search]);

  async function addFiles(files: FileList | File[]) {
    const list = Array.from(files).slice(0, 5 - atts.length);
    for (const f of list) {
      try {
        const a = await readFile(f);
        setAtts((cur) => [...cur, a].slice(0, 5));
      } catch (e) {
        toast("error", (e as Error).message);
      }
    }
  }

  async function send(opts: { regenerate?: boolean; text?: string } = {}) {
    const text = opts.text ?? input;
    if (streaming) return;
    if (!opts.regenerate && !text.trim() && !atts.length) return;
    const controller = new AbortController();
    abortRef.current = controller;
    stickToBottom.current = true;
    setStreaming(true);
    const sentAtts = atts;
    const pendingId = `pending-${Date.now()}`;
    setMessages((cur) => {
      let base = cur;
      if (opts.regenerate) {
        const last = base[base.length - 1];
        if (last?.role === "assistant") base = base.slice(0, -1);
      } else {
        base = [...base, { id: `u-${Date.now()}`, role: "user", content: text, attachments: sentAtts.map((a) => ({ name: a.name, kind: a.mediaType.startsWith("image/") ? "image" : "file" })) }];
      }
      return [...base, { id: pendingId, role: "assistant", content: "", pending: true }];
    });
    if (!opts.regenerate) {
      setInput("");
      setAtts([]);
    }
    let newConvId = activeId;
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeId || undefined,
          persona,
          content: opts.regenerate ? "" : text,
          attachments: opts.regenerate ? [] : sentAtts.map(({ name, mediaType, data }) => ({ name, mediaType, data })),
          regenerate: Boolean(opts.regenerate),
          notify: document.hidden,
        }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || `Request failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.type === "meta") {
            newConvId = ev.conversationId;
            if (!activeId) {
              setActiveId(ev.conversationId);
              router.replace(`/app/ai?c=${ev.conversationId}`, { scroll: false });
            }
          } else if (ev.type === "delta") {
            setMessages((cur) => cur.map((m) => (m.id === pendingId ? { ...m, content: m.content + ev.text } : m)));
          } else if (ev.type === "done") {
            setMessages((cur) => cur.map((m) => (m.id === pendingId ? { ...m, id: ev.messageId, pending: false } : m)));
          } else if (ev.type === "error") {
            setMessages((cur) => cur.map((m) => (m.id === pendingId ? { ...m, pending: false, error: ev.error } : m)));
          }
        }
      }
    } catch (e) {
      const aborted = (e as Error).name === "AbortError";
      setMessages((cur) =>
        cur.map((m) => (m.id === pendingId ? { ...m, pending: false, error: aborted ? (m.content ? undefined : "Stopped.") : (e as Error).message } : m)),
      );
    } finally {
      setStreaming(false);
      abortRef.current = null;
      if (newConvId) loadConvs();
    }
  }

  function newChat() {
    abortRef.current?.abort();
    setActiveId(null);
    setMessages([]);
    setPersona(prefs.ai.defaultPersona);
    router.replace("/app/ai", { scroll: false });
    setHistoryOpen(false);
    taRef.current?.focus();
  }

  async function deleteConv(id: string) {
    if (!(await confirm({ title: "Delete conversation?", message: "This permanently removes the chat and its messages.", danger: true, confirmLabel: "Delete" }))) return;
    await api(`/api/ai/conversations/${id}`, { method: "DELETE" });
    setConvs((c) => c.filter((x) => x.id !== id));
    if (id === activeId) newChat();
  }

  async function renameConv(id: string, title: string) {
    setRenaming(null);
    if (!title.trim()) return;
    await api(`/api/ai/conversations/${id}`, { method: "PATCH", body: { title } });
    setConvs((c) => c.map((x) => (x.id === id ? { ...x, title } : x)));
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  }

  const P = PERSONAS.find((p) => p.id === persona)!;
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");

  const history = (
    <div className="flex h-full flex-col">
      <div className="space-y-2 p-3">
        <Button className="w-full" onClick={newChat}>
          <Plus className="h-4 w-4" /> New chat
        </Button>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search chats" className="field h-9 pl-8 text-sm" aria-label="Search chats" />
        </div>
      </div>
      <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
        {convsLoading ? (
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="mx-1 my-1 h-9" />)
        ) : filtered.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-faint">{search ? "No matching chats" : "Your conversations will appear here."}</p>
        ) : (
          filtered.map((c) => {
            const Icon = PERSONAS.find((p) => p.id === c.persona)?.icon || MessageSquare;
            return (
              <div
                key={c.id}
                className={cx("group flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors", c.id === activeId ? "bg-accent/14 text-fg" : "text-muted hover:bg-surface-hover hover:text-fg")}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-accent/80" />
                {renaming === c.id ? (
                  <input
                    autoFocus
                    defaultValue={c.title}
                    maxLength={100}
                    className="min-w-0 flex-1 rounded bg-black/30 px-1 text-sm outline-none"
                    onBlur={(e) => renameConv(c.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") renameConv(c.id, (e.target as HTMLInputElement).value);
                      if (e.key === "Escape") setRenaming(null);
                    }}
                  />
                ) : (
                  <button
                    className="min-w-0 flex-1 truncate text-left"
                    onClick={() => {
                      setActiveId(c.id);
                      router.replace(`/app/ai?c=${c.id}`, { scroll: false });
                      setHistoryOpen(false);
                    }}
                    title={`${c.title} · ${timeAgo(c.updated_at)}`}
                  >
                    {c.title}
                  </button>
                )}
                <button onClick={() => setRenaming(c.id)} className="hidden text-faint hover:text-fg group-hover:block" aria-label="Rename chat">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => deleteConv(c.id)} className="hidden text-faint hover:text-danger group-hover:block" aria-label="Delete chat">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="-mx-4 -my-6 flex h-[calc(100dvh-4rem)] sm:-mx-6 lg:-mx-8">
      {/* History sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-line bg-bg-2/50 md:block">{history}</aside>
      {historyOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setHistoryOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-80 bg-bg-2 animate-fade-up">{history}</aside>
        </div>
      )}

      <section
        className="relative flex min-w-0 flex-1 flex-col"
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        {/* Toolbar */}
        <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setHistoryOpen(true)} aria-label="Chat history">
            <History className="h-4 w-4" />
          </Button>
          <div className="flex gap-1 overflow-x-auto" role="radiogroup" aria-label="AI personality">
            {PERSONAS.map((p) => (
              <button
                key={p.id}
                role="radio"
                aria-checked={persona === p.id}
                onClick={() => setPersona(p.id)}
                title={p.blurb}
                className={cx(
                  "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all",
                  persona === p.id ? "bg-accent/18 text-fg shadow-[inset_0_0_0_1px_rgb(var(--accent-rgb)/0.45)]" : "text-muted hover:bg-surface-hover hover:text-fg",
                )}
              >
                <p.icon className={cx("h-3.5 w-3.5", persona === p.id && "text-accent")} />
                <span className="hidden sm:inline">{p.name}</span>
              </button>
            ))}
          </div>
          {status && <span className="ml-auto hidden text-[11px] text-faint lg:block">Model: {status.model}</span>}
        </div>

        {status && !status.configured && (
          <div className="mx-4 mt-3 flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2.5 text-sm text-warning">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              The AI assistant needs an API key on the server. An administrator must set <code className="font-mono">ANTHROPIC_API_KEY</code> in the server
              environment (it is never sent to browsers). Chat history and everything else still works.
            </span>
          </div>
        )}

        {/* Messages */}
        <div
          ref={scrollRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          className="flex-1 overflow-y-auto"
        >
          {loadingConv ? (
            <div className="mx-auto max-w-3xl space-y-4 p-6">
              <Skeleton className="ml-auto h-12 w-2/3" />
              <Skeleton className="h-28 w-5/6" />
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center px-6 py-10 text-center">
              <div className="relative mb-6">
                <div className="absolute inset-0 rounded-full bg-accent/30 blur-2xl animate-pulse-glow" />
                <OmenMark size={72} className="relative" />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-wider">
                OMEN <span className="text-gradient">AI</span>
              </h1>
              <p className="mt-2 text-sm text-muted">
                {P.name} · {P.blurb}
              </p>
              <div className="mt-8 grid w-full gap-2 sm:grid-cols-3">
                {P.prompts.map((q) => (
                  <button key={q} onClick={() => send({ text: q })} disabled={streaming} className="glass glass-hover rounded-xl p-3 text-left text-sm text-muted hover:text-fg">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
              {messages.map((m) => (
                <MessageView
                  key={m.id}
                  m={m}
                  userName={user.displayName}
                  avatar={user.avatarUrl}
                  canRegenerate={!streaming && m.id === lastAssistant?.id && !m.pending}
                  onRegenerate={() => send({ regenerate: true })}
                />
              ))}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="border-t border-line bg-bg/60 p-3 backdrop-blur-xl sm:p-4">
          <div className="mx-auto max-w-3xl">
            {atts.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {atts.map((a, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-lg border border-line bg-surface px-2 py-1.5 text-xs">
                    {a.preview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={a.preview} alt="" className="h-7 w-7 rounded object-cover" />
                    ) : (
                      <FileText className="h-4 w-4 text-accent" />
                    )}
                    <span className="max-w-[140px] truncate">{a.name}</span>
                    <button onClick={() => setAtts((cur) => cur.filter((_, j) => j !== i))} aria-label={`Remove ${a.name}`} className="text-faint hover:text-danger">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="glass flex items-end gap-2 rounded-2xl p-2 focus-within:neon-ring">
              <input
                ref={fileRef}
                type="file"
                multiple
                hidden
                accept="image/png,image/jpeg,image/gif,image/webp,application/pdf,.txt,.md,.csv,.json,.log,.yml,.yaml,.py,.js,.ts,.tsx,.java,.c,.cpp,.cs,.go,.rs,.lua,.sh,.sql,.xml,.html,.css"
                onChange={(e) => {
                  if (e.target.files) addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <Button variant="ghost" size="icon" onClick={() => fileRef.current?.click()} disabled={atts.length >= 5} aria-label="Attach images or documents" title="Attach images, PDFs or text/code files">
                <Paperclip className="h-4 w-4" />
              </Button>
              <textarea
                ref={taRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKey}
                onPaste={(e) => {
                  const files = Array.from(e.clipboardData.files);
                  if (files.length) {
                    e.preventDefault();
                    addFiles(files);
                  }
                }}
                placeholder={`Message OMEN (${P.name})…`}
                maxLength={30000}
                className="max-h-[220px] min-h-[40px] flex-1 resize-none bg-transparent px-1 py-2 text-[15px] outline-none placeholder:text-faint"
                aria-label="Message"
              />
              {streaming ? (
                <Button variant="secondary" size="icon" onClick={() => abortRef.current?.abort()} aria-label="Stop generating">
                  <Square className="h-4 w-4 fill-current" />
                </Button>
              ) : (
                <Button size="icon" onClick={() => send()} disabled={!input.trim() && !atts.length} aria-label="Send message">
                  <Send className="h-4 w-4" />
                </Button>
              )}
            </div>
            <p className="mt-1.5 text-center text-[11px] text-faint">Enter to send · Shift+Enter for new line · Drop or paste images & files · AI can make mistakes.</p>
          </div>
        </div>

        {dragging && (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-accent/10 backdrop-blur-sm">
            <div className="glass rounded-2xl px-6 py-4 text-sm font-semibold">
              <ImageIcon className="mx-auto mb-2 h-6 w-6 text-accent" /> Drop files to attach
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function MessageView({ m, userName, avatar, canRegenerate, onRegenerate }: { m: Msg; userName: string; avatar: string | null; canRegenerate: boolean; onRegenerate: () => void }) {
  const [copied, setCopied] = useState(false);
  if (m.role === "user") {
    return (
      <div className="flex justify-end gap-3 animate-fade-up">
        <div className="max-w-[85%]">
          {!!m.attachments?.length && (
            <div className="mb-1.5 flex flex-wrap justify-end gap-1.5">
              {m.attachments.map((a, i) => (
                <span key={i} className="flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[11px] text-muted">
                  {a.kind === "image" ? <ImageIcon className="h-3 w-3" /> : <FileText className="h-3 w-3" />} {a.name}
                </span>
              ))}
            </div>
          )}
          {m.content && <div className="whitespace-pre-wrap rounded-2xl rounded-br-md bg-gradient-to-br from-accent/30 to-accent-2/20 px-4 py-2.5 text-[15px] text-fg">{m.content}</div>}
        </div>
        <Avatar src={avatar} name={userName} size={32} />
      </div>
    );
  }
  return (
    <div className="flex gap-3 animate-fade-up">
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent/12 neon-ring">
        <OmenMark size={22} />
      </div>
      <div className="min-w-0 flex-1">
        {m.pending && !m.content ? (
          <div className="flex items-center gap-3 py-2" aria-live="polite" aria-label="OMEN is thinking">
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="typing-dot h-2 w-2 rounded-full bg-accent" style={{ animationDelay: `${i * 0.16}s` }} />
              ))}
            </div>
            <span className="text-xs tracking-wider text-faint">OMEN is thinking…</span>
          </div>
        ) : (
          <Markdown>{m.content}</Markdown>
        )}
        {m.pending && m.content && <span className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-accent align-middle" />}
        {m.error && (
          <div className="mt-2 flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
            <AlertTriangle className="h-4 w-4" /> {m.error}
          </div>
        )}
        {!m.pending && (
          <div className="mt-2 flex gap-1">
            {m.content && (
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(m.content);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Copied" : "Copy"}
              </Button>
            )}
            {canRegenerate && (
              <Button variant="ghost" size="sm" onClick={onRegenerate}>
                <RefreshCw className="h-3.5 w-3.5" /> Regenerate
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AIPage() {
  return (
    <Suspense>
      <ChatInner />
    </Suspense>
  );
}
