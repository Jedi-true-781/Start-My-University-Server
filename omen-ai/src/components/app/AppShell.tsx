"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bell,
  Bot,
  ChevronsLeft,
  ChevronsRight,
  Compass,
  Download,
  Gamepad2,
  House,
  Library,
  LogOut,
  Menu,
  MessageSquare,
  Server,
  Settings,
  Shield,
  Swords,
  Users,
  X,
  CheckCheck,
  Trash2,
  UserPlus,
  Activity,
  Sparkles,
  Newspaper,
} from "lucide-react";
import { OmenLogo, OmenMark } from "@/components/Logo";
import { Avatar, Button, cx } from "@/components/ui";
import { useApp } from "./AppContext";
import { api, timeAgo } from "@/lib/client/api";
import type { StringKey } from "@/lib/client/i18n";

const NAV: { href: string; key: StringKey; icon: typeof House }[] = [
  { href: "/app", key: "home", icon: House },
  { href: "/app/ai", key: "ai", icon: Bot },
  { href: "/app/library", key: "library", icon: Library },
  { href: "/app/discover", key: "discover", icon: Compass },
  { href: "/app/multiplayer", key: "multiplayer", icon: Swords },
  { href: "/app/servers", key: "servers", icon: Server },
  { href: "/app/community", key: "community", icon: MessageSquare },
  { href: "/app/friends", key: "friends", icon: Users },
  { href: "/app/downloads", key: "downloads", icon: Download },
  { href: "/app/settings", key: "settings", icon: Settings },
];

const STATUS_LABEL: Record<string, string> = { online: "Online", away: "Away", dnd: "Do not disturb", invisible: "Invisible" };
const STATUS_COLOR: Record<string, string> = { online: "bg-success", away: "bg-warning", dnd: "bg-danger", invisible: "bg-faint" };

const NOTIF_ICON: Record<string, typeof Bell> = {
  friend_request: UserPlus,
  friend_activity: Activity,
  server: Server,
  game_update: Newspaper,
  download: Download,
  community: MessageSquare,
  ai: Sparkles,
  system: Shield,
};

