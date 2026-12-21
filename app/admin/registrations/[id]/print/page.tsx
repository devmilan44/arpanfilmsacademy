/* eslint-disable @next/next/no-img-element -- printable page: Cloudinary photo + admin-only Aadhaar images */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getFullAadhaar, getRegistration } from "@/lib/data/admin";
import { getSiteSettings } from "@/lib/data/public";
import { maskAadhaar } from "@/lib/aadhaar";
import { formatMobile } from "@/lib/phone";
import { formatDate, formatDob } from "@/lib/utils";
import { PrintButton } from "./PrintButton";

export const metadata = { title: "Print registration" };

function Row({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2 border-b border-neutral-300 py-2" : "border-b border-neutral-300 py-2"}>
      <dt className="text-[9.5px] font-semibold uppercase tracking-wider text-neutral-500">{label}</dt>
      <dd className="mt-0.5 min-h-5 whitespace-pre-line text-[13px] text-black">{value || "—"}</dd>
    </div>
  );
}

function Heading({ n, children }: { n: number; children: string }) {
  return (
    <h2 className="mb-1 mt-6 bg-neutral-100 px-2 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-black">
      {n}. {children}
    </h2>
  );
}

async function Sheet({ params }: { params: PageProps<"/admin/registrations/[id]/print">["params"] }) {
  const { id } = await params;
  const [r, settings, fullAadhaar] = await Promise.all([getRegistration(id), getSiteSettings(), getFullAadhaar("registration", id)]);
  if (!r) notFound();

  return (
    <div className="mx-auto max-w-[210mm] bg-white p-[12mm] text-black print:p-0">
      <header className="flex items-start justify-between gap-6 border-b-2 border-black pb-4">
        <div>
          <p className="text-2xl font-bold tracking-wide">{settings.academyName}</p>
          {settings.address && <p className="mt-1 max-w-md whitespace-pre-line text-[11px] text-neutral-600">{settings.address}</p>}
          {settings.phone && <p className="text-[11px] text-neutral-600">Phone: {formatMobile(settings.phone)}</p>}
          <p className="mt-3 inline-block border border-black px-3 py-1 text-[12px] font-bold uppercase tracking-[0.2em]">
            Student Registration Form
          </p>
          <div className="mt-3 flex gap-8 text-[12px]">
            <p>
              <span className="text-neutral-500">Reg. no:</span> <b className="font-mono">{r.registrationNo}</b>
            </p>
            <p>
              <span className="text-neutral-500">Date:</span> {formatDate(r.createdAt)}
            </p>
          </div>
        </div>
        <div className="grid h-[45mm] w-[35mm] shrink-0 place-items-center overflow-hidden border border-black">
          {r.photoUrl ? (
            <img src={r.photoUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-[10px] text-neutral-500">Photo</span>
          )}
        </div>
      </header>

      <Heading n={1}>Personal details</Heading>
      <dl className="grid grid-cols-2 gap-x-6">
        <Row label="Student's full name" value={r.name} />
        <Row label="Father's / guardian's name" value={r.guardianName} />
        <Row label="Date of birth" value={formatDob(r.dob)} />
        <Row label="Gender" value={r.gender} />
        <Row label="Qualification" value={r.qualification} />
      </dl>

      <Heading n={2}>Contact &amp; address</Heading>
      <dl className="grid grid-cols-2 gap-x-6">
        <Row label="Mobile" value={formatMobile(r.mobile)} />
        <Row label="Parent / alternate mobile" value={r.alternateMobile ? formatMobile(r.alternateMobile) : ""} />
        <Row label="Email" value={r.email} wide />
        <Row label="Address" value={`${r.address}\n${r.city}, ${r.state} – ${r.pincode}`} wide />
      </dl>

      <Heading n={3}>Course details</Heading>
      <dl className="grid grid-cols-2 gap-x-6">
        <Row label="Course" value={r.courseTitle} />
        <Row label="Batch time" value={r.batchTime} />
        <Row label="Editing experience" value={r.experience} />
        <Row label="Software" value={r.software} />
        <Row label="Own laptop" value={r.laptop} />
        <Row label="Heard about us from" value={r.heardFrom} />
      </dl>

      <Heading n={4}>Identity proof</Heading>
      <dl className="grid grid-cols-2 gap-x-6">
        <Row label="Aadhaar number" value={fullAadhaar ? fullAadhaar.replace(/(\d{4})(?=\d)/g, "$1 ") : maskAadhaar(r.aadhaarLast4)} />
      </dl>
      {r.aadhaarSource === "e-aadhaar" ? (
        <figure className="mt-3 break-inside-avoid border border-neutral-400 p-1">
          <img src={`/api/admin/registrations/${r.id}/aadhaar-front`} alt="e-Aadhaar" className="mx-auto max-h-[230mm] w-auto object-contain" />
          <figcaption className="mt-1 text-center text-[9.5px] uppercase tracking-wider text-neutral-500">e-Aadhaar (from PDF)</figcaption>
        </figure>
      ) : (
      <div className="mt-3 grid grid-cols-2 gap-4 break-inside-avoid">
        {(r.hasAadhaarBack ? (["front", "back"] as const) : (["front"] as const)).map((side) => (
          <figure key={side} className="border border-neutral-400 p-1">
            <img src={`/api/admin/registrations/${r.id}/aadhaar-${side}`} alt={`Aadhaar ${side}`} className="aspect-[1.58] w-full object-contain" />
            <figcaption className="mt-1 text-center text-[9.5px] uppercase tracking-wider text-neutral-500">Aadhaar – {side}</figcaption>
          </figure>
        ))}
      </div>
      )}

      <Heading n={5}>Declaration</Heading>
      <p className="text-[11.5px] leading-relaxed">
        I hereby declare that the information given above is true and correct to the best of my knowledge. (Accepted online
        on {formatDate(r.createdAt, true)}.)
      </p>
      <div className="mt-14 grid grid-cols-2 gap-16 text-[11px] break-inside-avoid">
        <p className="border-t border-black pt-1 text-center">Student&apos;s signature</p>
        <p className="border-t border-black pt-1 text-center">Authorised signatory</p>
      </div>
    </div>
  );
}

export default function PrintRegistrationPage(props: PageProps<"/admin/registrations/[id]/print">) {
  return (
    <div className="min-h-dvh bg-neutral-200 py-8 print:bg-white print:py-0">
      <style>{`@page { size: A4; margin: 12mm; } @media print { body { background: #fff !important; } }`}</style>
      <div className="mx-auto mb-4 flex max-w-[210mm] justify-end print:hidden">
        <PrintButton />
      </div>
      <Suspense fallback={<div className="mx-auto h-[297mm] max-w-[210mm] animate-pulse bg-white" />}>
        <Sheet params={props.params} />
      </Suspense>
    </div>
  );
}
