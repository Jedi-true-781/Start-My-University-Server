"use client";

import Link from "next/link";
import { use, useState } from "react";
import { Ban, Calendar, Check, Clock, Flag, Gamepad2, Heart, Lock, Pencil, UserMinus, UserPlus, Users } from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, Skeleton, useLoad, useToast } from "@/components/ui";
import { GameCover } from "@/components/GameCover";
import { PostCard, ReportDialog, type Post } from "@/components/PostCard";
import { api, timeAgo } from "@/lib/client/api";
import type { PublicUser } from "@/lib/client/types";

type Profile = PublicUser & {
  bio: string;
  createdAt: number;
  private: boolean;
  friendCount?: number;
  recentlyPlayed?: { title: string; coverUrl: string; lastPlayed: number; catalogSlug: string | null }[];
  favoriteGames?: { title: string; coverUrl: string; catalogSlug: string | null }[];
  activityHidden?: boolean;
};
type Data = { profile: Profile; posts?: Post[]; relation: "none" | "friends" | "incoming" | "outgoing" | "blocked"; friendshipId: string | null };

export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const { user } = useApp();
  const toast = useToast();
  const { data, setData, error, loading, reload } = useLoad(() => api<Data>(`/api/users/${encodeURIComponent(username)}`), [username]);
  const [report, setReport] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading) return <Skeleton className="h-80" />;
  if (error || !data) return <ErrorState message={error || "User not found"} onRetry={reload} />;
  const p = data.profile;
  const me = p.id === user.id;

  async function friendAction(action: "add" | "accept" | "cancel" | "remove" | "block" | "unblock") {
    setBusy(true);
    try {
      if (action === "add") await api("/api/friends", { body: { username: p.username } });
      else if (action === "block") await api(`/api/friends/${data!.friendshipId || p.id}`, { method: "PATCH", body: { action } });
      else await api(`/api/friends/${data!.friendshipId}`, { method: "PATCH", body: { action } });
      await reload(true);
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Card className="relative mb-6 overflow-hidden">
        <div className="h-36 bg-gradient-to-r from-accent/40 via-accent-2/30 to-danger/20" />
        <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end">
          <div className="-mt-14 rounded-full ring-4 ring-[var(--bg)]">
            <Avatar src={p.avatarUrl} name={p.displayName} size={112} online={p.online} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold tracking-wider">{p.displayName}</h1>
              {p.role === "admin" && <Badge tone="accent">Moderator</Badge>}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              <span>@{p.username}</span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> Joined {new Date(p.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}
              </span>
              {p.friendCount !== undefined && (
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> {p.friendCount} friends
                </span>
              )}
              <span className={p.online ? "text-success" : ""}>{p.online ? "● Online" : "Offline"}</span>
            </div>
          </div>
          <div className="flex gap-2">
            {me ? (
              <Link href="/app/settings">
                <Button variant="secondary">
                  <Pencil className="h-4 w-4" /> Edit profile
                </Button>
              </Link>
            ) : (
              <>
                {data.relation === "none" && (
                  <Button onClick={() => friendAction("add")} loading={busy}>
                    <UserPlus className="h-4 w-4" /> Add friend
                  </Button>
                )}
                {data.relation === "incoming" && (
                  <Button onClick={() => friendAction("accept")} loading={busy}>
                    <Check className="h-4 w-4" /> Accept request
                  </Button>
                )}
                {data.relation === "outgoing" && (
                  <Button variant="secondary" onClick={() => friendAction("cancel")} loading={busy}>
                    <Clock className="h-4 w-4" /> Request sent
                  </Button>
                )}
                {data.relation === "friends" && (
                  <Button variant="secondary" onClick={() => friendAction("remove")} loading={busy}>
                    <UserMinus className="h-4 w-4" /> Unfriend
                  </Button>
                )}
                {data.relation === "blocked" ? (
                  <Button variant="secondary" onClick={() => friendAction("unblock")}>
                    Unblock
                  </Button>
                ) : (
                  <Button variant="ghost" size="icon" onClick={() => friendAction("block")} aria-label="Block user" title="Block">
                    <Ban className="h-4 w-4" />
                  </Button>
                )}
                <Button variant="ghost" size="icon" onClick={() => setReport(true)} aria-label="Report user" title="Report">
                  <Flag className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>
        {p.bio && <p className="whitespace-pre-wrap px-6 pb-6 text-sm text-muted">{p.bio}</p>}
      </Card>

      {p.private ? (
        <EmptyState icon={<Lock className="h-6 w-6" />} title="This profile is private" description="Only friends (or nobody) can see this player's activity, depending on their privacy settings." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            <h2 className="font-display text-sm font-bold tracking-widest text-faint">POSTS</h2>
            {data.posts?.length ? (
              data.posts.map((post) => (
                <PostCard key={post.id} post={post} onChange={(np) => setData((d) => d && { ...d, posts: d.posts?.map((x) => (x.id === np.id ? np : x)) })} onDelete={(id) => setData((d) => d && { ...d, posts: d.posts?.filter((x) => x.id !== id) })} />
              ))
            ) : (
              <p className="text-sm text-muted">No posts yet.</p>
            )}
          </div>
          <div className="space-y-4">
            <Card className="p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Gamepad2 className="h-4 w-4 text-accent" /> Recently played
              </h3>
              {p.activityHidden ? (
                <p className="text-xs text-muted">This player keeps their activity private.</p>
              ) : p.recentlyPlayed?.length ? (
                <div className="space-y-2">
                  {p.recentlyPlayed.map((g, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <GameCover src={g.coverUrl} title={g.title} className="w-20 shrink-0 rounded-md" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{g.title}</div>
                        <div className="text-xs text-faint">{timeAgo(g.lastPlayed)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted">Nothing played yet.</p>
              )}
            </Card>
            <Card className="p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Heart className="h-4 w-4 text-danger" /> Favorite games
              </h3>
              {p.favoriteGames?.length ? (
                <div className="grid grid-cols-2 gap-2">
                  {p.favoriteGames.map((g, i) => (
                    <div key={i} className="overflow-hidden rounded-lg border border-line">
                      <GameCover src={g.coverUrl} title={g.title} />
                      <div className="truncate px-2 py-1 text-xs">{g.title}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted">{p.activityHidden ? "Hidden." : "No favorites yet."}</p>
              )}
            </Card>
          </div>
        </div>
      )}
      <ReportDialog target={report ? { type: "user", id: p.id } : null} onClose={() => setReport(false)} />
    </div>
  );
}
