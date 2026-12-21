"use client";
/* eslint-disable @next/next/no-img-element -- Cloudinary avatars in admin */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Eye, Lock, Pencil, Plus, Printer, RefreshCw, Trash2, Users, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/Brand";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { SelectMenu } from "@/components/ui/SelectMenu";
import { DatePicker, toISODate, todayISODate } from "@/components/ui/DatePicker";
import { Modal } from "@/components/ui/Modal";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { UploadDropzone, type DropzoneValue } from "@/components/forms/UploadDropzone";
import { EAadhaarUpload } from "@/components/forms/EAadhaarUpload";
import { deleteStudent, saveStudent } from "@/lib/actions/students";
import {
  EDITING_SOFTWARE,
  GENDERS,
  HEARD_FROM,
  INDIAN_STATES,
  LAPTOP_OPTIONS,
  QUALIFICATIONS,
  REVIEW_STATUS_LABEL,
  SKILL_LEVELS,
  STUDENT_STATUSES,
  STUDENT_STATUS_LABEL,
  TRAINING_TIMES,
  type StudentStatus,
} from "@/lib/constants";
import { reviewTone } from "@/lib/admin-ui";
import { formatAadhaarInput, maskAadhaar } from "@/lib/aadhaar";
import { formatMobile, waLink } from "@/lib/phone";
import { cn, formatDate, formatDob, initials } from "@/lib/utils";
import type { CourseOption, StudentDTO } from "@/types";
import { AadhaarImage } from "./AadhaarImage";
import { AadhaarNumber } from "./AadhaarNumber";
import { CopyButton } from "./CopyButton";
import { ImageField } from "./ImageField";
import { useAdminAction } from "./useAdminAction";

const statusTone: Record<StudentStatus, BadgeTone> = { active: "info", completed: "ok", paused: "warn", dropped: "neutral" };
const opts = (list: readonly string[]) => list.map((x) => ({ value: x, label: x }));

const today = new Date();
const yearsAgo = (n: number) => toISODate(new Date(today.getFullYear() - n, today.getMonth(), today.getDate()));

/** One Aadhaar image in the form: the saved file (id only), or a fresh upload (with preview). */
type AadhaarSlot = { id: string; upload: DropzoneValue };
const slot = (id = ""): AadhaarSlot => ({ id, upload: null });

type Draft = {
  name: string;
  mobile: string;
  email: string;
  photoUrl: string;
  photoPublicId: string;
  courseSlug: string;
  joiningDate: string;
  status: StudentStatus;
  notes: string;
  guardianName: string;
  dob: string;
  gender: string;
  qualification: string;
  alternateMobile: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  batchTime: string;
  software: string;
  experience: string;
  laptop: string;
  heardFrom: string;
  aadhaarNumber: string;
  aadhaarSource: "photos" | "e-aadhaar";
  front: AadhaarSlot;
  back: AadhaarSlot;
};

const toDraft = (s?: StudentDTO): Draft => ({
  name: s?.name ?? "",
  mobile: s?.mobile ?? "",
  email: s?.email ?? "",
  photoUrl: s?.photoUrl ?? "",
  photoPublicId: s?.photoPublicId ?? "",
  courseSlug: s?.courseSlug ?? "",
  joiningDate: s?.joiningDate ? s.joiningDate.slice(0, 10) : todayISODate(),
  status: s?.status ?? "active",
  notes: s?.notes ?? "",
  guardianName: s?.guardianName ?? "",
  dob: s?.dob ?? "",
  gender: s?.gender ?? "",
  qualification: s?.qualification ?? "",
  alternateMobile: s?.alternateMobile ?? "",
  address: s?.address ?? "",
  city: s?.city ?? "",
  state: s?.state ?? "",
  pincode: s?.pincode ?? "",
  batchTime: s?.batchTime ?? "",
  software: s?.software ?? "",
  experience: s?.experience ?? "",
  laptop: s?.laptop ?? "",
  heardFrom: s?.heardFrom ?? "",
  aadhaarNumber: "",
  aadhaarSource: s?.aadhaarSource ?? "photos",
  front: slot(s?.aadhaarFrontId),
  back: slot(s?.aadhaarBackId),
});

