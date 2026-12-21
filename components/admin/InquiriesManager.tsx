"use client";
import Link from "next/link";
import { useState } from "react";
import { Eye, Inbox, Trash2 } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/Brand";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { SelectMenu } from "@/components/ui/SelectMenu";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { deleteInquiry, updateInquiry } from "@/lib/actions/inquiries";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABEL, type InquiryStatus } from "@/lib/constants";
import { inquiryTone } from "@/lib/admin-ui";
import { formatMobile, waLink } from "@/lib/phone";
import { cn, formatDate } from "@/lib/utils";
import type { InquiryDTO } from "@/types";
import { useAdminAction } from "./useAdminAction";

const STATUS_DOT: Record<InquiryStatus, string> = {
  new: "bg-gold",
  contacted: "bg-sky-400",
  converted: "bg-ok",
  not_interested: "bg-smoke",
};

function StatusSelect({ inquiry }: { inquiry: InquiryDTO }) {
  const { run, pending } = useAdminAction();
  return (
    <SelectMenu
      size="sm"
      className="w-40"
      aria-label={`Status for ${inquiry.name}`}
      value={inquiry.status}
      disabled={pending}
      onChange={(v) => {
        if (v !== inquiry.status) void run(() => updateInquiry(inquiry.id, { status: v as InquiryStatus }));
      }}
      options={INQUIRY_STATUSES.map((s) => ({
        value: s,
        label: INQUIRY_STATUS_LABEL[s],
        icon: <span className={cn("h-2 w-2 shrink-0 rounded-full", STATUS_DOT[s])} />,
      }))}
    />
  );
}

function whatsappFor(i: InquiryDTO, academyName: string) {
  return waLink(
    i.mobile,
    `Hello ${i.name}, thank you for your interest in the ${i.courseTitle} course at ${academyName}. `,
  );
}

