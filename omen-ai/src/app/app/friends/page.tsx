"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Ban, Check, Search, UserMinus, UserPlus, Users, X, Clock } from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { Avatar, Button, Card, EmptyState, ErrorState, PageHeader, Skeleton, Tabs, useConfirm, useLoad, useToast } from "@/components/ui";
import { api, timeAgo } from "@/lib/client/api";
import type { PublicUser } from "@/lib/client/types";

type Entry = { friendshipId: string; since: number; user: PublicUser };
type Data = { friends: Entry[]; incoming: Entry[]; outgoing: Entry[]; blocked: Entry[] };

const STATUS_TEXT: Record<string, string> = { online: "Online", away: "Away", dnd: "Do not disturb", offline: "Offline" };

export default function FriendsPage() {
  const { on } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const data = useLoad(() => api<Data>("/api/friends"));
  const [tab, setTab] = useState<"friends" | "pending" | "blocked" | "add">("friends");
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PublicUser[] | null>(null);
  const [username, setUsername] = useState("");
  const [sending, setSending] = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => on("friends", () => data.reload(true)), [on, data.reload]);
  useEffect(
    () =>
      on("presence", (p) => {
        const { userId, online, status } = p as { userId: string; online: boolean; status: string };
        data.setData((cur) => cur && { ...cur, friends: cur.friends.map((f) => (f.user.id === userId ? { ...f, user: { ...f.user, online, status } } : f)) });
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [on, data.setData],
  );

  useEffect(() => {
    if (q.trim().length < 2) return setResults(null);
    const t = setTimeout(() => api<{ users: PublicUser[] }>(`/api/users?q=${encodeURIComponent(q)}`).then((r) => setResults(r.users)), 250);
    return () => clearTimeout(t);
  }, [q]);

  async function request(name: string) {
    setSending(true);
    try {
      const r = await api<{ status: string }>("/api/friends", { body: { username: name } });
      toast("success", r.status === "accepted" ? `You and @${name} are now friends!` : `Friend request sent to @${name}`);
      setUsername("");
      data.reload(true);
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setSending(false);
    }
  }

  async function act(id: string, action: string, msg?: string) {
    if (action === "remove" && !(await confirm({ title: "Remove friend?", message: "You can send a new request later.", danger: true, confirmLabel: "Remove" }))) return;
    if (action === "block" && !(await confirm({ title: "Block user?", message: "They won't be able to send you requests, and you won't see each other's posts.", danger: true, confirmLabel: "Block" }))) return;
    try {
      await api(`/api/friends/${id}`, { method: "PATCH", body: { action } });
      if (msg) toast("success", msg);
      data.reload(true);
    } catch (e) {
      toast("error", (e as Error).message);
    }
  }

  const d = data.data;
  const online = d?.friends.filter((f) => f.user.online) || [];
  const offline = d?.friends.filter((f) => !f.user.online) || [];

  const Row = ({ e, children }: { e: Entry; children: React.ReactNode }) => (
    <div className="flex items-center gap-3 rounded-xl p-3 hover:bg-surface-hover">
      <Link href={`/app/u/${e.user.username}`}>
        <Avatar src={e.user.avatarUrl} name={e.user.displayName} size={44} online={e.user.online} />
      </Link>
      <Link href={`/app/u/${e.user.username}`} className="min-w-0 flex-1">
        <div className="truncate font-semibold">{e.user.displayName}</div>
        <div className="truncate text-xs text-muted">
          @{e.user.username} · {STATUS_TEXT[e.user.status] || "Offline"}
        </div>
      </Link>
      <div className="flex gap-1">{children}</div>
    </div>
  );

  return (
    <div>
      <PageHeader title="Friends" subtitle={`${d?.friends.length ?? 0} friends · ${online.length} online`} icon={<Users className="h-5 w-5" />} />
      <Tabs
        className="mb-5 w-fit"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "friends", label: "All friends", count: d?.friends.length },
          { id: "pending", label: "Pending", count: (d?.incoming.length || 0) + (d?.outgoing.length || 0) },
          { id: "blocked", label: "Blocked", count: d?.blocked.length },
          { id: "add", label: "Add friend" },
        ]}
      />
      {data.error && <ErrorState message={data.error} onRetry={() => data.reload()} />}
      {data.loading ? (
        <Skeleton className="h-64" />
      ) : tab === "friends" ? (
        d?.friends.length ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {[
              ["Online", online],
              ["Offline", offline],
            ].map(([label, list]) => (
              <Card key={label as string} className="p-3">
                <h2 className="px-3 py-2 text-xs font-bold uppercase tracking-widest text-faint">
                  {label as string} — {(list as Entry[]).length}
                </h2>
                {(list as Entry[]).length === 0 && <p className="px-3 pb-3 text-sm text-muted">Nobody here.</p>}
                {(list as Entry[]).map((e) => (
                  <Row key={e.friendshipId} e={e}>
                    <Button size="icon" variant="ghost" onClick={() => act(e.friendshipId, "remove", "Friend removed")} aria-label="Remove friend">
                      <UserMinus className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => act(e.friendshipId, "block", "User blocked")} aria-label="Block">
                      <Ban className="h-4 w-4" />
                    </Button>
                  </Row>
                ))}
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState icon={<Users className="h-6 w-6" />} title="No friends yet" description="Find players by username and send a friend request." action={<Button onClick={() => setTab("add")}><UserPlus className="h-4 w-4" /> Add friend</Button>} />
        )
      ) : tab === "pending" ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-3">
            <h2 className="px-3 py-2 text-xs font-bold uppercase tracking-widest text-faint">Incoming — {d?.incoming.length}</h2>
            {!d?.incoming.length && <p className="px-3 pb-3 text-sm text-muted">No incoming requests.</p>}
            {d?.incoming.map((e) => (
              <Row key={e.friendshipId} e={e}>
                <Button size="sm" onClick={() => act(e.friendshipId, "accept", `You're now friends with ${e.user.displayName}`)}>
                  <Check className="h-3.5 w-3.5" /> Accept
                </Button>
                <Button size="icon" variant="ghost" onClick={() => act(e.friendshipId, "decline")} aria-label="Decline">
                  <X className="h-4 w-4" />
                </Button>
              </Row>
            ))}
          </Card>
          <Card className="p-3">
            <h2 className="px-3 py-2 text-xs font-bold uppercase tracking-widest text-faint">Sent — {d?.outgoing.length}</h2>
            {!d?.outgoing.length && <p className="px-3 pb-3 text-sm text-muted">No pending sent requests.</p>}
            {d?.outgoing.map((e) => (
              <Row key={e.friendshipId} e={e}>
                <span className="mr-2 flex items-center gap-1 text-xs text-faint">
                  <Clock className="h-3 w-3" /> {timeAgo(e.since)}
                </span>
                <Button size="sm" variant="ghost" onClick={() => act(e.friendshipId, "cancel", "Request cancelled")}>
                  Cancel
                </Button>
              </Row>
            ))}
          </Card>
        </div>
      ) : tab === "blocked" ? (
        <Card className="p-3">
          {!d?.blocked.length && <p className="p-3 text-sm text-muted">You haven&apos;t blocked anyone.</p>}
          {d?.blocked.map((e) => (
            <Row key={e.friendshipId} e={e}>
              <Button size="sm" variant="secondary" onClick={() => act(e.friendshipId, "unblock", "User unblocked")}>
                Unblock
              </Button>
            </Row>
          ))}
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="font-semibold">Add by username</h2>
            <p className="mb-4 text-sm text-muted">Usernames are case-insensitive.</p>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                request(username.trim().replace(/^@/, ""));
              }}
              className="flex gap-2"
            >
              <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="@username" className="field" aria-label="Username" required />
              <Button type="submit" loading={sending}>
                <UserPlus className="h-4 w-4" /> Send
              </Button>
            </form>
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Find players</h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" className="field pl-9" aria-label="Search players" />
            </div>
            <div className="mt-3 space-y-1">
              {results?.length === 0 && <p className="text-sm text-muted">No players found.</p>}
              {results?.map((u) => (
                <div key={u.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-surface-hover">
                  <Avatar src={u.avatarUrl} name={u.displayName} size={36} online={u.online} />
                  <Link href={`/app/u/${u.username}`} className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{u.displayName}</div>
                    <div className="text-xs text-muted">@{u.username}</div>
                  </Link>
                  <Button size="sm" variant="secondary" onClick={() => request(u.username)}>
                    <UserPlus className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
