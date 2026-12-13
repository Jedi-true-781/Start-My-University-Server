"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Flag, Heart, MessageCircle, MoreHorizontal, Send, Trash2, EyeOff, Gamepad2, Users } from "lucide-react";
import { Avatar, Badge, Button, Card, Modal, Spinner, Textarea, cx, useConfirm, useToast } from "@/components/ui";
import { api, timeAgo } from "@/lib/client/api";
import type { PublicUser } from "@/lib/client/types";

export type Post = {
  id: string;
  content: string;
  gameTag: string;
  hidden: boolean;
  createdAt: number;
  likes: number;
  comments: number;
  liked: boolean;
  group: { id: string; name: string; slug: string } | null;
  author: PublicUser;
  mine: boolean;
};
type Comment = { id: string; content: string; createdAt: number; hidden: boolean; mine: boolean; author: PublicUser };

export function ReportDialog({ target, onClose }: { target: { type: "post" | "comment" | "user" | "group"; id: string } | null; onClose: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const presets = ["Spam", "Harassment or hate", "Cheating / exploits", "Inappropriate content", "Scam or phishing"];
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!target) return;
    setLoading(true);
    try {
      await api("/api/reports", { body: { targetType: target.type, targetId: target.id, reason } });
      toast("success", "Report sent to moderators. Thank you.");
      setReason("");
      onClose();
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <Modal open={!!target} onClose={onClose} title="Report content">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button type="button" key={p} onClick={() => setReason(p)} className={cx("rounded-full border px-3 py-1 text-xs", reason === p ? "border-danger/50 bg-danger/15 text-danger" : "border-line text-muted")}>
              {p}
            </button>
          ))}
        </div>
        <Textarea label="Details" value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={500} placeholder="What's wrong with this content?" />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={loading}>
            <Flag className="h-4 w-4" /> Submit report
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function PostCard({ post, onChange, onDelete }: { post: Post; onChange: (p: Post) => void; onDelete: (id: string) => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState<{ type: "post" | "comment"; id: string } | null>(null);

  async function like() {
    const prev = post;
    onChange({ ...post, liked: !post.liked, likes: post.likes + (post.liked ? -1 : 1) });
    try {
      const r = await api<{ liked: boolean; likes: number }>(`/api/posts/${post.id}/like`, { method: post.liked ? "DELETE" : "POST" });
      onChange({ ...post, liked: r.liked, likes: r.likes });
    } catch (e) {
      onChange(prev);
      toast("error", (e as Error).message);
    }
  }

  async function toggleComments() {
    setShowComments((s) => !s);
    if (!comments) {
      const r = await api<{ comments: Comment[] }>(`/api/posts/${post.id}/comments`);
      setComments(r.comments);
    }
  }

  async function comment(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const r = await api<{ comments: Comment[] }>(`/api/posts/${post.id}/comments`, { body: { content: text } });
      setComments(r.comments);
      setText("");
      onChange({ ...post, comments: r.comments.length });
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setSending(false);
    }
  }

  async function del() {
    setMenu(false);
    if (!(await confirm({ title: "Delete post?", message: "This can't be undone.", danger: true, confirmLabel: "Delete" }))) return;
    await api(`/api/posts/${post.id}`, { method: "DELETE" });
    onDelete(post.id);
  }

  async function delComment(c: Comment) {
    await api(`/api/comments/${c.id}`, { method: "DELETE" });
    setComments((cs) => cs?.filter((x) => x.id !== c.id) || cs);
    onChange({ ...post, comments: Math.max(0, post.comments - 1) });
  }

  return (
    <Card className={cx("p-5 animate-fade-up", post.hidden && "border-warning/40 opacity-70")}>
      <div className="flex items-start gap-3">
        <Link href={`/app/u/${post.author.username}`}>
          <Avatar src={post.author.avatarUrl} name={post.author.displayName} size={42} online={post.author.online} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link href={`/app/u/${post.author.username}`} className="font-semibold hover:underline">
              {post.author.displayName}
            </Link>
            {post.author.role === "admin" && <Badge tone="accent">Mod</Badge>}
            <span className="text-xs text-faint">
              @{post.author.username} · {timeAgo(post.createdAt)}
            </span>
          </div>
          <div className="mt-0.5 flex flex-wrap gap-1.5">
            {post.gameTag && (
              <Badge tone="blue">
                <Gamepad2 className="h-3 w-3" /> {post.gameTag}
              </Badge>
            )}
            {post.group && (
              <Badge>
                <Users className="h-3 w-3" /> {post.group.name}
              </Badge>
            )}
            {post.hidden && (
              <Badge tone="warning">
                <EyeOff className="h-3 w-3" /> Hidden by moderator
              </Badge>
            )}
          </div>
        </div>
        <div className="relative">
          <Button variant="ghost" size="icon" onClick={() => setMenu((m) => !m)} aria-label="Post actions">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
          {menu && (
            <div className="glass absolute right-0 top-10 z-20 w-44 rounded-xl bg-surface-solid/95 p-1.5 text-sm" onMouseLeave={() => setMenu(false)}>
              {post.mine ? (
                <button onClick={del} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-danger hover:bg-danger/10">
                  <Trash2 className="h-4 w-4" /> Delete post
                </button>
              ) : (
                <button onClick={() => (setMenu(false), setReport({ type: "post", id: post.id }))} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 hover:bg-surface-hover">
                  <Flag className="h-4 w-4" /> Report post
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {/* User content is rendered as plain text (React escapes it) — never as HTML. */}
      <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{post.content}</p>
      <div className="mt-4 flex gap-1 border-t border-line pt-3">
        <Button variant="ghost" size="sm" onClick={like} aria-pressed={post.liked}>
          <Heart className={cx("h-4 w-4", post.liked && "fill-danger text-danger")} /> {post.likes}
        </Button>
        <Button variant="ghost" size="sm" onClick={toggleComments} aria-expanded={showComments}>
          <MessageCircle className="h-4 w-4" /> {post.comments}
        </Button>
      </div>
      {showComments && (
        <div className="mt-3 space-y-3">
          {!comments ? (
            <Spinner />
          ) : (
            comments.map((c) => (
              <div key={c.id} className="group flex gap-2.5">
                <Avatar src={c.author.avatarUrl} name={c.author.displayName} size={30} />
                <div className="min-w-0 flex-1 rounded-xl bg-surface-hover px-3 py-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Link href={`/app/u/${c.author.username}`} className="font-semibold">
                      {c.author.displayName}
                    </Link>
                    <span className="text-faint">{timeAgo(c.createdAt)}</span>
                    <span className="ml-auto hidden gap-1 group-hover:flex">
                      {c.mine ? (
                        <button onClick={() => delComment(c)} aria-label="Delete comment" className="text-faint hover:text-danger">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <button onClick={() => setReport({ type: "comment", id: c.id })} aria-label="Report comment" className="text-faint hover:text-danger">
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-sm">{c.content}</p>
                </div>
              </div>
            ))
          )}
          <form onSubmit={comment} className="flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment…" maxLength={1000} className="field h-9 text-sm" aria-label="Write a comment" />
            <Button size="icon" type="submit" loading={sending} disabled={!text.trim()} aria-label="Send comment">
              {!sending && <Send className="h-4 w-4" />}
            </Button>
          </form>
        </div>
      )}
      <ReportDialog target={report} onClose={() => setReport(null)} />
    </Card>
  );
}
