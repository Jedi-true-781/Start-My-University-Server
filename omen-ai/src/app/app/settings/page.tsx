"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Accessibility,
  Bell,
  Bot,
  Camera,
  Check,
  Gamepad2,
  Languages,
  Lock,
  Monitor,
  Moon,
  Palette,
  Shield,
  Sun,
  Trash2,
  User as UserIcon,
  KeyRound,
  Plug,
  Laptop,
} from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { Avatar, Badge, Button, Card, ErrorState, Input, PageHeader, Select, Textarea, Toggle, cx, useConfirm, useToast } from "@/components/ui";
import { api, timeAgo } from "@/lib/client/api";
import { companionStatus, getCompanionToken, setCompanionToken, type CompanionStatus } from "@/lib/client/launcher";
import type { Prefs } from "@/lib/client/types";
import { ALL_GENRES } from "@/lib/catalog";

const SECTIONS = [
  { id: "profile", label: "Profile", icon: UserIcon },
  { id: "account", label: "Account & Security", icon: Lock },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "privacy", label: "Privacy", icon: Shield },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "ai", label: "AI Preferences", icon: Bot },
  { id: "gaming", label: "Gaming", icon: Gamepad2 },
  { id: "language", label: "Language", icon: Languages },
  { id: "accessibility", label: "Accessibility", icon: Accessibility },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

const ACCENTS: { id: Prefs["accent"]; color: string; label: string }[] = [
  { id: "purple", color: "#a855f7", label: "Neon Purple" },
  { id: "blue", color: "#3b82f6", label: "Electric Blue" },
  { id: "red", color: "#ef4444", label: "Omen Red" },
  { id: "green", color: "#22c55e", label: "Toxic Green" },
  { id: "orange", color: "#f97316", label: "Blaze Orange" },
  { id: "pink", color: "#ec4899", label: "Synth Pink" },
];

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card className="p-6">
      <h2 className="font-display text-base font-bold tracking-wider">{title}</h2>
      {description && <p className="mb-4 text-sm text-muted">{description}</p>}
      <div className={description ? "" : "mt-4"}>{children}</div>
    </Card>
  );
}