export function InquiriesManager({
  inquiries,
  page,
  pages,
  total,
  academyName,
  query,
}: {
  inquiries: InquiryDTO[];
  page: number;
  pages: number;
  total: number;
  academyName: string;
  query: string;
}) {
  const [viewing, setViewing] = useState<InquiryDTO | null>(null);
  const [notes, setNotes] = useState("");
  const { run, pending } = useAdminAction();
  const confirm = useConfirm();
  const current = viewing ? (inquiries.find((i) => i.id === viewing.id) ?? viewing) : null;

  async function remove(i: InquiryDTO) {
    const ok = await confirm({ title: `Delete inquiry from ${i.name}?`, description: "This cannot be undone." });
    if (ok) await run(() => deleteInquiry(i.id), { onSuccess: () => setViewing(null) });
  }

  const pageHref = (p: number) => {
    const sp = new URLSearchParams(query);
    sp.set("page", String(p));
    return `/admin/inquiries?${sp}`;
  };

  if (inquiries.length === 0) {
    return (
      <EmptyState
        icon={<Inbox className="h-5 w-5" />}
        title="No inquiries found"
        description={query ? "Try changing the search or filters." : "Inquiries submitted on the website will appear here."}
      />
    );
  }

  return (
    <>
      <p className="mb-3 text-[12.5px] text-smoke">{total} inquiries</p>

      {/* Desktop table */}
      <div className="card hidden overflow-hidden md:block">
        <table className="w-full text-left text-[13.5px]">
          <thead className="border-b border-line bg-white/[0.02] text-[11.5px] uppercase tracking-wider text-smoke">
            <tr>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-3 py-3 font-medium">Course</th>
              <th className="px-3 py-3 font-medium">Submitted</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-5 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {inquiries.map((i) => (
              <tr key={i.id} className={cn("transition hover:bg-white/[0.02]", i.status === "new" && "bg-gold/[0.03]")}>
                <td className="px-5 py-3.5">
                  <p className="font-medium text-paper">{i.name}</p>
                  <a href={`tel:${i.mobile}`} className="text-[12.5px] text-mist hover:text-paper">
                    {formatMobile(i.mobile)}
                  </a>
                </td>
                <td className="px-3 py-3.5 text-mist">
                  {i.courseTitle}
                  {i.demoSlot && <p className="text-[11.5px] text-gold-soft">Demo: {i.demoSlot}</p>}
                  {(i.software || i.preferredTime) && (
                    <p className="text-[11.5px] text-smoke">{[i.software, i.preferredTime].filter(Boolean).join(" · ")}</p>
                  )}
                </td>
                <td className="px-3 py-3.5 text-mist">{formatDate(i.createdAt, true)}</td>
                <td className="px-3 py-3.5">
                  <StatusSelect inquiry={i} />
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex justify-end gap-1">
                    <a
                      href={whatsappFor(i, academyName)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="grid h-9 w-9 place-items-center rounded-full text-[#25D366] hover:bg-white/5"
                      aria-label={`WhatsApp ${i.name}`}
                      title="Contact on WhatsApp"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setViewing(i);
                        setNotes(i.notes);
                      }}
                      className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-paper"
                      aria-label="View details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-danger/10 hover:text-danger"
                      aria-label="Delete inquiry"
                    >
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
        {inquiries.map((i) => (
          <li key={i.id} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <button type="button" className="min-w-0 text-left" onClick={() => { setViewing(i); setNotes(i.notes); }}>
                <p className="font-medium text-paper">{i.name}</p>
                <p className="text-[12.5px] text-mist">{formatMobile(i.mobile)}</p>
                <p className="mt-1 text-[12.5px] text-mist">{i.courseTitle}</p>
              </button>
              <Badge tone={inquiryTone[i.status]}>{INQUIRY_STATUS_LABEL[i.status]}</Badge>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[11.5px] text-smoke">{formatDate(i.createdAt, true)}</span>
              <div className="flex items-center gap-1">
                <StatusSelect inquiry={i} />
                <a href={whatsappFor(i, academyName)} target="_blank" rel="noopener noreferrer" className="grid h-9 w-9 place-items-center rounded-full text-[#25D366]" aria-label="WhatsApp">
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

      <Modal open={Boolean(current)} onClose={() => setViewing(null)} title="Inquiry details" size="md">
        {current && (
          <div className="space-y-5 p-6 sm:p-8">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              {[
                ["Name", current.name],
                ["Mobile", formatMobile(current.mobile)],
                ["Course", current.courseTitle],
                ["Software", current.software || "—"],
                ["Preferred time", current.preferredTime || "—"],
                ["Demo class", current.demoSlot || "—"],
                ["Submitted", formatDate(current.createdAt, true)],
                ["Source", current.source],
                ["WhatsApp alert", current.whatsappNotified ? "Delivered to academy" : "Not sent (API off or failed)"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[11.5px] uppercase tracking-wider text-smoke">{k}</dt>
                  <dd className="mt-1 text-paper">{v}</dd>
                </div>
              ))}
              <div>
                <dt className="text-[11.5px] uppercase tracking-wider text-smoke">Status</dt>
                <dd className="mt-1">
                  <StatusSelect inquiry={current} />
                </dd>
              </div>
            </dl>
            {current.message && (
              <div>
                <p className="text-[11.5px] uppercase tracking-wider text-smoke">Message</p>
                <p className="mt-1.5 whitespace-pre-line rounded-xl border border-line bg-coal p-4 text-sm leading-relaxed text-paper">
                  {current.message}
                </p>
              </div>
            )}
            <Field label="Internal notes" htmlFor="inq-notes" optional>
              <Textarea id="inq-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} />
            </Field>
            <div className="flex flex-wrap justify-between gap-2">
              <Button variant="danger" size="sm" onClick={() => remove(current)} icon={<Trash2 className="h-4 w-4" />}>
                Delete
              </Button>
              <div className="flex gap-2">
                <a href={whatsappFor(current, academyName)} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-full border border-line-strong px-4 text-[13px] text-paper hover:border-[#25D366]/60">
                  <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> WhatsApp
                </a>
                <Button size="sm" loading={pending} onClick={() => run(() => updateInquiry(current.id, { notes }))}>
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
