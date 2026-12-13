import Link from "next/link";
import {
  Bot,
  Compass,
  Download,
  Gamepad2,
  MessageSquare,
  Server,
  Shield,
  Sparkles,
  Swords,
  Users,
  Zap,
  Code2,
  Wrench,
  Palette,
  ArrowRight,
  Signal,
  Lock,
} from "lucide-react";
import { OmenLogo, OmenMark } from "@/components/Logo";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const FEATURES = [
  { icon: Bot, title: "OMEN AI Assistant", text: "A real AI model with five personalities — from gaming coach to coding partner — with file & image uploads, markdown and code blocks." },
  { icon: Gamepad2, title: "Unified Game Library", text: "Every game in one place. Collections, favorites, install status and one-click launch through Steam, URLs or the desktop companion." },
  { icon: Server, title: "Server Browser", text: "Add any server by address. Live player counts, MOTD, version and ping via native Minecraft Java, Bedrock and Source protocols." },
  { icon: Compass, title: "Discover Games", text: "A curated catalog plus live Steam top sellers and new releases, with details, screenshots and Metacritic scores where available." },
  { icon: Users, title: "Friends & Presence", text: "Friend requests, real-time online status and activity, public profiles with privacy controls you actually own." },
  { icon: MessageSquare, title: "Community", text: "Posts, comments, likes, gaming groups and moderation tools — with reporting built in from day one." },
  { icon: Swords, title: "Multiplayer Lobbies", text: "Open a looking-for-group lobby, invite friends and share the server address in one tap." },
  { icon: Download, title: "Download Manager", text: "Real server-side downloads with live speed, ETA, pause and resume over HTTP range requests." },
];

const PERSONAS = [
  { icon: Sparkles, name: "Standard AI" },
  { icon: Gamepad2, name: "Gaming Expert" },
  { icon: Code2, name: "Coding Assistant" },
  { icon: Palette, name: "Creative Assistant" },
  { icon: Wrench, name: "Tech Support" },
];