export default function SettingsPage() {
  const { prefs, updatePrefs } = useApp();
  const toast = useToast();
  const [section, setSection] = useState<SectionId>("profile");

  async function set<K extends keyof Prefs>(key: K, value: Prefs[K]) {
    try {
      await updatePrefs({ [key]: value } as Partial<Prefs>);
    } catch (e) {
      toast("error", (e as Error).message);
    }
  }
  const setNested = <K extends "ai" | "gaming" | "privacy" | "notifications">(key: K, patch: Partial<Prefs[K]>) => set(key, { ...prefs[key], ...patch });

  return (
    <div>
      <PageHeader title="Settings" subtitle="Make OMEN yours" icon={<Monitor className="h-5 w-5" />} />
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Settings sections" className="glass h-fit rounded-2xl p-2 lg:sticky lg:top-24">
          <div className="flex gap-1 overflow-x-auto lg:flex-col">
            {SECTIONS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setSection(id)}
                aria-current={section === id}
                className={cx("flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm", section === id ? "bg-accent/14 text-fg" : "text-muted hover:bg-surface-hover hover:text-fg")}
              >
                <Icon className="h-4 w-4 text-accent" /> {label}
              </button>
            ))}
          </div>
        </nav>

        <div className="space-y-5 animate-fade-up" key={section}>
          {section === "profile" && <ProfileSection />}
          {section === "account" && <AccountSection />}
          {section === "appearance" && (
            <Section title="Appearance" description="Theme and accent color apply instantly and sync across your devices.">
              <span className="label">Theme</span>
              <div className="mb-6 grid grid-cols-2 gap-3 sm:max-w-md">
                {(["dark", "light"] as const).map((t) => (
                  <button key={t} onClick={() => set("theme", t)} aria-pressed={prefs.theme === t} className={cx("flex items-center gap-3 rounded-xl border p-4 text-left", prefs.theme === t ? "border-accent neon-ring" : "border-line hover:border-line-strong")}>
                    {t === "dark" ? <Moon className="h-5 w-5 text-accent" /> : <Sun className="h-5 w-5 text-warning" />}
                    <span className="text-sm font-medium capitalize">{t} mode</span>
                    {prefs.theme === t && <Check className="ml-auto h-4 w-4 text-accent" />}
                  </button>
                ))}
              </div>
              <span className="label">Accent color</span>
              <div className="flex flex-wrap gap-3">
                {ACCENTS.map((a) => (
                  <button key={a.id} onClick={() => set("accent", a.id)} aria-pressed={prefs.accent === a.id} aria-label={a.label} title={a.label} className={cx("grid h-12 w-12 place-items-center rounded-xl border-2 transition-transform hover:scale-105", prefs.accent === a.id ? "border-fg" : "border-transparent")} style={{ background: a.color, boxShadow: `0 0 20px -4px ${a.color}` }}>
                    {prefs.accent === a.id && <Check className="h-5 w-5 text-white" />}
                  </button>
                ))}
              </div>
            </Section>
          )}
          {section === "privacy" && (
            <Section title="Privacy" description="Control who sees your profile, activity and status.">
              <Select
                label="Profile visibility"
                value={prefs.privacy.profileVisibility}
                onChange={(e) => setNested("privacy", { profileVisibility: e.target.value as Prefs["privacy"]["profileVisibility"] })}
                options={[
                  { value: "public", label: "Public — anyone signed in" },
                  { value: "friends", label: "Friends only" },
                  { value: "private", label: "Private — only me" },
                ]}
                className="mb-2 sm:max-w-sm"
              />
              <Toggle label="Show my game activity" description="Recently played and favorites on your profile; 'now playing' alerts to friends." checked={prefs.privacy.showActivity} onChange={(v) => setNested("privacy", { showActivity: v })} />
              <Toggle label="Show online status" description="When off you always appear offline." checked={prefs.privacy.showOnlineStatus} onChange={(v) => setNested("privacy", { showOnlineStatus: v })} />
              <Toggle label="Allow friend requests" checked={prefs.privacy.allowFriendRequests} onChange={(v) => setNested("privacy", { allowFriendRequests: v })} />
            </Section>
          )}
          {section === "notifications" && (
            <Section title="Notifications" description="Choose which in-app notifications you receive.">
              {(
                [
                  ["friendRequests", "Friend requests", "New requests and accepted requests"],
                  ["friendActivity", "Friend activity", "Friends starting games or opening lobbies"],
                  ["serverStatus", "Server status changes", "Favorite servers going online/offline"],
                  ["gameUpdates", "Game updates", "Patch notes for games in your library"],
                  ["downloads", "Downloads", "Completed and failed downloads"],
                  ["community", "Community interactions", "Likes and comments on your posts"],
                  ["ai", "AI responses", "When OMEN AI finishes replying while you're in another tab"],
                ] as const
              ).map(([k, label, desc]) => (
                <Toggle key={k} label={label} description={desc} checked={prefs.notifications[k]} onChange={(v) => setNested("notifications", { [k]: v })} />
              ))}
              <div className="mt-2 border-t border-line pt-2">
                <Toggle label="Email me important notifications" description="Requires SMTP to be configured on the server." checked={prefs.notifications.email} onChange={(v) => setNested("notifications", { email: v })} />
              </div>
            </Section>
          )}
          {section === "ai" && (
            <Section title="AI Preferences" description="Defaults for new conversations with OMEN AI.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Default personality"
                  value={prefs.ai.defaultPersona}
                  onChange={(e) => setNested("ai", { defaultPersona: e.target.value as Prefs["ai"]["defaultPersona"] })}
                  options={[
                    { value: "standard", label: "Standard AI" },
                    { value: "gaming", label: "Gaming Expert" },
                    { value: "coding", label: "Coding Assistant" },
                    { value: "creative", label: "Creative Assistant" },
                    { value: "tech", label: "Tech Support" },
                  ]}
                />
                <Select
                  label="Response length"
                  value={prefs.ai.responseLength}
                  onChange={(e) => setNested("ai", { responseLength: e.target.value as Prefs["ai"]["responseLength"] })}
                  options={[
                    { value: "concise", label: "Concise" },
                    { value: "balanced", label: "Balanced" },
                    { value: "detailed", label: "Detailed" },
                  ]}
                />
              </div>
              <p className="mt-4 text-xs text-faint">Conversations are stored in your account and can be deleted at any time from the chat history.</p>
            </Section>
          )}
          {section === "gaming" && <GamingSection prefs={prefs} setNested={setNested} />}
          {section === "language" && (
            <Section title="Language" description="Changes navigation and interface labels. AI replies follow the language you write in.">
              <Select
                value={prefs.language}
                onChange={(e) => set("language", e.target.value as Prefs["language"])}
                options={[
                  { value: "en", label: "English" },
                  { value: "es", label: "Español" },
                  { value: "fr", label: "Français" },
                  { value: "de", label: "Deutsch" },
                ]}
                className="sm:max-w-xs"
                aria-label="Language"
              />
            </Section>
          )}
          {section === "accessibility" && (
            <Section title="Accessibility">
              <Toggle label="Reduce motion" description="Turns off animations and transitions." checked={prefs.reduceMotion} onChange={(v) => set("reduceMotion", v)} />
              <Toggle label="High contrast" description="Stronger borders and brighter secondary text." checked={prefs.highContrast} onChange={(v) => set("highContrast", v)} />
              <div className="py-3">
                <label className="label" htmlFor="fs">
                  Text size — {Math.round(prefs.fontScale * 100)}%
                </label>
                <input id="fs" type="range" min={0.85} max={1.3} step={0.05} value={prefs.fontScale} onChange={(e) => set("fontScale", Number(e.target.value))} className="w-full max-w-sm accent-[var(--accent)]" />
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileSection() {
  const { user, setUser } = useApp();
  const toast = useToast();
  const [f, setF] = useState({ displayName: user.displayName, username: user.username, bio: user.bio });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await api<{ user: typeof user }>("/api/account/profile", { method: "PATCH", body: f });
      setUser(r.user);
      toast("success", "Profile saved");
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function upload(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await api<{ avatarUrl: string }>("/api/account/avatar", { body: fd });
      setUser({ ...user, avatarUrl: r.avatarUrl });
      toast("success", "Profile picture updated");
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function removeAvatar() {
    await api("/api/account/avatar", { method: "DELETE" });
    setUser({ ...user, avatarUrl: null });
  }

  return (
    <Section title="Profile" description="How other players see you.">
      <div className="mb-6 flex items-center gap-5">
        <div className="relative">
          <Avatar src={user.avatarUrl} name={user.displayName} size={88} />
          <button onClick={() => fileRef.current?.click()} className="btn-glow absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full" aria-label="Upload profile picture">
            <Camera className="h-4 w-4 text-white" />
          </button>
        </div>
        <div className="space-y-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
              e.target.value = "";
            }}
          />
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()} loading={uploading}>
              Upload picture
            </Button>
            {user.avatarUrl && (
              <Button size="sm" variant="ghost" onClick={removeAvatar}>
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-faint">PNG, JPEG, WebP or GIF · max 1 MB</p>
        </div>
      </div>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Display name" value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} maxLength={32} required />
          <Input label="Username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} maxLength={20} minLength={3} pattern="[A-Za-z0-9_]+" required />
        </div>
        <Textarea label="Bio" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} maxLength={300} placeholder="Main: Valheim · Ranked grinder · Builds redstone contraptions" />
        <Button type="submit" loading={saving}>
          Save profile
        </Button>
      </form>
    </Section>
  );
}

function AccountSection() {
  const { user, setUser } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const [email, setEmail] = useState({ email: user.email, password: "" });
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [sessions, setSessions] = useState<{ id: string; userAgent: string; createdAt: number; current: boolean }[]>([]);
  const [del, setDel] = useState({ password: "", confirm: "" });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadSessions = () => api<{ sessions: typeof sessions }>("/api/account/sessions").then((r) => setSessions(r.sessions));
  useEffect(() => {
    loadSessions();
  }, []);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {error && <ErrorState message={error} />}
      <Section title="Email" description="Used for sign-in and password recovery.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run("email", async () => {
              await api("/api/account/email", { body: email });
              setUser({ ...user, email: email.email });
              setEmail({ ...email, password: "" });
              toast("success", "Email updated");
            });
          }}
          className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <Input label="Email address" type="email" value={email.email} onChange={(e) => setEmail({ ...email, email: e.target.value })} required />
          <Input label="Current password" type="password" value={email.password} onChange={(e) => setEmail({ ...email, password: e.target.value })} required autoComplete="current-password" />
          <Button type="submit" loading={busy === "email"} disabled={email.email === user.email}>
            Update
          </Button>
        </form>
      </Section>
      <Section title="Password" description="Changing your password signs you out on all other devices.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (pw.next !== pw.confirm) return setError("New passwords don't match.");
            run("pw", async () => {
              await api("/api/account/password", { body: { current: pw.current, next: pw.next } });
              setPw({ current: "", next: "", confirm: "" });
              toast("success", "Password changed");
              loadSessions();
            });
          }}
          className="grid gap-4 sm:grid-cols-3"
        >
          <Input label="Current password" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required autoComplete="current-password" />
          <Input label="New password" type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required minLength={8} autoComplete="new-password" />
          <Input label="Confirm new password" type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required autoComplete="new-password" />
          <div>
            <Button type="submit" loading={busy === "pw"}>
              <KeyRound className="h-4 w-4" /> Change password
            </Button>
          </div>
        </form>
      </Section>
      <Section title="Active sessions" description="Devices currently signed in to your account.">
        <div className="space-y-2">
          {sessions.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
              <Laptop className="h-5 w-5 text-accent" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm">{s.userAgent || "Unknown device"}</div>
                <div className="text-xs text-faint">Signed in {timeAgo(s.createdAt)}</div>
              </div>
              {s.current && <Badge tone="success">This device</Badge>}
            </div>
          ))}
        </div>
        <Button
          variant="secondary"
          className="mt-4"
          disabled={sessions.length < 2}
          loading={busy === "sessions"}
          onClick={() =>
            run("sessions", async () => {
              const r = await api<{ removed: number }>("/api/account/sessions", { method: "DELETE" });
              toast("success", `Signed out ${r.removed} other session(s)`);
              loadSessions();
            })
          }
        >
          Sign out all other sessions
        </Button>
      </Section>
      <Card className="border-danger/30 p-6">
        <h2 className="font-display text-base font-bold tracking-wider text-danger">Delete account</h2>
        <p className="mb-4 text-sm text-muted">Permanently deletes your account, library, servers, conversations, posts and downloads. This cannot be undone.</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!(await confirm({ title: "Delete your account forever?", message: "All of your OMEN data will be erased.", danger: true, confirmLabel: "Delete account" }))) return;
            run("delete", async () => {
              await api("/api/account", { method: "DELETE", body: del });
              router.push("/");
              router.refresh();
            });
          }}
          className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <Input label="Password" type="password" value={del.password} onChange={(e) => setDel({ ...del, password: e.target.value })} required autoComplete="current-password" />
          <Input label='Type "DELETE" to confirm' value={del.confirm} onChange={(e) => setDel({ ...del, confirm: e.target.value })} required />
          <Button type="submit" variant="danger" loading={busy === "delete"} disabled={del.confirm !== "DELETE"}>
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </form>
      </Card>
    </>
  );
}

