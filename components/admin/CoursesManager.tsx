"use client";
import Image from "next/image";
import { useState } from "react";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Switch } from "@/components/ui/Switch";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { deleteCourse, reorderCourses, saveCourse, toggleCourse } from "@/lib/actions/courses";
import type { CourseDTO } from "@/types";
import { ImageField } from "./ImageField";
import { SortableList } from "./SortableList";
import { useAdminAction } from "./useAdminAction";

type Draft = {
  title: string;
  slug: string;
  tagline: string;
  description: string;
  highlights: string;
  duration: string;
  imageUrl: string;
  imagePublicId: string;
  active: boolean;
};

const toDraft = (c?: CourseDTO): Draft => ({
  title: c?.title ?? "",
  slug: c?.slug ?? "",
  tagline: c?.tagline ?? "",
  description: c?.description ?? "",
  highlights: (c?.highlights ?? []).join("\n"),
  duration: c?.duration ?? "",
  imageUrl: c?.imageUrl ?? "",
  imagePublicId: c?.imagePublicId ?? "",
  active: c?.active ?? true,
});

export function CoursesManager({ courses }: { courses: CourseDTO[] }) {
  const [items, setItems] = useState(courses);
  const [source, setSource] = useState(courses);
  if (source !== courses) {
    setSource(courses);
    setItems(courses);
  }
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft } | null>(null);
  const [uploading, setUploading] = useState(false);
  const { run, pending, fieldErrors, setFieldErrors } = useAdminAction();
  const confirm = useConfirm();
  const setDraft = (p: Partial<Draft>) => setEditing((e) => (e ? { ...e, draft: { ...e.draft, ...p } } : e));

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-[12.5px] text-smoke">Drag to change the order courses appear on the website.</p>
        <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => { setFieldErrors({}); setEditing({ id: null, draft: toDraft() }); }}>
          Add course
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No courses in the database yet"
          description="The website is showing the default two courses. Run `npm run seed` or add a course here to manage them."
        />
      ) : (
        <SortableList
          items={items}
          disabled={pending}
          onReorder={(next) => {
            setItems(next);
            void run(() => reorderCourses(next.map((c) => c.id)));
          }}
          render={(c) => (
            <>
              <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-raised">
                {c.imageUrl ? <Image src={c.imageUrl} alt="" fill sizes="64px" className="object-cover" /> : <BookOpen className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 text-smoke" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-paper">{c.title}</p>
                <p className="truncate text-[12px] text-mist">
                  /{c.slug} · {c.highlights.length} highlights
                </p>
              </div>
              <Switch checked={c.active} label={c.active ? "Hide course" : "Show course"} onChange={(v) => {
                setItems((xs) => xs.map((x) => (x.id === c.id ? { ...x, active: v } : x)));
                void run(() => toggleCourse(c.id, v));
              }} />
              <button type="button" onClick={() => { setFieldErrors({}); setEditing({ id: c.id, draft: toDraft(c) }); }} className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-paper" aria-label="Edit course">
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (await confirm({ title: `Delete “${c.title}”?`, description: "Existing inquiries and reviews keep the course name, but the course will disappear from the website and forms." }))
                    void run(() => deleteCourse(c.id));
                }}
                className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-danger/10 hover:text-danger"
                aria-label="Delete course"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        />
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "Edit course" : "Add course"} size="lg">
        {editing && (
          <form
            className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              const d = editing.draft;
              void run(
                () => saveCourse(editing.id, { ...d, highlights: d.highlights.split("\n").map((h) => h.trim()).filter(Boolean) }),
                { onSuccess: () => setEditing(null) },
              );
            }}
          >
            <Field label="Course name" htmlFor="c-title" required error={fieldErrors.title}>
              <Input id="c-title" value={editing.draft.title} onChange={(e) => setDraft({ title: e.target.value })} maxLength={100} />
            </Field>
            <Field label="URL slug" htmlFor="c-slug" optional error={fieldErrors.slug} hint="Leave empty to generate from the name.">
              <Input id="c-slug" value={editing.draft.slug} onChange={(e) => setDraft({ slug: e.target.value.toLowerCase() })} maxLength={80} />
            </Field>
            <Field label="Tagline" htmlFor="c-tagline" optional className="sm:col-span-2">
              <Input id="c-tagline" value={editing.draft.tagline} onChange={(e) => setDraft({ tagline: e.target.value })} maxLength={140} />
            </Field>
            <Field label="Short description" htmlFor="c-desc" optional className="sm:col-span-2">
              <Textarea id="c-desc" rows={3} value={editing.draft.description} onChange={(e) => setDraft({ description: e.target.value })} maxLength={1200} />
            </Field>
            <Field label="Key learning highlights" htmlFor="c-hl" hint="One per line (up to 12)." className="sm:col-span-2" error={fieldErrors.highlights}>
              <Textarea id="c-hl" rows={6} value={editing.draft.highlights} onChange={(e) => setDraft({ highlights: e.target.value })} />
            </Field>
            <Field label="Duration" htmlFor="c-dur" optional hint="e.g. 3 months">
              <Input id="c-dur" value={editing.draft.duration} onChange={(e) => setDraft({ duration: e.target.value })} maxLength={60} />
            </Field>
            <Field label="Visibility" hint={editing.draft.active ? "Shown on the public courses page." : "Hidden from the public website."}>
              <div className="flex h-12 items-center justify-between rounded-xl border border-line px-4">
                <span className="text-sm text-paper">Visible on website</span>
                <Switch checked={editing.draft.active} onChange={(v) => setDraft({ active: v })} label="Visible on website" />
              </div>
            </Field>
            <Field label="Course image" optional className="sm:col-span-2" hint="Landscape image, ideally 1600×1000.">
              <ImageField url={editing.draft.imageUrl} publicId={editing.draft.imagePublicId} onChange={(v) => setDraft({ imageUrl: v.url, imagePublicId: v.publicId })} onBusyChange={setUploading} />
            </Field>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" size="sm" loading={pending} disabled={uploading}>Save course</Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