function Avatar({ s, size = 40 }: { s: { name: string; photoUrl: string }; size?: number }) {
  return s.photoUrl ? (
    <img src={s.photoUrl} alt="" style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover" />
  ) : (
    <span style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-full bg-raised text-[13px] text-gold-soft">
      {initials(s.name)}
    </span>
  );
}

const sectionTitle = "mb-3 border-b border-line pb-2 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-gold";

/** A titled group of label/value pairs in the profile. */
function InfoSection({ title, rows }: { title: string; rows: [string, string, boolean?][] }) {
  return (
    <section>
      <h3 className={sectionTitle}>{title}</h3>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3.5 text-sm sm:grid-cols-2">
        {rows.map(([k, v, wide]) => (
          <div key={k} className={wide ? "sm:col-span-2" : undefined}>
            <dt className="text-[11.5px] uppercase tracking-wider text-smoke">{k}</dt>
            <dd className="mt-1 whitespace-pre-line break-words text-paper">{v || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function FormSection({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 sm:col-span-2">
      <legend className="mb-4 flex items-center gap-3 text-[13px] font-semibold uppercase tracking-[0.16em] text-paper">
        <span className="grid h-6 w-6 place-items-center rounded-full border border-gold/40 text-[11px] text-gold">{n}</span>
        {title}
      </legend>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

/** Saved Aadhaar image with Replace / Remove, or an uploader for a new one. */
function AadhaarSlotField({
  studentId,
  side,
  value,
  onChange,
  onBusyChange,
  label,
  pdf,
}: {
  studentId: string | null;
  side: "front" | "back";
  value: AadhaarSlot;
  onChange: (v: AadhaarSlot) => void;
  onBusyChange: (b: boolean) => void;
  label: string;
  pdf?: boolean;
}) {
  if (value.id && !value.upload && studentId) {
    return (
      <div className="space-y-2">
        <AadhaarImage base={`/api/admin/students/${studentId}`} side={side} label={pdf ? "e-Aadhaar (from PDF)" : undefined} />
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="subtle" icon={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => onChange(slot())}>
            Replace
          </Button>
          <Button type="button" size="sm" variant="ghost" icon={<X className="h-3.5 w-3.5" />} onClick={() => onChange(slot())}>
            Remove
          </Button>
        </div>
      </div>
    );
  }
  const set = (v: DropzoneValue) => onChange({ id: v?.publicId ?? "", upload: v });
  return pdf ? (
    <EAadhaarUpload value={value.upload} onChange={set} onBusyChange={onBusyChange} />
  ) : (
    <UploadDropzone kind="aadhaar" value={value.upload} onChange={set} onBusyChange={onBusyChange} label={label} hint="Photo or scan" compact />
  );
}

export function StudentsManager({
  students,
  courses,
  reviewLink,
  academyName,
}: {
  students: StudentDTO[];
  courses: CourseOption[];
  reviewLink: string;
  academyName: string;
}) {
  const [viewing, setViewing] = useState<StudentDTO | null>(null);
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft; savedAadhaar: string } | null>(null);
  const [busy, setBusy] = useState({ photo: false, front: false, back: false });
  const { run, pending, fieldErrors, setFieldErrors } = useAdminAction();
  const confirm = useConfirm();
  const courseTitle = (slug: string) => courses.find((c) => c.slug === slug)?.title ?? (slug || "—");
  const setDraft = (p: Partial<Draft>) => setEditing((e) => (e ? { ...e, draft: { ...e.draft, ...p } } : e));
  const current = viewing ? (students.find((s) => s.id === viewing.id) ?? null) : null;
  const uploading = busy.photo || busy.front || busy.back;
  const err = fieldErrors;

  // After a failed save, bring the first highlighted field into view.
  useEffect(() => {
    if (!Object.keys(fieldErrors).length) return;
    requestAnimationFrame(() =>
      document
        .querySelector("[role='dialog'] [aria-invalid='true'], [role='dialog'] p[role='alert']")
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }, [fieldErrors]);

  const shareText = (s: StudentDTO) =>
    `Hi ${s.name.split(" ")[0]}! Congratulations on completing your training at ${academyName}. We'd love to hear about your experience — please share a short video review here: ${reviewLink}`;

  const openEdit = (s?: StudentDTO) => {
    setFieldErrors({});
    setBusy({ photo: false, front: false, back: false });
    setEditing({ id: s?.id ?? null, draft: toDraft(s), savedAadhaar: s?.aadhaarLast4 ?? "" });
  };

  async function remove(s: StudentDTO) {
    if (
      await confirm({
        title: `Delete ${s.name}?`,
        description: s.registration
          ? `The student record will be removed and registration ${s.registration.registrationNo} goes back to "New". Any reviews they submitted are kept.`
          : "The student record will be removed. Any reviews they submitted are kept.",
      })
    )
      void run(() => deleteStudent(s.id), { onSuccess: () => setViewing(null) });
  }

  function save(id: string | null, d: Draft) {
    const { front, back, ...rest } = d;
    return saveStudent(id, { ...rest, aadhaarFrontId: front.id, aadhaarBackId: d.aadhaarSource === "e-aadhaar" ? "" : back.id });
  }

  const base = (id: string) => `/api/admin/students/${id}`;

  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => openEdit()}>
          Add student
        </Button>
      </div>

      {students.length === 0 ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title="No students found" description="Add students to track courses, status and their review submission." />
      ) : (
        <>
          <p className="mb-3 text-[12.5px] text-smoke">
            {students.length} {students.length === 1 ? "student" : "students"}
          </p>

          {/* Desktop table */}
          <div className="card hidden overflow-hidden md:block">
            <table className="w-full text-left text-[13.5px]">
              <thead className="border-b border-line bg-white/[0.02] text-[11.5px] uppercase tracking-wider text-smoke">
                <tr>
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-3 py-3 font-medium">Course</th>
                  <th className="px-3 py-3 font-medium">Joined</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Review</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {students.map((s) => (
                  <tr key={s.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5">
                      <button type="button" onClick={() => setViewing(s)} className="flex items-center gap-3 text-left">
                        <Avatar s={s} size={36} />
                        <span className="min-w-0">
                          <span className="block font-medium text-paper hover:text-gold-soft">{s.name}</span>
                          <span className="block text-[12.5px] text-mist">{formatMobile(s.mobile)}</span>
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-3.5 text-mist">
                      {courseTitle(s.courseSlug)}
                      {s.batchTime && <p className="text-[11.5px] text-smoke">{s.batchTime}</p>}
                      {s.registration && <p className="font-mono text-[11px] text-gold-soft">{s.registration.registrationNo}</p>}
                    </td>
                    <td className="px-3 py-3.5 text-mist">{s.joiningDate ? formatDate(s.joiningDate) : "—"}</td>
                    <td className="px-3 py-3.5">
                      <Badge tone={statusTone[s.status]}>{STUDENT_STATUS_LABEL[s.status]}</Badge>
                    </td>
                    <td className="px-3 py-3.5">
                      {s.review ? (
                        <Badge tone={reviewTone[s.review.status]}>{REVIEW_STATUS_LABEL[s.review.status]}</Badge>
                      ) : (
                        <span className="text-[12.5px] text-smoke">Not yet</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <a
                          href={waLink(s.mobile, "")}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="grid h-9 w-9 place-items-center rounded-full text-[#25D366] hover:bg-white/5"
                          aria-label={`WhatsApp ${s.name}`}
                          title="Contact on WhatsApp"
                        >
                          <WhatsAppIcon className="h-4 w-4" />
                        </a>
                        <button type="button" onClick={() => setViewing(s)} className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-paper" aria-label="View profile" title="View profile">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => openEdit(s)} className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-paper" aria-label="Edit student" title="Edit">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => remove(s)} className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-danger/10 hover:text-danger" aria-label="Delete student" title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {students.map((s) => (
              <li key={s.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => setViewing(s)} className="flex min-w-0 items-center gap-3 text-left">
                    <Avatar s={s} size={40} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-paper">{s.name}</span>
                      <span className="block text-[12.5px] text-mist">{formatMobile(s.mobile)}</span>
                      <span className="block truncate text-[12.5px] text-mist">{courseTitle(s.courseSlug)}</span>
                    </span>
                  </button>
                  <Badge tone={statusTone[s.status]}>{STUDENT_STATUS_LABEL[s.status]}</Badge>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-smoke">
                    {s.joiningDate ? `Joined ${formatDate(s.joiningDate)}` : "—"} · {s.review ? `Review ${REVIEW_STATUS_LABEL[s.review.status].toLowerCase()}` : "No review yet"}
                  </span>
                  <div className="flex items-center gap-1">
                    <a href={waLink(s.mobile, "")} target="_blank" rel="noopener noreferrer" className="grid h-9 w-9 place-items-center rounded-full text-[#25D366]" aria-label="WhatsApp">
                      <WhatsAppIcon className="h-4 w-4" />
                    </a>
                    <button type="button" onClick={() => openEdit(s)} className="grid h-9 w-9 place-items-center rounded-full text-mist hover:text-paper" aria-label="Edit student">
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Profile */}
      <Modal open={Boolean(current)} onClose={() => setViewing(null)} size="lg">
        {current && (
          <div className="space-y-7 p-6 sm:p-8">
            <div className="flex items-center gap-4 pr-10">
              <Avatar s={current} size={72} />
              <div className="min-w-0">
                <h2 className="font-display text-2xl leading-tight text-paper">{current.name}</h2>
                <p className="mt-1 text-sm text-mist">
                  {courseTitle(current.courseSlug)}
                  {current.batchTime && ` · ${current.batchTime}`}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone={statusTone[current.status]}>{STUDENT_STATUS_LABEL[current.status]}</Badge>
                  {current.registration && <Badge tone="gold">{current.registration.registrationNo}</Badge>}
                </div>
              </div>
            </div>

            <InfoSection
              title="Personal details"
              rows={[
                ["Father's / guardian's name", current.guardianName],
                ["Date of birth", current.dob ? formatDob(current.dob) : ""],
                ["Gender", current.gender],
                ["Qualification", current.qualification],
              ]}
            />
            <InfoSection
              title="Contact & address"
              rows={[
                ["Mobile", formatMobile(current.mobile)],
                ["Parent / alternate mobile", current.alternateMobile ? formatMobile(current.alternateMobile) : ""],
                ["Email", current.email, true],
                [
                  "Address",
                  [current.address, [current.city, current.state].filter(Boolean).join(", ") + (current.pincode ? ` – ${current.pincode}` : "")]
                    .filter((x) => x.trim())
                    .join("\n"),
                  true,
                ],
              ]}
            />
            <InfoSection
              title="Course"
              rows={[
                ["Course", courseTitle(current.courseSlug)],
                ["Batch time", current.batchTime],
                ["Editing experience", current.experience],
                ["Software", current.software],
                ["Own laptop", current.laptop],
                ["Heard about us from", current.heardFrom],
                ["Joined", current.joiningDate ? formatDate(current.joiningDate) : ""],
                ["Added", formatDate(current.createdAt)],
              ]}
            />

            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-gold">Aadhaar</h3>
                <span className="inline-flex items-center gap-1.5 text-[11.5px] text-ok">
                  <Lock className="h-3 w-3" /> Stored encrypted · admins only
                </span>
              </div>
              <div className="mb-4">
                <AadhaarNumber kind="student" id={current.id} last4={current.aadhaarLast4} hasFull={current.hasFullAadhaar} />
              </div>
              {!current.aadhaarFrontId ? (
                <p className="text-sm text-smoke">No Aadhaar copy uploaded.</p>
              ) : current.aadhaarSource === "e-aadhaar" ? (
                <AadhaarImage base={base(current.id)} side="front" label="e-Aadhaar (from PDF)" />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <AadhaarImage base={base(current.id)} side="front" />
                  {current.aadhaarBackId && <AadhaarImage base={base(current.id)} side="back" />}
                </div>
              )}
            </section>

            {current.notes && (
              <section>
                <h3 className={sectionTitle}>Notes</h3>
                <p className="whitespace-pre-line rounded-xl border border-line bg-coal p-4 text-sm text-mist">{current.notes}</p>
              </section>
            )}

            {current.registration && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-gold/[0.05] p-5">
                <div>
                  <p className="text-sm font-semibold text-paper">Registration form</p>
                  <p className="mt-0.5 font-mono text-[12.5px] text-gold-soft">{current.registration.registrationNo}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/admin/registrations?q=${encodeURIComponent(current.registration.registrationNo)}`}
                    className="inline-flex h-9 items-center rounded-full border border-line-strong px-4 text-[13px] text-paper hover:border-gold/60"
                  >
                    Open registration
                  </Link>
                  <a
                    href={`/admin/registrations/${current.registration.id}/print`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center rounded-full border border-line-strong px-4 text-[13px] text-paper hover:border-gold/60"
                  >
                    Print registration
                  </a>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-line bg-coal p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-paper">Review submission</p>
                {current.review ? (
                  <Badge tone={reviewTone[current.review.status]}>{REVIEW_STATUS_LABEL[current.review.status]}</Badge>
                ) : (
                  <Badge>Not submitted</Badge>
                )}
              </div>
              {current.review ? (
                <p className="mt-2 text-[13px] text-mist">
                  Submitted {formatDate(current.review.createdAt)} ·{" "}
                  <Link href={`/admin/reviews${current.review.status === "pending" ? "?status=pending" : ""}`} className="text-gold hover:underline">
                    View testimonial
                  </Link>
                </p>
              ) : (
                <p className="mt-2 text-[13px] text-mist">
                  Share the common review link. Reviews are matched to this student automatically by mobile number.
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <CopyButton text={reviewLink} label="Copy review link" />
                <a
                  href={waLink(current.mobile, shareText(current))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-line-strong px-4 text-[13px] text-paper hover:border-[#25D366]/60"
                >
                  <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> Send via WhatsApp
                </a>
              </div>
            </div>

            <div className="flex justify-between gap-2">
              <Button variant="danger" size="sm" icon={<Trash2 className="h-4 w-4" />} onClick={() => remove(current)}>
                Delete
              </Button>
              <div className="flex gap-2">
                <a
                  href={`/admin/students/${current.id}/print`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-line-strong px-4 text-[13px] text-paper hover:border-gold/60"
                >
                  <Printer className="h-4 w-4" /> Print form
                </a>
                <Button
                  size="sm"
                  variant="subtle"
                  icon={<Pencil className="h-4 w-4" />}
                  onClick={() => {
                    setViewing(null);
                    openEdit(current);
                  }}
                >
                  Edit
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / edit: the same details as the website registration form */}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "Edit student" : "Add student"} size="xl">
        {editing && (
          <form
            noValidate
            className="grid gap-8 p-6 sm:grid-cols-2 sm:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              if (uploading) return;
              void run(() => save(editing.id, editing.draft), { onSuccess: () => setEditing(null) });
            }}
          >
            <FormSection n="1" title="Personal details">
              <Field label="Full name" htmlFor="s-name" required error={err.name}>
                <Input id="s-name" value={editing.draft.name} onChange={(e) => setDraft({ name: e.target.value })} invalid={!!err.name} maxLength={80} />
              </Field>
              <Field label="Father's / guardian's name" htmlFor="s-guardian" required error={err.guardianName}>
                <Input id="s-guardian" value={editing.draft.guardianName} onChange={(e) => setDraft({ guardianName: e.target.value })} invalid={!!err.guardianName} maxLength={80} />
              </Field>
              <Field label="Date of birth" htmlFor="s-dob" required error={err.dob}>
                <DatePicker id="s-dob" value={editing.draft.dob} onChange={(v) => setDraft({ dob: v })} invalid={!!err.dob} min={yearsAgo(80)} max={yearsAgo(10)} />
              </Field>
              <Field label="Gender" htmlFor="s-gender" required error={err.gender}>
                <SelectMenu id="s-gender" value={editing.draft.gender} onChange={(v) => setDraft({ gender: v })} invalid={!!err.gender} placeholder="Select" options={opts(GENDERS)} />
              </Field>
              <Field label="Qualification" htmlFor="s-qual" required error={err.qualification}>
                <SelectMenu id="s-qual" value={editing.draft.qualification} onChange={(v) => setDraft({ qualification: v })} invalid={!!err.qualification} placeholder="Select" options={opts(QUALIFICATIONS)} />
              </Field>
              <Field label="Profile photo" optional>
                <ImageField
                  label="Upload photo"
                  url={editing.draft.photoUrl}
                  publicId={editing.draft.photoPublicId}
                  onChange={(v) => setDraft({ photoUrl: v.url, photoPublicId: v.publicId })}
                  onBusyChange={(b) => setBusy((s) => ({ ...s, photo: b }))}
                />
              </Field>
            </FormSection>

            <FormSection n="2" title="Contact & address">
              <Field label="Mobile number" htmlFor="s-mobile" required error={err.mobile}>
                <Input id="s-mobile" type="tel" inputMode="tel" value={editing.draft.mobile} onChange={(e) => setDraft({ mobile: e.target.value })} invalid={!!err.mobile} maxLength={18} />
              </Field>
              <Field label="Parent / alternate mobile" htmlFor="s-alt" optional error={err.alternateMobile}>
                <Input id="s-alt" type="tel" inputMode="tel" value={editing.draft.alternateMobile} onChange={(e) => setDraft({ alternateMobile: e.target.value })} invalid={!!err.alternateMobile} maxLength={18} />
              </Field>
              <Field label="Email" htmlFor="s-email" optional error={err.email} className="sm:col-span-2">
                <Input id="s-email" type="email" inputMode="email" value={editing.draft.email} onChange={(e) => setDraft({ email: e.target.value })} invalid={!!err.email} maxLength={120} />
              </Field>
              <Field label="Address" htmlFor="s-address" required error={err.address} className="sm:col-span-2">
                <Textarea id="s-address" rows={2} placeholder="House no., street, area" value={editing.draft.address} onChange={(e) => setDraft({ address: e.target.value })} invalid={!!err.address} maxLength={400} className="min-h-20" />
              </Field>
              <Field label="City" htmlFor="s-city" required error={err.city}>
                <Input id="s-city" value={editing.draft.city} onChange={(e) => setDraft({ city: e.target.value })} invalid={!!err.city} maxLength={60} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="State" htmlFor="s-state" required error={err.state}>
                  <SelectMenu id="s-state" value={editing.draft.state} onChange={(v) => setDraft({ state: v })} invalid={!!err.state} placeholder="Select" options={opts(INDIAN_STATES)} />
                </Field>
                <Field label="PIN code" htmlFor="s-pin" required error={err.pincode}>
                  <Input
                    id="s-pin"
                    inputMode="numeric"
                    value={editing.draft.pincode}
                    onChange={(e) => setDraft({ pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                    invalid={!!err.pincode}
                    className="font-mono"
                  />
                </Field>
              </div>
            </FormSection>

            <FormSection n="3" title="Course">
              <Field label="Course" htmlFor="s-course" required error={err.courseSlug}>
                <SelectMenu
                  id="s-course"
                  value={editing.draft.courseSlug}
                  onChange={(v) => setDraft({ courseSlug: v })}
                  invalid={!!err.courseSlug}
                  placeholder="Select course"
                  options={courses.map((c) => ({ value: c.slug, label: c.title }))}
                />
              </Field>
              <Field label="Batch time" htmlFor="s-batch" required error={err.batchTime}>
                <SelectMenu id="s-batch" value={editing.draft.batchTime} onChange={(v) => setDraft({ batchTime: v })} invalid={!!err.batchTime} placeholder="Select batch" options={opts(TRAINING_TIMES)} />
              </Field>
              <Field label="Editing experience" htmlFor="s-exp" required error={err.experience}>
                <SelectMenu id="s-exp" value={editing.draft.experience} onChange={(v) => setDraft({ experience: v })} invalid={!!err.experience} placeholder="Select level" options={opts(SKILL_LEVELS)} />
              </Field>
              <Field label="Software" htmlFor="s-sw" optional>
                <SelectMenu id="s-sw" value={editing.draft.software} onChange={(v) => setDraft({ software: v })} placeholder="Select software" emptyOption="Not sure yet" options={opts(EDITING_SOFTWARE)} />
              </Field>
              <Field label="Own laptop" htmlFor="s-laptop" optional>
                <SelectMenu id="s-laptop" value={editing.draft.laptop} onChange={(v) => setDraft({ laptop: v })} placeholder="Select" emptyOption="—" options={opts(LAPTOP_OPTIONS)} />
              </Field>
              <Field label="Heard about us from" htmlFor="s-heard" optional>
                <SelectMenu id="s-heard" value={editing.draft.heardFrom} onChange={(v) => setDraft({ heardFrom: v })} placeholder="Select" emptyOption="—" options={opts(HEARD_FROM)} />
              </Field>
            </FormSection>

            <FormSection n="4" title="Identity proof (Aadhaar)">
              <Field
                label="Aadhaar number"
                htmlFor="s-aadhaar"
                required={!editing.savedAadhaar}
                error={err.aadhaarNumber}
                hint={editing.savedAadhaar ? "Leave blank to keep the saved number. Stored encrypted." : "Stored encrypted."}
              >
                <Input
                  id="s-aadhaar"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={editing.savedAadhaar ? maskAadhaar(editing.savedAadhaar) : "XXXX XXXX XXXX"}
                  value={editing.draft.aadhaarNumber}
                  onChange={(e) => setDraft({ aadhaarNumber: formatAadhaarInput(e.target.value) })}
                  invalid={!!err.aadhaarNumber}
                  className="font-mono tracking-wider"
                />
              </Field>
              <Field label="Aadhaar copy" optional>
                <div role="radiogroup" aria-label="Aadhaar copy type" className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-coal/60 p-1">
                  {(
                    [
                      ["photos", "Card photos"],
                      ["e-aadhaar", "e-Aadhaar PDF"],
                    ] as const
                  ).map(([mode, title]) => (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={editing.draft.aadhaarSource === mode}
                      onClick={() => {
                        if (mode !== editing.draft.aadhaarSource) setDraft({ aadhaarSource: mode, front: slot(), back: slot() });
                      }}
                      className={cn(
                        "h-10 rounded-lg text-[13px] transition",
                        editing.draft.aadhaarSource === mode ? "bg-gold/15 text-gold-soft ring-1 ring-gold/40" : "text-mist hover:text-paper",
                      )}
                    >
                      {title}
                    </button>
                  ))}
                </div>
              </Field>
              {editing.draft.aadhaarSource === "e-aadhaar" ? (
                <div className="sm:col-span-2">
                  <AadhaarSlotField
                    studentId={editing.id}
                    side="front"
                    value={editing.draft.front}
                    onChange={(v) => setDraft({ front: v })}
                    onBusyChange={(b) => setBusy((s) => ({ ...s, front: b }))}
                    label="e-Aadhaar PDF"
                    pdf
                  />
                </div>
              ) : (
                <>
                  <Field label="Front side">
                    <AadhaarSlotField
                      studentId={editing.id}
                      side="front"
                      value={editing.draft.front}
                      onChange={(v) => setDraft({ front: v })}
                      onBusyChange={(b) => setBusy((s) => ({ ...s, front: b }))}
                      label="Upload front side"
                    />
                  </Field>
                  <Field label="Back side">
                    <AadhaarSlotField
                      studentId={editing.id}
                      side="back"
                      value={editing.draft.back}
                      onChange={(v) => setDraft({ back: v })}
                      onBusyChange={(b) => setBusy((s) => ({ ...s, back: b }))}
                      label="Upload back side"
                    />
                  </Field>
                </>
              )}
            </FormSection>

            <FormSection n="5" title="Academy">
              <Field label="Joining date" htmlFor="s-date" error={err.joiningDate}>
                <DatePicker id="s-date" value={editing.draft.joiningDate} onChange={(v) => setDraft({ joiningDate: v })} invalid={Boolean(err.joiningDate)} clearable />
              </Field>
              <Field label="Status" htmlFor="s-status">
                <SelectMenu
                  id="s-status"
                  value={editing.draft.status}
                  onChange={(v) => setDraft({ status: v as StudentStatus })}
                  options={STUDENT_STATUSES.map((s) => ({ value: s, label: STUDENT_STATUS_LABEL[s] }))}
                />
              </Field>
              <Field label="Notes" htmlFor="s-notes" optional className="sm:col-span-2">
                <Textarea id="s-notes" rows={3} value={editing.draft.notes} onChange={(e) => setDraft({ notes: e.target.value })} maxLength={2000} placeholder="Fees, documents pending, follow-up…" />
              </Field>
            </FormSection>

            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={pending} disabled={uploading}>
                Save student
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