function GamingSection({ prefs, setNested }: { prefs: Prefs; setNested: <K extends "gaming">(key: K, patch: Partial<Prefs[K]>) => Promise<void> }) {
  const toast = useToast();
  const [url, setUrl] = useState(prefs.gaming.companionUrl);
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<CompanionStatus | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => setToken(getCompanionToken()), []);

  async function test() {
    setTesting(true);
    setCompanionToken(token);
    if (url !== prefs.gaming.companionUrl) await setNested("gaming", { companionUrl: url });
    setStatus(await companionStatus(url));
    setTesting(false);
  }

  const toggleGenre = (g: string) => {
    const cur = prefs.gaming.favoriteGenres;
    setNested("gaming", { favoriteGenres: cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g].slice(0, 12) });
  };

  return (
    <>
      <Section title="Gaming preferences" description="Used to personalize recommendations and the dashboard.">
        <span className="label">Favorite genres</span>
        <div className="mb-4 flex flex-wrap gap-2">
          {ALL_GENRES.map((g) => (
            <button key={g} onClick={() => toggleGenre(g)} aria-pressed={prefs.gaming.favoriteGenres.includes(g)} className={cx("rounded-full border px-3 py-1 text-xs font-medium", prefs.gaming.favoriteGenres.includes(g) ? "border-accent/50 bg-accent/15 text-accent" : "border-line text-muted hover:text-fg")}>
              {g}
            </button>
          ))}
        </div>
        <Toggle label="Auto-refresh server list" description="Re-query your servers every 60 seconds while the Servers page is open." checked={prefs.gaming.autoRefreshServers} onChange={(v) => setNested("gaming", { autoRefreshServers: v })} />
        <Toggle label="Show launch stats" description="Show launch counts and last-played times in your library." checked={prefs.gaming.showPlaytime} onChange={(v) => setNested("gaming", { showPlaytime: v })} />
      </Section>
      <Section title="Desktop companion" description="Required to launch games from executable paths. Browsers can't start desktop programs on their own.">
        <ol className="mb-5 list-decimal space-y-1 pl-5 text-sm text-muted">
          <li>
            On your gaming PC, run <code className="rounded bg-accent/15 px-1.5 font-mono text-xs">npm run companion</code> inside the OMEN AI folder (Node.js 18+).
          </li>
          <li>Copy the pairing token it prints and paste it below.</li>
          <li>Click “Test connection”. The token is stored only in this browser.</li>
        </ol>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Companion URL" value={url} onChange={(e) => setUrl(e.target.value)} />
          <Input label="Pairing token" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste token from the companion" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={test} loading={testing}>
            <Plug className="h-4 w-4" /> Test connection
          </Button>
          {status &&
            (status.ok ? (
              <Badge tone="success">
                <Check className="h-3 w-3" /> Connected · v{status.version} · {status.platform}
              </Badge>
            ) : (
              <span className="text-sm text-danger">{status.reason}</span>
            ))}
          {!status && token && <Button variant="ghost" size="sm" onClick={() => (setCompanionToken(token), toast("success", "Token saved"))}>Save token</Button>}
        </div>
      </Section>
    </>
  );
}