export default async function Landing() {
  const user = await getCurrentUser();
  return (
    <div className="omen-backdrop relative min-h-dvh overflow-hidden">
      <div className="omen-grid pointer-events-none absolute inset-0" />

      {/* Nav */}
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <OmenLogo size={36} />
        <nav className="flex items-center gap-2 sm:gap-3">
          <a href="#features" className="hidden px-3 text-sm text-muted hover:text-fg sm:block">
            Features
          </a>
          <a href="#ai" className="hidden px-3 text-sm text-muted hover:text-fg sm:block">
            AI
          </a>
          {user ? (
            <Link href="/app" className="btn-glow inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white">
              Open dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link href="/login" className="inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold text-fg hover:bg-surface-hover">
                Sign in
              </Link>
              <Link href="/signup" className="btn-glow inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold text-white">
                Get started
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-7xl px-5 pb-20 pt-10 text-center sm:px-8 sm:pt-16">
        <div className="relative mx-auto mb-8 grid h-36 w-36 place-items-center">
          <div className="absolute inset-0 rounded-full bg-accent/30 blur-3xl animate-pulse-glow" />
          <div className="absolute inset-2 rounded-full border border-accent/30 animate-spin-slow" style={{ borderStyle: "dashed" }} />
          <OmenMark size={110} className="relative" />
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
          <Zap className="h-3.5 w-3.5" /> AI × Gaming platform
        </span>
        <h1 className="mx-auto mt-6 max-w-4xl font-display text-4xl font-black leading-tight tracking-wide sm:text-6xl">
          Your Intelligence.
          <br />
          <span className="text-gradient">Your Games. Your World.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base text-muted sm:text-lg">
          OMEN AI brings an advanced AI assistant, your game library, a live multiplayer server browser and your gaming community together in one
          premium command center.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href={user ? "/app" : "/signup"} className="btn-glow inline-flex h-12 items-center gap-2 rounded-xl px-7 font-semibold text-white">
            {user ? "Enter OMEN" : "Create free account"} <ArrowRight className="h-4 w-4" />
          </Link>
          <a href="#features" className="inline-flex h-12 items-center rounded-xl border border-line-strong px-7 font-semibold text-fg hover:bg-surface-hover">
            Explore features
          </a>
        </div>

        {/* Product preview */}
        <div className="glass relative mx-auto mt-16 max-w-5xl overflow-hidden rounded-3xl text-left">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <span className="h-3 w-3 rounded-full bg-danger/80" />
            <span className="h-3 w-3 rounded-full bg-warning/80" />
            <span className="h-3 w-3 rounded-full bg-success/80" />
            <span className="ml-3 text-xs text-faint">omen.ai / dashboard</span>
          </div>
          <div className="grid gap-4 p-4 sm:grid-cols-[180px_1fr] sm:p-6">
            <div className="hidden space-y-1.5 sm:block">
              {["Home", "OMEN AI", "Game Library", "Discover", "Servers", "Community", "Friends"].map((l, i) => (
                <div key={l} className={`rounded-lg px-3 py-2 text-xs ${i === 0 ? "bg-accent/15 text-fg" : "text-muted"}`}>
                  {l}
                </div>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-line bg-black/20 p-4 md:col-span-2">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted">
                  <Bot className="h-4 w-4 text-accent" /> OMEN AI · Gaming Expert
                </div>
                <div className="space-y-2 text-sm">
                  <div className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-accent/20 px-3 py-2">Best early-game Valheim tips?</div>
                  <div className="w-fit max-w-[90%] rounded-2xl rounded-bl-sm border border-line bg-surface px-3 py-2 text-muted">
                    1. Build a bed + workbench near the spawn stones. 2. Get a Flint Spear before the first boss…
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-line bg-black/20 p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted">
                  <Server className="h-4 w-4 text-accent-2" /> Servers
                </div>
                {[
                  ["mc.example.net", "128/500", "24ms"],
                  ["play.survival.gg", "41/100", "57ms"],
                  ["cs2.frag.zone", "9/10", "33ms"],
                ].map(([n, p, ping]) => (
                  <div key={n} className="flex items-center justify-between border-b border-line py-1.5 text-xs last:border-0">
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="h-1.5 w-1.5 rounded-full bg-success" /> {n}
                    </span>
                    <span className="text-faint">
                      {p} · <Signal className="inline h-3 w-3" /> {ping}
                    </span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-3 md:col-span-3">
                {["from-purple-600 to-blue-600", "from-blue-600 to-cyan-500", "from-red-600 to-purple-700", "from-emerald-600 to-blue-700"].map((g, i) => (
                  <div key={i} className={`aspect-[3/4] rounded-xl bg-gradient-to-br ${g} opacity-80`} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative z-10 mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <h2 className="text-center font-display text-2xl font-bold tracking-wider sm:text-3xl">
          Everything a gamer needs. <span className="text-gradient">One platform.</span>
        </h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="glass glass-hover rounded-2xl p-5">
              <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-accent/12 text-accent neon-ring">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* AI */}
      <section id="ai" className="relative z-10 mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="glass grid items-center gap-10 rounded-3xl p-8 sm:p-12 lg:grid-cols-2">
          <div>
            <span className="text-xs font-bold tracking-[0.25em] text-accent">OMEN AI</span>
            <h2 className="mt-3 font-display text-2xl font-bold tracking-wider sm:text-3xl">An assistant that speaks gamer — and everything else.</h2>
            <p className="mt-4 text-muted">
              Homework help, code generation, game recommendations, troubleshooting crashes, creative worldbuilding. Responses stream in real time, and
              every conversation is saved to your account.
            </p>
            <ul className="mt-6 space-y-2 text-sm text-muted">
              <li className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-accent" /> API keys stay on the server — never in your browser.
              </li>
              <li className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-accent" /> Rate-limited, validated and sanitized end to end.
              </li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {PERSONAS.map(({ icon: Icon, name }) => (
              <div key={name} className="rounded-2xl border border-line bg-black/20 p-4 text-center">
                <Icon className="mx-auto h-6 w-6 text-accent" />
                <div className="mt-2 text-xs font-semibold">{name}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-faint sm:flex-row sm:px-8">
          <OmenLogo size={26} />
          <p>Native game launching requires the OMEN desktop companion. Game names and artwork belong to their respective owners.</p>
        </div>
      </footer>
    </div>
  );
}
