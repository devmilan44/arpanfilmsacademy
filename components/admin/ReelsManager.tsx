"use client";
import Image from "next/image";
import { useState } from "react";
import { Film, Pencil, Plus, Trash2 } from "lucide-react";
import { UploadDropzone, type DropzoneValue } from "@/components/forms/UploadDropzone";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Switch } from "@/components/ui/Switch";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { deleteReel, reorderReels, saveReel, toggleReel } from "@/lib/actions/reels";
import { formatDuration } from "@/lib/utils";
import type { ReelDTO } from "@/types";
import { ImageField } from "./ImageField";
import { SortableList } from "./SortableList";
import { useAdminAction } from "./useAdminAction";

type Draft = {
  url: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  thumbnailPublicId: string;
  video: DropzoneValue;
  removeVideo: boolean;
  active: boolean;
};
const EMPTY: Draft = { url: "", title: "", description: "", thumbnailUrl: "", thumbnailPublicId: "", video: null, removeVideo: false, active: true };

const toDraft = (r: ReelDTO): Draft => ({
  url: r.url,
  title: r.title,
  description: r.description,
  thumbnailUrl: r.thumbnailUrl,
  thumbnailPublicId: r.thumbnailPublicId,
  video: r.video ? { publicId: r.video.publicId, url: r.video.url, previewUrl: r.video.posterUrl, duration: r.video.duration } : null,
  removeVideo: false,
  active: r.active,
});

export function ReelsManager({ reels }: { reels: ReelDTO[] }) {
  // Local order for instant drag feedback; resynced whenever the server sends new data.
  const [items, setItems] = useState(reels);
  const [source, setSource] = useState(reels);
  if (source !== reels) {
    setSource(reels);
    setItems(reels);
  }

  const [editing, setEditing] = useState<{ id: string | null; draft: Draft } | null>(null);
  const [busy, setBusy] = useState({ cover: false, video: false });
  const uploading = busy.cover || busy.video;
  const { run, pending, fieldErrors, setFieldErrors } = useAdminAction();
  const confirm = useConfirm();

  const open = (r?: ReelDTO) => {
    setFieldErrors({});
    setEditing(
      r
        ? { id: r.id, draft: toDraft(r) }
        : { id: null, draft: EMPTY },
    );
  };
  const setDraft = (patch: Partial<Draft>) => setEditing((e) => (e ? { ...e, draft: { ...e.draft, ...patch } } : e));
  const hasVideo = Boolean(editing?.draft.video);

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-[12.5px] text-smoke">
          {items.length} reels · {items.filter((r) => r.active && r.video).length} visible · drag to reorder
        </p>
        <Button size="sm" onClick={() => open()} icon={<Plus className="h-4 w-4" />}>
          Add reel
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Film className="h-5 w-5" />}
          title="No reels yet"
          description="Upload a reel video — it plays on the homepage when visitors hover over it."
          action={<Button size="sm" onClick={() => open()} icon={<Plus className="h-4 w-4" />}>Add your first reel</Button>}
        />
      ) : (
        <SortableList
          items={items}
          disabled={pending}
          onReorder={(next) => {
            setItems(next);
            void run(() => reorderReels(next.map((r) => r.id)));
          }}
          render={(r, i) => (
            <>
              <div className="relative h-16 w-10 shrink-0 overflow-hidden rounded-lg bg-raised">
                {r.thumbnailUrl || r.video?.posterUrl ? (
                  <Image src={r.thumbnailUrl || r.video!.posterUrl} alt="" fill sizes="40px" className="object-cover" />
                ) : (
                  <Film className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 text-smoke" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium text-paper">
                  <span className="mr-2 font-mono text-[11px] text-smoke">#{i + 1}</span>
                  {r.title || "Untitled reel"}
                  {r.video ? (
                    <Badge tone="ok" className="ml-2 align-middle"><Film className="h-3 w-3" /> Plays on site</Badge>
                  ) : (
                    <Badge tone="warn" className="ml-2 align-middle">Needs video · hidden</Badge>
                  )}
                </p>
                <p className="truncate text-[12px] text-mist">
                  {r.video ? `Video · ${formatDuration(r.video.duration)}` : "No video uploaded yet"}
                  {r.description ? ` · ${r.description}` : ""}
                </p>
              </div>
              <Switch checked={r.active} label={r.active ? "Disable reel" : "Enable reel"} onChange={(v) => {
                setItems((xs) => xs.map((x) => (x.id === r.id ? { ...x, active: v } : x)));
                void run(() => toggleReel(r.id, v));
              }} />
              <button type="button" onClick={() => open(r)} className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-paper" aria-label="Edit reel">
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (await confirm({ title: "Delete this reel?", description: "It will be removed from the homepage." })) void run(() => deleteReel(r.id));
                }}
                className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-danger/10 hover:text-danger"
                aria-label="Delete reel"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        />
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "Edit reel" : "Add reel"} size="md">
        {editing && (
          <form
            className="space-y-5 p-6 sm:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              const { video, ...d } = editing.draft;
              void run(() => saveReel(editing.id, { ...d, videoPublicId: video?.publicId ?? "" }), { onSuccess: () => setEditing(null) });
            }}
          >
            <Field
              label="Reel video"
              required
              error={fieldErrors.video}
              hint="Up to 3 minutes. It plays on hover on the website, and its first frame becomes the cover."
            >
              <UploadDropzone
                kind="reel-video"
                label="Upload reel video"
                compact
                value={editing.draft.video}
                onChange={(v) => setDraft({ video: v, removeVideo: v === null })}
                onBusyChange={(b) => setBusy((x) => (x.video === b ? x : { ...x, video: b }))}
              />
            </Field>
            <Field label="Title" htmlFor="reel-title" optional>
              <Input id="reel-title" value={editing.draft.title} onChange={(e) => setDraft({ title: e.target.value })} maxLength={100} />
            </Field>
            <Field label="Description" htmlFor="reel-desc" optional>
              <Textarea id="reel-desc" rows={2} className="min-h-16" value={editing.draft.description} onChange={(e) => setDraft({ description: e.target.value })} maxLength={300} />
            </Field>
            <Field label="Cover image" optional hint="Vertical 9:16 works best. Leave empty to use the video’s first frame.">
              <ImageField
                label="Upload cover image"
                url={editing.draft.thumbnailUrl}
                publicId={editing.draft.thumbnailPublicId}
                onChange={(v) => setDraft({ thumbnailUrl: v.url, thumbnailPublicId: v.publicId })}
                onBusyChange={(b) => setBusy((x) => (x.cover === b ? x : { ...x, cover: b }))}
              />
            </Field>
            <div className="flex h-12 items-center justify-between rounded-xl border border-line px-4">
              <span className="text-sm text-paper">Show on homepage</span>
              <Switch checked={editing.draft.active} onChange={(v) => setDraft({ active: v })} label="Show on homepage" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={pending} disabled={!hasVideo || uploading}>
                {editing.id ? "Save changes" : "Add reel"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