export function AppShell({ children }: { children: ReactNode }) {
  const { user, setUser, prefs, updatePrefs, unread, t } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const collapsed = prefs.sidebarCollapsed;

  useEffect(() => setMobileOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/app" ? pathname === "/app" : pathname.startsWith(href));

  async function logout() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/login");
    router.refresh();
  }

  async function setStatus(status: string) {
    const r = await api<{ user: typeof user }>("/api/account/profile", { method: "PATCH", body: { status } });
    setUser(r.user);
    setStatusOpen(false);
  }

  const items = [...NAV];
  if (user.role === "admin") items.splice(items.length - 1, 0, { href: "/app/moderation", key: "moderation", icon: Shield });

  const sidebar = (mobile: boolean) => (
    <nav aria-label="Main" className="flex h-full flex-col">
      <div className={cx("flex h-16 items-center px-4", collapsed && !mobile ? "justify-center" : "justify-between")}>
        <Link href="/app" aria-label="OMEN AI home">
          {collapsed && !mobile ? <OmenMark size={34} /> : <OmenLogo size={32} />}
        </Link>
        {mobile && (
          <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5" />
          </Button>
        )}
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {items.map(({ href, key, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              title={collapsed && !mobile ? t(key) : undefined}
              aria-current={active ? "page" : undefined}
              className={cx(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                collapsed && !mobile && "justify-center px-0",
                active ? "bg-accent/14 text-fg" : "text-muted hover:bg-surface-hover hover:text-fg",
              )}
            >
              {active && <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-accent shadow-[0_0_12px_var(--accent)]" />}
              <Icon className={cx("h-[18px] w-[18px] shrink-0 transition-colors", active ? "text-accent" : "group-hover:text-accent")} />
              {(!collapsed || mobile) && <span className="truncate">{t(key)}</span>}
              {key === "ai" && (!collapsed || mobile) && (
                <span className="ml-auto rounded-md bg-accent/20 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-accent">AI</span>
              )}
            </Link>
          );
        })}
      </div>
      {!mobile && (
        <div className="px-3 pb-2">
          <button
            onClick={() => updatePrefs({ sidebarCollapsed: !collapsed })}
            className={cx("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs text-faint hover:bg-surface-hover hover:text-fg", collapsed && "justify-center px-0")}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            {!collapsed && t("collapse")}
          </button>
        </div>
      )}
      {/* Profile */}
      <div className="relative border-t border-line p-3">
        <div className={cx("flex items-center gap-3", collapsed && !mobile && "flex-col")}>
          <button onClick={() => setStatusOpen((o) => !o)} className="relative" aria-label="Change online status">
            <Avatar src={user.avatarUrl} name={user.displayName} size={38} />
            <span className={cx("absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ring-[var(--bg-2)]", STATUS_COLOR[user.status] || "bg-success")} />
          </button>
          {(!collapsed || mobile) && (
            <Link href={`/app/u/${user.username}`} className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-fg">{user.displayName}</div>
              <div className="truncate text-xs text-muted">
                @{user.username} · {STATUS_LABEL[user.status] || "Online"}
              </div>
            </Link>
          )}
          <Button variant="ghost" size="icon" onClick={logout} aria-label={t("signOut")} title={t("signOut")}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
        {statusOpen && (
          <div className="glass absolute bottom-full left-3 z-50 mb-2 w-52 rounded-xl bg-surface-solid/95 p-1.5 animate-fade-up">
            {Object.entries(STATUS_LABEL).map(([k, label]) => (
              <button key={k} onClick={() => setStatus(k)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-surface-hover">
                <span className={cx("h-2.5 w-2.5 rounded-full", STATUS_COLOR[k])} /> {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </nav>
  );

  return (
    <div className="omen-backdrop min-h-dvh">
      <div className="omen-grid pointer-events-none fixed inset-0" />
      {/* Desktop sidebar */}
      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-40 hidden border-r border-line bg-bg-2/80 backdrop-blur-xl transition-[width] duration-300 lg:block",
          collapsed ? "w-[76px]" : "w-64",
        )}
      >
        {sidebar(false)}
      </aside>
      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-line bg-bg-2 animate-fade-up">{sidebar(true)}</aside>
        </div>
      )}

      <div className={cx("relative transition-[padding] duration-300", collapsed ? "lg:pl-[76px]" : "lg:pl-64")}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-bg/70 px-4 backdrop-blur-xl sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="lg:hidden">
            <OmenLogo size={26} />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/app/ai" className="hidden sm:block">
              <Button variant="secondary" size="sm">
                <Bot className="h-4 w-4 text-accent" /> Ask OMEN
              </Button>
            </Link>
            <Link href="/app/library" className="hidden sm:block">
              <Button variant="ghost" size="icon" aria-label="Game library">
                <Gamepad2 className="h-4 w-4" />
              </Button>
            </Link>
            <div className="relative">
              <Button variant="ghost" size="icon" onClick={() => setNotifOpen((o) => !o)} aria-label={`${t("notifications")} (${unread} unread)`}>
                <Bell className="h-[18px] w-[18px]" />
                {unread > 0 && (
                  <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </Button>
              {notifOpen && <NotificationPanel onClose={() => setNotifOpen(false)} />}
            </div>
          </div>
        </header>
        <main key={pathname} className="relative mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 animate-fade-up">
          {children}
        </main>
      </div>
    </div>
  );
}

function NotificationPanel({ onClose }: { onClose: () => void }) {
  const { notifications, markRead, clearNotifications, t } = useApp();
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    setTimeout(() => document.addEventListener("click", h));
    return () => document.removeEventListener("click", h);
  }, [onClose]);
  return (
    <div ref={ref} className="glass absolute right-0 top-12 z-50 w-[min(92vw,400px)] rounded-2xl bg-surface-solid/95 animate-fade-up">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="font-display text-sm font-bold tracking-wider">{t("notifications")}</h2>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => markRead()} disabled={!notifications.some((n) => !n.read)}>
            <CheckCheck className="h-3.5 w-3.5" /> {t("markAllRead")}
          </Button>
          <Button variant="ghost" size="icon" onClick={clearNotifications} disabled={!notifications.length} aria-label="Clear all">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      <div className="max-h-[60vh] overflow-y-auto p-2">
        {notifications.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted">
            <Bell className="mx-auto mb-2 h-6 w-6 text-faint" />
            {t("noNotifications")}
          </div>
        ) : (
          notifications.map((n) => {
            const Icon = NOTIF_ICON[n.type] || Bell;
            return (
              <button
                key={n.id}
                onClick={() => {
                  if (!n.read) markRead([n.id]);
                  if (n.link) router.push(n.link);
                  onClose();
                }}
                className={cx("flex w-full gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-hover", !n.read && "bg-accent/6")}
              >
                <span className={cx("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg", n.read ? "bg-surface-hover text-muted" : "bg-accent/15 text-accent")}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-fg">{n.title}</span>
                  {n.body && <span className="block truncate text-xs text-muted">{n.body}</span>}
                  <span className="text-[11px] text-faint">{timeAgo(n.created_at)}</span>
                </span>
                {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent" />}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
