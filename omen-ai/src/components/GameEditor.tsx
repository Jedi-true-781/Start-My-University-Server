"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Info, Plus } from "lucide-react";
import { Button, ErrorState, Input, Modal, Select, Textarea } from "@/components/ui";
import { GameCover } from "@/components/GameCover";
import { api } from "@/lib/client/api";
import type { Game } from "@/lib/client/types";
import { CATALOG, coverFor } from "@/lib/catalog";

export const CATEGORIES = ["Action", "Adventure", "RPG", "Shooter", "Strategy", "Simulation", "Sandbox", "Survival", "Sports", "Racing", "Puzzle", "Horror", "Party", "MOBA", "Platformer", "Other"];

export const EMPTY_GAME = {
  title: "",
  description: "",
  category: "Other",
  coverUrl: "",
  catalogSlug: null as string | null,
  installStatus: "not_installed" as Game["installStatus"],
  launchType: "none" as Game["launchType"],
  launchTarget: "",
  launchArgs: "",
  favorite: false,
};

export function GameEditor({ game, onClose, onSaved, preset }: { game: Game | "new" | null; onClose: () => void; onSaved: (g: Game, isNew: boolean) => void; preset?: Partial<typeof EMPTY_GAME> }) {
  const [f, setF] = useState(EMPTY_GAME);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const isNew = game === "new";

  useEffect(() => {
    if (game === "new") setF({ ...EMPTY_GAME, ...preset });
    else if (game) setF({ ...EMPTY_GAME, ...game });
    setError("");
  }, [game, preset]);

  const suggestions = isNew && f.title.length >= 2 && !f.catalogSlug ? CATALOG.filter((c) => c.title.toLowerCase().includes(f.title.toLowerCase())).slice(0, 5) : [];

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const body = { ...f };
      const r = isNew ? await api<{ game: Game }>("/api/games", { body }) : await api<{ game: Game }>(`/api/games/${(game as Game).id}`, { method: "PATCH", body });
      onSaved(r.game, isNew);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={!!game} onClose={onClose} title={isNew ? "Add game" : "Edit game"} wide>
      <form onSubmit={save} className="grid gap-5 md:grid-cols-[1fr_220px]">
        <div className="space-y-4">
          {error && <ErrorState message={error} />}
          <div className="relative">
            <Input label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value, catalogSlug: null })} required maxLength={100} autoFocus />
            {suggestions.length > 0 && (
              <div className="glass absolute z-10 mt-1 w-full rounded-xl bg-surface-solid/95 p-1">
                {suggestions.map((c) => (
                  <button
                    type="button"
                    key={c.slug}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-hover"
                    onClick={() =>
                      setF({
                        ...f,
                        title: c.title,
                        description: c.description,
                        category: CATEGORIES.includes(c.genres[0]) ? c.genres[0] : "Other",
                        coverUrl: coverFor(c),
                        catalogSlug: c.slug,
                        launchType: c.steamAppId ? "steam" : c.website ? "url" : f.launchType,
                        launchTarget: c.steamAppId ? String(c.steamAppId) : c.website || f.launchTarget,
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5 text-accent" /> {c.title} <span className="text-xs text-faint">· {c.developer}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Textarea label="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={2000} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Category" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
            <Select
              label="Installation status"
              value={f.installStatus}
              onChange={(e) => setF({ ...f, installStatus: e.target.value as Game["installStatus"] })}
              options={[
                { value: "installed", label: "Installed" },
                { value: "not_installed", label: "Not installed" },
                { value: "update_available", label: "Update available" },
              ]}
            />
          </div>
          <Input label="Cover image URL" value={f.coverUrl} onChange={(e) => setF({ ...f, coverUrl: e.target.value })} placeholder="https://…" type="url" />

          <div className="rounded-xl border border-line p-4">
            <Select
              label="Launch method"
              value={f.launchType}
              onChange={(e) => setF({ ...f, launchType: e.target.value as Game["launchType"], launchTarget: "" })}
              options={[
                { value: "none", label: "None" },
                { value: "steam", label: "Steam (steam:// link)" },
                { value: "url", label: "URL / web game / custom protocol" },
                { value: "companion", label: "Executable via OMEN desktop companion" },
              ]}
            />
            {f.launchType === "steam" && (
              <Input className="mt-3" label="Steam App ID" value={f.launchTarget} onChange={(e) => setF({ ...f, launchTarget: e.target.value })} placeholder="e.g. 892970" inputMode="numeric" required />
            )}
            {f.launchType === "url" && (
              <Input className="mt-3" label="Launch URL" value={f.launchTarget} onChange={(e) => setF({ ...f, launchTarget: e.target.value })} placeholder="https://… or com.epicgames.launcher://…" required />
            )}
            {f.launchType === "companion" && (
              <>
                <Input className="mt-3" label="Executable path" value={f.launchTarget} onChange={(e) => setF({ ...f, launchTarget: e.target.value })} placeholder="C:\\Games\\MyGame\\game.exe" required />
                <Input className="mt-3" label="Launch arguments (optional)" value={f.launchArgs} onChange={(e) => setF({ ...f, launchArgs: e.target.value })} placeholder="-windowed -novid" />
              </>
            )}
            <p className="mt-3 flex gap-2 text-xs text-faint">
              <Info className="h-3.5 w-3.5 shrink-0" />
              Browsers can&apos;t run desktop programs directly. Executables are launched by the OMEN desktop companion running on your PC (Settings → Gaming).
            </p>
          </div>
        </div>
        <div>
          <span className="label">Preview</span>
          <div className="overflow-hidden rounded-xl border border-line">
            <GameCover src={f.coverUrl} title={f.title || "Untitled"} />
            <div className="p-3 text-sm font-semibold">{f.title || "Untitled"}</div>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.favorite} onChange={(e) => setF({ ...f, favorite: e.target.checked })} className="accent-[var(--accent)]" /> Favorite
          </label>
          <div className="mt-6 flex flex-col gap-2">
            <Button type="submit" loading={saving}>
              {isNew ? "Add to library" : "Save changes"}
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
