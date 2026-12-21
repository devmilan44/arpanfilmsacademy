"use client";
/* eslint-disable @next/next/no-img-element -- Cloudinary photo + admin-only Aadhaar images */
import Link from "next/link";
import { useState } from "react";
import { ClipboardList, Eye, GraduationCap, Lock, Printer, Trash2 } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/Brand";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { SelectMenu } from "@/components/ui/SelectMenu";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { deleteRegistration, enrollRegistration, updateRegistration } from "@/lib/actions/registrations";
import { REGISTRATION_STATUSES, REGISTRATION_STATUS_LABEL, type RegistrationStatus } from "@/lib/constants";
import { registrationTone } from "@/lib/admin-ui";
import { formatMobile, waLink } from "@/lib/phone";
import { cn, formatDate, formatDob, initials } from "@/lib/utils";
import type { RegistrationDTO } from "@/types";
import { useAdminAction } from "./useAdminAction";
import { AadhaarImage } from "./AadhaarImage";
import { AadhaarNumber } from "./AadhaarNumber";

const STATUS_DOT: Record<RegistrationStatus, string> = {
  new: "bg-gold",
  enrolled: "bg-ok",
  rejected: "bg-smoke",
};

function StatusSelect({ reg }: { reg: RegistrationDTO }) {
  const { run, pending } = useAdminAction();
  const confirm = useConfirm();
  async function change(v: RegistrationStatus) {
    if (v === reg.status) return;
    if (reg.studentId && v !== "enrolled") {
      const ok = await confirm({
        title: `Remove ${reg.name} from Students?`,
        description: `Changing the status to "${REGISTRATION_STATUS_LABEL[v]}" removes this student from the Students list. The registration form and Aadhaar stay here.`,
        confirmLabel: "Change & remove",
      });
      if (!ok) return;
    }
    void run(() => updateRegistration(reg.id, { status: v }));
  }
  return (
    <SelectMenu
      size="sm"
      className="w-36"
      aria-label={`Status for ${reg.name}`}
      value={reg.status}
      disabled={pending}
      onChange={(v) => void change(v as RegistrationStatus)}
      options={REGISTRATION_STATUSES.map((s) => ({
        value: s,
        label: REGISTRATION_STATUS_LABEL[s],
        icon: <span className={cn("h-2 w-2 shrink-0 rounded-full", STATUS_DOT[s])} />,
      }))}
    />
  );
}

function Avatar({ reg, className }: { reg: RegistrationDTO; className?: string }) {
  return reg.photoUrl ? (
    <img src={reg.photoUrl} alt="" className={cn("shrink-0 rounded-lg object-cover", className)} />
  ) : (
    <span className={cn("grid shrink-0 place-items-center rounded-lg bg-gold/15 text-[12px] font-semibold text-gold", className)}>
      {initials(reg.name)}
    </span>
  );
}


