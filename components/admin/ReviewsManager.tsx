"use client";
/* eslint-disable @next/next/no-img-element -- Cloudinary posters in admin lists */
import Link from "next/link";
import { useState } from "react";
import { Check, MessageSquareQuote, Pencil, Play, Plus, Star, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import { RichText } from "@/components/ui/RichText";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { SelectMenu } from "@/components/ui/SelectMenu";
import { Modal } from "@/components/ui/Modal";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { UploadDropzone, type DropzoneValue } from "@/components/forms/UploadDropzone";
import {
  deleteReview,
  reorderReviews,
  saveReview,
  setReviewStatus,
  toggleReviewFeatured,
} from "@/lib/actions/reviews";
import { REVIEW_STATUSES, REVIEW_STATUS_LABEL, SKILL_LEVELS, type ReviewStatus, type SkillLevel } from "@/lib/constants";
import { reviewTone } from "@/lib/admin-ui";
import { formatMobile } from "@/lib/phone";
import { cn, formatDate, formatDuration, initials } from "@/lib/utils";
import type { AdminReviewDTO, CourseOption } from "@/types";
import { CardAction } from "./CardAction";
import { SortableList } from "./SortableList";
import { useAdminAction } from "./useAdminAction";

type Draft = {
  name: string;
  mobile: string;
  courseSlug: string;
  previousSkillLevel: SkillLevel;
  currentSkillLevel: SkillLevel;
  feedback: string;
  status: ReviewStatus;
  featured: boolean;
  consentToPublish: boolean;
  showMobile: boolean;
  video: DropzoneValue;
  photo: DropzoneValue;
  removePhoto: boolean;
};

const toDraft = (r?: AdminReviewDTO): Draft => ({
  name: r?.name ?? "",
  mobile: r?.mobile ?? "",
  courseSlug: r?.courseSlug ?? "",
  previousSkillLevel: r?.previousSkillLevel ?? "Complete Beginner",
  currentSkillLevel: r?.currentSkillLevel ?? "Intermediate",
  feedback: r?.feedback ?? "",
  status: r?.status ?? "pending",
  featured: r?.featured ?? false,
  consentToPublish: r?.consentToPublish ?? false,
  showMobile: r?.showMobile ?? false,
  video: r?.video ? { publicId: r.video.publicId, url: r.video.url, duration: r.video.duration } : null,
  photo: r?.photoUrl ? { publicId: r.photoPublicId, url: r.photoUrl } : null,
  removePhoto: false,
});

function Thumb({ r, onPlay }: { r: AdminReviewDTO; onPlay: () => void }) {
  return r.video ? (
    <button type="button" onClick={onPlay} className="group relative h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-black" aria-label={`Watch ${r.name}'s video`}>
      {r.video.posterUrl && <img src={r.video.posterUrl} alt="" className="h-full w-full object-cover opacity-80 transition group-hover:opacity-100" loading="lazy" />}
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-black/50 text-paper backdrop-blur group-hover:bg-gold group-hover:text-ink">
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </span>
      </span>
      {r.video.duration ? <span className="absolute bottom-1 right-1 rounded bg-black/60 px-1 font-mono text-[9.5px]">{formatDuration(r.video.duration)}</span> : null}
    </button>
  ) : (
    <div className="grid h-28 w-20 shrink-0 place-items-center rounded-xl bg-raised text-smoke">
      <MessageSquareQuote className="h-5 w-5" />
    </div>
  );
}

export function ReviewsManager({
  reviews,
  counts,
  status,
  courses,
}: {
  reviews: AdminReviewDTO[];
  counts: Record<ReviewStatus, number>;
  status: string;
  courses: CourseOption[];
}) {
  const [items, setItems] = useState(reviews);
  const [source, setSource] = useState(reviews);
  if (source !== reviews) {
    setSource(reviews);
    setItems(reviews);
  }
  const [watching, setWatching] = useState<AdminReviewDTO | null>(null);
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft } | null>(null);
  const [busyUpload, setBusyUpload] = useState({ v: false, p: false });
  const [reorder, setReorder] = useState(false);
  const { run, pending, fieldErrors, setFieldErrors } = useAdminAction();
  const confirm = useConfirm();
  const setDraft = (p: Partial<Draft>) => setEditing((e) => (e ? { ...e, draft: { ...e.draft, ...p } } : e));
  const total = counts.pending + counts.approved + counts.rejected;

  const tabs = [{ key: "", label: "All", count: total }, ...REVIEW_STATUSES.map((s) => ({ key: s, label: REVIEW_STATUS_LABEL[s], count: counts[s] }))];

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav className="no-scrollbar flex gap-1 overflow-x-auto rounded-full border border-line bg-panel p-1" aria-label="Review status">
          {tabs.map((t) => (
            <Link
              key={t.key || "all"}
              href={t.key ? `/admin/reviews?status=${t.key}` : "/admin/reviews"}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] transition",
                status === t.key ? "bg-raised text-paper" : "text-mist hover:text-paper",
              )}
            >
              {t.label}
              <span className={cn("font-mono text-[11px]", t.key === "pending" && t.count > 0 ? "text-warn" : "text-smoke")}>{t.count}</span>
            </Link>
          ))}
        </nav>
        <div className="flex gap-2">
          {status === "approved" && items.length > 1 && (
            <Button variant={reorder ? "primary" : "outline"} size="sm" onClick={() => setReorder((r) => !r)}>
              {reorder ? "Done reordering" : "Reorder"}
            </Button>
          )}
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => { setFieldErrors({}); setEditing({ id: null, draft: toDraft() }); }}>
            Add review
          </Button>
        </div>
      </div>

      {status !== "approved" && counts.approved > 1 && (
        <p className="mb-4 text-[12.5px] text-smoke">
          Tip: open the <Link href="/admin/reviews?status=approved" className="text-gold hover:underline">Approved</Link> tab to drag reviews into the order shown on the homepage. Newly approved reviews appear first.
        </p>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={<MessageSquareQuote className="h-5 w-5" />}
          title={status === "pending" ? "No reviews waiting" : "No reviews here yet"}
          description="Share the /submit-review link with students who complete a course."
        />
      ) : reorder ? (
        <SortableList
          items={items}
          disabled={pending}
          onReorder={(next) => {
            setItems(next);
            void run(() => reorderReviews(next.map((r) => r.id)));
          }}
          render={(r, i) => (
            <>
              <span className="w-6 font-mono text-[11px] text-smoke">#{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-paper">{r.name}</span>
              {r.featured && <Star className="h-4 w-4 fill-gold text-gold" />}
              <span className="hidden text-[12.5px] text-mist sm:block">{r.courseTitle}</span>
            </>
          )}
        />
      ) : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r.id} className={cn("card flex flex-col gap-4 p-4 sm:flex-row sm:p-5", r.status === "pending" && "border-warn/25")}>
              <div className="flex gap-4">
                <Thumb r={r} onPlay={() => setWatching(r)} />
                <div className="min-w-0 sm:hidden">
                  <p className="font-medium text-paper">{r.name}</p>
                  <p className="text-[12.5px] text-mist">{r.courseTitle}</p>
                  <Badge tone={reviewTone[r.status]} className="mt-2">{REVIEW_STATUS_LABEL[r.status]}</Badge>
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="hidden items-center gap-3 sm:flex">
                  {r.photoUrl ? (
                    <img src={r.photoUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-raised text-[12px] text-gold-soft">{initials(r.name)}</span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium text-paper">{r.name}</p>
                    <p className="truncate text-[12.5px] text-mist">{r.courseTitle}</p>
                  </div>
                  <Badge tone={reviewTone[r.status]} className="ml-auto">{REVIEW_STATUS_LABEL[r.status]}</Badge>
                  {r.featured && <Badge tone="gold"><Star className="h-3 w-3 fill-current" /> Featured</Badge>}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-mist">
                  <a href={`tel:${r.mobile}`} className="hover:text-paper">{formatMobile(r.mobile)}</a>
                  <span>{r.previousSkillLevel} → {r.currentSkillLevel}</span>
                  <span>{formatDate(r.createdAt, true)}</span>
                  <span>{r.source === "admin" ? "Added by admin" : "Public form"}</span>
                  {!r.consentToPublish && <span className="text-danger">No publishing consent</span>}
                  {r.showMobile && <span className="text-gold-soft">Mobile shown on website</span>}
                  {r.studentId && <span className="text-ok">Linked to student</span>}
                </div>
                {r.feedback && <p className="mt-3 line-clamp-3 text-[13.5px] leading-relaxed text-paper/85">“<RichText text={r.feedback} />”</p>}
                <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
                  <div className="flex min-w-0 flex-1 gap-2 [&>*]:min-w-0 [&>*]:flex-1 sm:[&>*]:flex-none">
                  {r.status !== "approved" && (
                    <Button size="sm" disabled={pending} onClick={() => run(() => setReviewStatus(r.id, "approved"))} icon={<Check className="h-4 w-4" />}>
                      Approve
                    </Button>
                  )}
                  {r.status !== "rejected" && (
                    <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setReviewStatus(r.id, "rejected"))} icon={<X className="h-4 w-4" />}>
                      Reject
                    </Button>
                  )}
                  {r.status === "approved" && (
                    <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => toggleReviewFeatured(r.id, !r.featured))} icon={<Star className={cn("h-4 w-4", r.featured && "fill-gold text-gold")} />}>
                      {r.featured ? "Unfeature" : "Feature"}
                    </Button>
                  )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <CardAction
                      label="Edit"
                      icon={<Pencil className="h-4 w-4" />}
                      onClick={() => { setFieldErrors({}); setEditing({ id: r.id, draft: toDraft(r) }); }}
                    />
                    <CardAction
                      label="Delete"
                      danger
                      disabled={pending}
                      icon={<Trash2 className="h-4 w-4" />}
                      onClick={async () => {
                        if (await confirm({ title: `Delete ${r.name}'s review?`, description: "The video and photo will also be deleted from Cloudinary." }))
                          void run(() => deleteReview(r.id));
                      }}
                    />
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={Boolean(watching)} onClose={() => setWatching(null)} title={watching ? `${watching.name} — ${watching.courseTitle}` : ""} size="sm">
        {watching?.video && (
          <div className="p-5 pt-4">
            <video src={watching.video.url} poster={watching.video.posterUrl} controls autoPlay playsInline className="max-h-[70dvh] w-full rounded-xl bg-black" />
          </div>
        )}
      </Modal>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "Edit review" : "Add review"} size="lg">
        {editing && (
          <form
            className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              const d = editing.draft;
              void run(
                () =>
                  saveReview(editing.id, {
                    name: d.name,
                    mobile: d.mobile,
                    courseSlug: d.courseSlug,
                    previousSkillLevel: d.previousSkillLevel,
                    currentSkillLevel: d.currentSkillLevel,
                    feedback: d.feedback,
                    status: d.status,
                    featured: d.featured,
                    consentToPublish: d.consentToPublish,
                    showMobile: d.showMobile,
                    videoPublicId: d.video?.publicId ?? "",
                    photoPublicId: d.photo?.publicId ?? "",
                    removePhoto: d.removePhoto,
                  }),
                { onSuccess: () => setEditing(null) },
              );
            }}
          >
            <Field label="Student name" htmlFor="rv-name" required error={fieldErrors.name}>
              <Input id="rv-name" value={editing.draft.name} onChange={(e) => setDraft({ name: e.target.value })} />
            </Field>
            <Field label="Mobile number" htmlFor="rv-mobile" required error={fieldErrors.mobile}>
              <Input id="rv-mobile" type="tel" value={editing.draft.mobile} onChange={(e) => setDraft({ mobile: e.target.value })} />
            </Field>
            <Field label="Course" htmlFor="rv-course" required error={fieldErrors.courseSlug}>
              <SelectMenu
                id="rv-course"
                value={editing.draft.courseSlug}
                onChange={(v) => setDraft({ courseSlug: v })}
                invalid={!!fieldErrors.courseSlug}
                placeholder="Select course"
                options={[
                  ...courses.map((c) => ({ value: c.slug, label: c.title })),
                  ...(editing.draft.courseSlug && !courses.some((c) => c.slug === editing.draft.courseSlug)
                    ? [{ value: editing.draft.courseSlug, label: editing.draft.courseSlug }]
                    : []),
                ]}
              />
            </Field>
            <Field label="Status" htmlFor="rv-status">
              <SelectMenu
                id="rv-status"
                value={editing.draft.status}
                onChange={(v) => setDraft({ status: v as ReviewStatus })}
                options={REVIEW_STATUSES.map((s) => ({ value: s, label: REVIEW_STATUS_LABEL[s] }))}
              />
            </Field>
            <Field label="Skill level before" htmlFor="rv-prev">
              <SelectMenu
                id="rv-prev"
                value={editing.draft.previousSkillLevel}
                onChange={(v) => setDraft({ previousSkillLevel: v as SkillLevel })}
                options={SKILL_LEVELS.map((s) => ({ value: s, label: s }))}
              />
            </Field>
            <Field label="Skill level now" htmlFor="rv-cur">
              <SelectMenu
                id="rv-cur"
                value={editing.draft.currentSkillLevel}
                onChange={(v) => setDraft({ currentSkillLevel: v as SkillLevel })}
                options={SKILL_LEVELS.map((s) => ({ value: s, label: s }))}
              />
            </Field>
            <Field label="Written feedback" htmlFor="rv-fb" optional className="sm:col-span-2">
              <RichTextEditor id="rv-fb" aria-label="Written feedback" value={editing.draft.feedback} onChange={(x) => setDraft({ feedback: x })} maxLength={2000} minHeight={120} />
            </Field>
            <Field label="Video testimonial" optional error={fieldErrors.video}>
              <UploadDropzone kind="admin-video" label="Upload video" compact value={editing.draft.video} onChange={(v) => setDraft({ video: v })} onBusyChange={(b) => setBusyUpload((x) => ({ ...x, v: b }))} />
            </Field>
            <Field label="Profile photo" optional error={fieldErrors.photo}>
              <UploadDropzone
                kind="admin-image"
                label="Upload photo"
                compact
                value={editing.draft.photo}
                onChange={(v) => setDraft({ photo: v, removePhoto: v === null })}
                onBusyChange={(b) => setBusyUpload((x) => ({ ...x, p: b }))}
              />
            </Field>
            <div className="space-y-3 sm:col-span-2">
              <Checkbox
                checked={editing.draft.consentToPublish}
                onChange={(e) => setDraft({ consentToPublish: e.target.checked })}
                invalid={!!fieldErrors.consentToPublish}
                label="The student has given consent to publish their name, photo, review and video."
              />
              <Checkbox
                checked={editing.draft.showMobile}
                onChange={(e) => setDraft({ showMobile: e.target.checked })}
                label="Show the student's mobile number on the website (only if they agreed to it)."
              />
              {editing.draft.status === "approved" && (
                <Checkbox checked={editing.draft.featured} onChange={(e) => setDraft({ featured: e.target.checked })} label="Feature this review (adds a gold star on the homepage)" />
              )}
              {fieldErrors.consentToPublish && <p className="text-[12.5px] text-danger">{fieldErrors.consentToPublish}</p>}
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" size="sm" loading={pending} disabled={busyUpload.v || busyUpload.p}>Save review</Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
