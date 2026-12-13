"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Gamepad2, MessageSquare, Plus, RefreshCw, Users, Send, Trash2 } from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, Input, Modal, PageHeader, Skeleton, Tabs, Textarea, cx, useConfirm, useLoad, useToast } from "@/components/ui";
import { PostCard, type Post } from "@/components/PostCard";
import { api } from "@/lib/client/api";

type Group = { id: string; name: string; slug: string; description: string; game: string; members: number; joined: boolean; owned: boolean };

export default function CommunityPage() {
  const { user, on } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState<"feed" | "groups">("feed");
  const [groupFilter, setGroupFilter] = useState<Group | null>(null);
  const posts = useLoad(() => api<{ posts: Post[] }>(`/api/posts${groupFilter ? `?groupId=${groupFilter.id}` : ""}`).then((r) => r.posts), [groupFilter?.id]);
  const groups = useLoad(() => api<{ groups: Group[] }>("/api/groups").then((r) => r.groups));
  const [content, setContent] = useState("");
  const [gameTag, setGameTag] = useState("");
  const [postGroup, setPostGroup] = useState("");
  const [posting, setPosting] = useState(false);
  const [newPosts, setNewPosts] = useState(0);
  const [creating, setCreating] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [exhausted, setExhausted] = useState(false);

  useEffect(() => on("community", () => setNewPosts((n) => n + 1)), [on]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setPosting(true);
    try {
      const r = await api<{ post: Post }>("/api/posts", { body: { content, gameTag, groupId: postGroup || groupFilter?.id || null } });
      posts.setData((cur) => [r.post, ...(cur || [])]);
      setContent("");
      setGameTag("");
      setNewPosts((n) => Math.max(0, n - 1));
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setPosting(false);
    }
  }

  async function loadMore() {
    const last = posts.data?.[posts.data.length - 1];
    if (!last) return;
    setLoadingMore(true);
    const r = await api<{ posts: Post[] }>(`/api/posts?before=${last.createdAt}${groupFilter ? `&groupId=${groupFilter.id}` : ""}`);
    posts.setData((cur) => [...(cur || []), ...r.posts]);
    if (r.posts.length < 30) setExhausted(true);
    setLoadingMore(false);
  }

  async function toggleJoin(g: Group) {
    try {
      await api(`/api/groups/${g.id}/join`, { method: g.joined ? "DELETE" : "POST" });
      groups.setData((cur) => cur?.map((x) => (x.id === g.id ? { ...x, joined: !g.joined, members: x.members + (g.joined ? -1 : 1) } : x)) || cur);
    } catch (e) {
      toast("error", (e as Error).message);
    }
  }

  async function deleteGroup(g: Group) {
    if (!(await confirm({ title: `Delete ${g.name}?`, message: "All posts in this group will be removed.", danger: true, confirmLabel: "Delete group" }))) return;
    await api(`/api/groups/${g.id}`, { method: "DELETE" });
    groups.reload(true);
  }

  const joinedGroups = (groups.data || []).filter((g) => g.joined);

  return (
    <div>
      <PageHeader
        title={groupFilter ? groupFilter.name : "Community"}
        subtitle={groupFilter ? groupFilter.description || `${groupFilter.members} members` : "Share clips, wins, questions and find your squad"}
        icon={<MessageSquare className="h-5 w-5" />}
        actions={
          groupFilter ? (
            <Button variant="secondary" onClick={() => setGroupFilter(null)}>
              Back to all posts
            </Button>
          ) : (
            <Tabs value={tab} onChange={setTab} tabs={[{ id: "feed", label: "Feed" }, { id: "groups", label: "Groups", count: groups.data?.length }]} />
          )
        }
      />

      {tab === "feed" || groupFilter ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <div className="space-y-4">
            <Card className="p-4">
              <form onSubmit={submit} className="flex gap-3">
                <Avatar src={user.avatarUrl} name={user.displayName} size={40} />
                <div className="flex-1 space-y-2">
                  <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="What are you playing? Share a tip, a win or a question…" maxLength={2000} rows={3} className="field resize-none" aria-label="New post" />
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Gamepad2 className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                      <input value={gameTag} onChange={(e) => setGameTag(e.target.value)} placeholder="Game tag" maxLength={60} className="field h-8 w-40 pl-8 text-xs" aria-label="Game tag" />
                    </div>
                    {!groupFilter && joinedGroups.length > 0 && (
                      <select value={postGroup} onChange={(e) => setPostGroup(e.target.value)} className="field h-8 w-44 py-0 text-xs" aria-label="Post to group">
                        <option value="">Public feed</option>
                        {joinedGroups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <span className="ml-auto text-[11px] text-faint">{content.length}/2000</span>
                    <Button type="submit" size="sm" loading={posting} disabled={!content.trim()}>
                      <Send className="h-3.5 w-3.5" /> Post
                    </Button>
                  </div>
                </div>
              </form>
            </Card>

            {newPosts > 0 && (
              <button onClick={() => (setNewPosts(0), posts.reload(true))} className="glass flex w-full items-center justify-center gap-2 rounded-xl py-2 text-sm text-accent animate-fade-up">
                <RefreshCw className="h-4 w-4" /> {newPosts} new post{newPosts > 1 ? "s" : ""} — show
              </button>
            )}

            {posts.error && <ErrorState message={posts.error} onRetry={() => posts.reload()} />}
            {posts.loading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40" />)
            ) : !posts.data?.length ? (
              <EmptyState icon={<MessageSquare className="h-6 w-6" />} title="No posts yet" description="Be the first to start the conversation." />
            ) : (
              <>
                {posts.data.map((p) => (
                  <PostCard key={p.id} post={p} onChange={(np) => posts.setData((cur) => cur?.map((x) => (x.id === np.id ? np : x)) || cur)} onDelete={(id) => posts.setData((cur) => cur?.filter((x) => x.id !== id) || cur)} />
                ))}
                {posts.data.length >= 30 && !exhausted && (
                  <Button variant="secondary" className="w-full" onClick={loadMore} loading={loadingMore}>
                    Load more
                  </Button>
                )}
              </>
            )}
          </div>
          <div className="space-y-4">
            <Card className="p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Users className="h-4 w-4 text-accent" /> Your groups
              </h3>
              {joinedGroups.length ? (
                <div className="space-y-1">
                  {joinedGroups.map((g) => (
                    <button key={g.id} onClick={() => setGroupFilter(g)} className={cx("flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-surface-hover", groupFilter?.id === g.id && "bg-accent/14")}>
                      <span className="truncate">{g.name}</span>
                      <span className="text-xs text-faint">{g.members}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted">Join groups to post with people who play what you play.</p>
              )}
              <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={() => setTab("groups")}>
                Browse groups
              </Button>
            </Card>
            <Card className="p-5 text-xs text-muted">
              <h3 className="mb-2 text-sm font-semibold text-fg">Community guidelines</h3>
              Be respectful. No harassment, hate, cheating services, scams or NSFW content. Use the report option on any post or comment — moderators review every report.
            </Card>
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-4 flex justify-end">
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> Create group
            </Button>
          </div>
          {groups.loading ? (
            <Skeleton className="h-40" />
          ) : !groups.data?.length ? (
            <EmptyState icon={<Users className="h-6 w-6" />} title="No groups yet" description="Create the first gaming group — for a game, a clan, or your friends." action={<Button onClick={() => setCreating(true)}>Create group</Button>} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {groups.data.map((g) => (
                <Card key={g.id} hover className="flex flex-col p-5">
                  <div className="flex items-start gap-3">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent/40 to-accent-2/30 font-display text-lg font-bold">{g.name[0]}</div>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">{g.name}</h3>
                      <div className="flex flex-wrap gap-1.5 text-xs text-faint">
                        {g.members} member{g.members === 1 ? "" : "s"}
                        {g.game && <Badge tone="blue">{g.game}</Badge>}
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-3 flex-1 text-sm text-muted">{g.description || "No description."}</p>
                  <div className="mt-4 flex gap-2">
                    <Button size="sm" variant="secondary" className="flex-1" onClick={() => setGroupFilter(g)}>
                      View posts
                    </Button>
                    {g.owned ? (
                      <Button size="sm" variant="ghost" onClick={() => deleteGroup(g)} aria-label="Delete group">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button size="sm" variant={g.joined ? "ghost" : "primary"} onClick={() => toggleJoin(g)}>
                        {g.joined ? "Leave" : "Join"}
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
      <CreateGroup open={creating} onClose={() => setCreating(false)} onCreated={() => (setCreating(false), groups.reload(true))} />
    </div>
  );
}

function CreateGroup({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ name: "", description: "", game: "" });
  const [loading, setLoading] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api("/api/groups", { body: f });
      setF({ name: "", description: "", game: "" });
      toast("success", "Group created");
      onCreated();
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="Create a gaming group">
      <form onSubmit={submit} className="space-y-4">
        <Input label="Group name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={3} maxLength={50} autoFocus />
        <Input label="Game (optional)" value={f.game} onChange={(e) => setF({ ...f, game: e.target.value })} maxLength={60} />
        <Textarea label="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={500} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Create
          </Button>
        </div>
      </form>
    </Modal>
  );
}