export function RegistrationsManager({
  registrations,
  page,
  pages,
  total,
  academyName,
  query,
}: {
  registrations: RegistrationDTO[];
  page: number;
  pages: number;
  total: number;
  academyName: string;
  query: string;
}) {
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const { run, pending } = useAdminAction();
  const enroll = useAdminAction();
  const confirm = useConfirm();
  const current = viewingId ? (registrations.find((r) => r.id === viewingId) ?? null) : null;

  const open = (r: RegistrationDTO) => {
    setViewingId(r.id);
    setNotes(r.notes);
  };

  async function remove(r: RegistrationDTO) {
    const ok = await confirm({
      title: `Delete registration ${r.registrationNo}?`,
      description: "The form and the Aadhaar card images will be permanently deleted. A student already added from it stays in Students.",
    });
    if (ok) await run(() => deleteRegistration(r.id), { onSuccess: () => setViewingId(null) });
  }

  const whatsappFor = (r: RegistrationDTO) =>
    waLink(r.mobile, `Hello ${r.name}, we received your registration (${r.registrationNo}) for ${r.courseTitle} at ${academyName}. `);

  const pageHref = (p: number) => {
    const sp = new URLSearchParams(query);
    sp.set("page", String(p));
    return `/admin/registrations?${sp}`;
  };

  if (registrations.length === 0) {
    return (
      <EmptyState
        icon={<ClipboardList className="h-5 w-5" />}
        title="No registrations found"
        description={query ? "Try changing the search or filters." : "Registration forms submitted on /register will appear here."}
      />
    );
  }

  return (
    <>
      <p className="mb-3 text-[12.5px] text-smoke">{total} {total === 1 ? "registration" : "registrations"}</p>

      {/* Desktop table */}
      <div className="card hidden overflow-hidden md:block">
        <table className="w-full text-left text-[13.5px]">
          <thead className="border-b border-line bg-white/[0.02] text-[11.5px] uppercase tracking-wider text-smoke">
            <tr>
              <th className="px-5 py-3 font-medium">Student</th>
              <th className="px-3 py-3 font-medium">Course</th>
              <th className="px-3 py-3 font-medium">Submitted</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-5 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {registrations.map((r) => (
              <tr key={r.id} className={cn("transition hover:bg-white/[0.02]", r.status === "new" && "bg-gold/[0.03]")}>
                <td className="px-5 py-3.5">
                  <button type="button" onClick={() => open(r)} className="flex items-center gap-3 text-left">
                    <Avatar reg={r} className="h-11 w-9" />
                    <span className="min-w-0">
                      <span className="block font-medium text-paper hover:text-gold-soft">{r.name}</span>
                      <span className="block text-[12.5px] text-mist">{formatMobile(r.mobile)}</span>
                      <span className="block font-mono text-[11px] text-gold-soft">{r.registrationNo}</span>
                    </span>
                  </button>
                </td>
                <td className="px-3 py-3.5 text-mist">
                  {r.courseTitle}
                  {r.batchTime && <p className="text-[11.5px] text-smoke">{r.batchTime}</p>}
                  {r.city && <p className="text-[11.5px] text-smoke">{r.city}</p>}
                </td>
                <td className="px-3 py-3.5 text-mist">{formatDate(r.createdAt, true)}</td>
                <td className="px-3 py-3.5">
                  <StatusSelect reg={r} />
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex justify-end gap-1">
                    <a href={whatsappFor(r)} target="_blank" rel="noopener noreferrer" className="grid h-9 w-9 place-items-center rounded-full text-[#25D366] hover:bg-white/5" aria-label={`WhatsApp ${r.name}`} title="Contact on WhatsApp">
                      <WhatsAppIcon className="h-4 w-4" />
                    </a>
                    <button type="button" onClick={() => open(r)} className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-paper" aria-label="View registration" title="View">
                      <Eye className="h-4 w-4" />
                    </button>
                    <a href={`/admin/registrations/${r.id}/print`} target="_blank" rel="noopener noreferrer" className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-paper" aria-label="Print form" title="Print form">
                      <Printer className="h-4 w-4" />
                    </a>
                    <button type="button" onClick={() => remove(r)} className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-danger/10 hover:text-danger" aria-label="Delete registration" title="Delete">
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
        {registrations.map((r) => (
          <li key={r.id} className={cn("card p-4", r.status === "new" && "border-gold/25")}>
            <button type="button" onClick={() => open(r)} className="flex w-full min-w-0 items-center gap-3 text-left">
              <Avatar reg={r} className="h-12 w-10" />
              <span className="min-w-0">
                <span className="block truncate font-medium text-paper">{r.name}</span>
                <span className="block text-[12.5px] text-mist">{formatMobile(r.mobile)}</span>
                <span className="block truncate text-[12.5px] text-mist">{r.courseTitle}</span>
              </span>
            </button>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="min-w-0 text-[11.5px] text-smoke">
                <span className="font-mono text-gold-soft">{r.registrationNo}</span> · {formatDate(r.createdAt)}
              </span>
              <div className="flex items-center gap-1">
                <StatusSelect reg={r} />
                <a href={whatsappFor(r)} target="_blank" rel="noopener noreferrer" className="grid h-9 w-9 place-items-center rounded-full text-[#25D366]" aria-label="WhatsApp">
                  <WhatsAppIcon className="h-4 w-4" />
                </a>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Pagination">
          {page > 1 && (
            <Link href={pageHref(page - 1)} className="rounded-full border border-line px-4 py-2 text-sm text-mist hover:text-paper">
              Previous
            </Link>
          )}
          <span className="px-3 text-sm text-smoke">
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link href={pageHref(page + 1)} className="rounded-full border border-line px-4 py-2 text-sm text-mist hover:text-paper">
              Next
            </Link>
          )}
        </nav>
      )}

      <Modal open={Boolean(current)} onClose={() => setViewingId(null)} title={current ? `Registration ${current.registrationNo}` : "Registration"} size="lg">
        {current && (
          <div className="space-y-7 p-6 sm:p-8">
            <div className="flex items-start gap-5">
              <Avatar reg={current} className="h-28 w-[5.25rem] text-lg" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-2xl leading-tight text-paper">{current.name}</p>
                <p className="mt-1 text-[13px] text-mist">
                  {current.courseTitle}
                  {current.batchTime && ` · ${current.batchTime}`}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge tone={registrationTone[current.status]}>{REGISTRATION_STATUS_LABEL[current.status]}</Badge>
                  <span className="text-[11.5px] text-smoke">Submitted {formatDate(current.createdAt, true)}</span>
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              {[
                ["Father's / guardian's name", current.guardianName],
                ["Date of birth", formatDob(current.dob)],
                ["Gender", current.gender],
                ["Qualification", current.qualification],
                ["Mobile", formatMobile(current.mobile)],
                ["Parent / alternate mobile", current.alternateMobile ? formatMobile(current.alternateMobile) : ""],
                ["Email", current.email],
                ["Address", [current.address, `${current.city}, ${current.state} – ${current.pincode}`].join("\n")],
                ["Editing experience", current.experience],
                ["Software", current.software],
                ["Own laptop", current.laptop],
                ["Heard about us from", current.heardFrom],
              ].map(([k, val]) => (
                <div key={k} className={k === "Address" ? "sm:col-span-2" : undefined}>
                  <dt className="text-[11.5px] uppercase tracking-wider text-smoke">{k}</dt>
                  <dd className="mt-1 whitespace-pre-line break-words text-paper">{val || "—"}</dd>
                </div>
              ))}
            </dl>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11.5px] uppercase tracking-wider text-smoke">Aadhaar</p>
                <span className="inline-flex items-center gap-1.5 text-[11.5px] text-ok">
                  <Lock className="h-3 w-3" /> Stored encrypted · admins only
                </span>
              </div>
              <div className="mb-4">
                <AadhaarNumber kind="registration" id={current.id} last4={current.aadhaarLast4} hasFull={current.hasFullAadhaar} />
              </div>
              {current.aadhaarSource === "e-aadhaar" ? (
                <AadhaarImage base={`/api/admin/registrations/${current.id}`} side="front" label="e-Aadhaar (from PDF)" />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <AadhaarImage base={`/api/admin/registrations/${current.id}`} side="front" />
                  {current.hasAadhaarBack && <AadhaarImage base={`/api/admin/registrations/${current.id}`} side="back" />}
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-end">
              <Field label="Status">
                <StatusSelect reg={current} />
              </Field>
              {current.studentId ? (
                <p className="flex items-center gap-2 rounded-xl border border-ok/25 bg-ok/[0.06] px-4 py-2.5 text-[13px] text-ok">
                  <GraduationCap className="h-4 w-4" /> Added to Students
                  {current.enrolledAt && ` on ${formatDate(current.enrolledAt)}`} ·{" "}
                  <Link href={`/admin/students?q=${encodeURIComponent(current.mobile.slice(-10))}`} className="underline underline-offset-2">
                    View
                  </Link>
                </p>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  loading={enroll.pending}
                  icon={<GraduationCap className="h-4 w-4" />}
                  onClick={() => enroll.run(() => enrollRegistration(current.id))}
                  className="justify-self-start"
                >
                  Enroll – add to Students
                </Button>
              )}
            </div>

            <Field label="Internal notes" htmlFor="reg-notes" optional>
              <Textarea id="reg-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} placeholder="Fees, documents pending, follow-up…" />
            </Field>

            <div className="flex flex-wrap justify-between gap-2">
              <Button variant="danger" size="sm" onClick={() => remove(current)} icon={<Trash2 className="h-4 w-4" />}>
                Delete
              </Button>
              <div className="flex flex-wrap gap-2">
                <a href={`/admin/registrations/${current.id}/print`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-full border border-line-strong px-4 text-[13px] text-paper hover:border-gold/60">
                  <Printer className="h-4 w-4 text-gold" /> Print form
                </a>
                <a href={whatsappFor(current)} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-full border border-line-strong px-4 text-[13px] text-paper hover:border-[#25D366]/60">
                  <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> WhatsApp
                </a>
                <Button size="sm" loading={pending} onClick={() => run(() => updateRegistration(current.id, { notes }))}>
                  Save notes
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
