"use client";

import Link from "next/link";
import { useState } from "react";
import { Ban, Check, EyeOff, Eye, Shield, Trash2, X } from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Skeleton, Tabs, useConfirm, useLoad, useToast } from "@/components/ui";
import { api, timeAgo } from "@/lib/client/api";

type Report = { id: string; targetType: string; targetId: string; reason: string; status: string; createdAt: number; reporter: string; preview: string; hidden: boolean; ownerId: string | null; ownerUsername: string | null };

export default function ModerationPage() {
  const { user } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState<"open" | "closed">("open");
  const reports = useLoad(() => api<{ reports: Report[] }>(`/api/admin/reports?status=${tab}`).then((r) => r.reports), [tab]);

  if (user.role !== "admin") return <ErrorState message="Moderator access required." />;

  async function act(r: Report, action: string) {
    if ((action === "ban" || action === "delete") && !(await confirm({ title: action === "ban" ? `Ban @${r.ownerUsername}?` : "Delete content?", message: action === "ban" ? "They'll be signed out and unable to log in." : "This permanently deletes the item.", danger: true, confirmLabel: action === "ban" ? "Ban user" : "Delete" }))) return;
    try {
      await api(`/api/admin/reports/${r.id}`, { body: { action } });
      toast("success", "Action applied");
      reports.reload(true);
    } catch (e) {
      toast("error", (e as Error).message);
    }
  }

  return (
    <div>
      <PageHeader title="Moderation" subtitle="Review reports from the community" icon={<Shield className="h-5 w-5" />} actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: "open", label: "Open" }, { id: "closed", label: "Resolved" }]} />} />
      {reports.error && <ErrorState message={reports.error} onRetry={() => reports.reload()} />}
      {reports.loading ? (
        <Skeleton className="h-48" />
      ) : !reports.data?.length ? (
        <EmptyState icon={<Check className="h-6 w-6" />} title={tab === "open" ? "No open reports" : "No resolved reports"} description="The community is behaving." />
      ) : (
        <div className="space-y-3">
          {reports.data.map((r) => (
            <Card key={r.id} className="p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-faint">
                <Badge tone="danger">{r.targetType}</Badge>
                reported by @{r.reporter} · {timeAgo(r.createdAt)}
                {r.ownerUsername && (
                  <>
                    · author{" "}
                    <Link href={`/app/u/${r.ownerUsername}`} className="text-accent hover:underline">
                      @{r.ownerUsername}
                    </Link>
                  </>
                )}
                {r.status !== "open" && <Badge>{r.status}</Badge>}
                {r.hidden && <Badge tone="warning">hidden</Badge>}
              </div>
              <p className="mt-2 text-sm">
                <span className="font-semibold">Reason:</span> {r.reason}
              </p>
              <blockquote className="mt-2 whitespace-pre-wrap rounded-xl border border-line bg-black/20 p-3 text-sm text-muted">{r.preview}</blockquote>
              <div className="mt-3 flex flex-wrap gap-2">
                {(r.targetType === "post" || r.targetType === "comment") &&
                  (r.hidden ? (
                    <Button size="sm" variant="secondary" onClick={() => act(r, "unhide")}>
                      <Eye className="h-3.5 w-3.5" /> Unhide
                    </Button>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => act(r, "hide")}>
                      <EyeOff className="h-3.5 w-3.5" /> Hide
                    </Button>
                  ))}
                {r.targetType !== "user" && (
                  <Button size="sm" variant="secondary" onClick={() => act(r, "delete")}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                )}
                {r.ownerId && r.ownerId !== user.id && (
                  <Button size="sm" variant="danger" onClick={() => act(r, "ban")}>
                    <Ban className="h-3.5 w-3.5" /> Ban author
                  </Button>
                )}
                {r.status === "open" && (
                  <Button size="sm" variant="ghost" onClick={() => act(r, "dismiss")}>
                    <X className="h-3.5 w-3.5" /> Dismiss
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
