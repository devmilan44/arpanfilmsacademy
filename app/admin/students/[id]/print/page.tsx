/* eslint-disable @next/next/no-img-element -- printable page: Cloudinary photo + admin-only Aadhaar images */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getAllCourses, getFullAadhaar, getStudent } from "@/lib/data/admin";
import { getSiteSettings } from "@/lib/data/public";
import { maskAadhaar } from "@/lib/aadhaar";
import { STUDENT_STATUS_LABEL } from "@/lib/constants";
import { formatMobile } from "@/lib/phone";
import { formatDate, formatDob } from "@/lib/utils";
import { PrintButton } from "../../../registrations/[id]/print/PrintButton";

export const metadata = { title: "Print student form" };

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

async function Sheet({ params }: { params: PageProps<"/admin/students/[id]/print">["params"] }) {
  const { id } = await params;
  const [s, settings, courses, fullAadhaar] = await Promise.all([getStudent(id), getSiteSettings(), getAllCourses(), getFullAadhaar("student", id)]);
  if (!s) notFound();
  const course = courses.find((c) => c.slug === s.courseSlug)?.title ?? s.courseSlug;
  const img = (side: "front" | "back") => `/api/admin/students/${s.id}/aadhaar-${side}`;
  const place = [[s.city, s.state].filter(Boolean).join(", "), s.pincode].filter(Boolean).join(" – ");

  return (
    <div className="mx-auto max-w-[210mm] bg-white p-[12mm] text-black print:p-0">
      <header className="flex items-start justify-between gap-6 border-b-2 border-black pb-4">
        <div>
          <p className="text-2xl font-bold tracking-wide">{settings.academyName}</p>
          {settings.address && <p className="mt-1 max-w-md whitespace-pre-line text-[11px] text-neutral-600">{settings.address}</p>}
          {settings.phone && <p className="text-[11px] text-neutral-600">Phone: {formatMobile(settings.phone)}</p>}
          <p className="mt-3 inline-block border border-black px-3 py-1 text-[12px] font-bold uppercase tracking-[0.2em]">
            Student Admission Form
          </p>
          <div className="mt-3 flex flex-wrap gap-x-8 gap-y-1 text-[12px]">
            {s.registration && (
              <p>
                <span className="text-neutral-500">Reg. no:</span> <b className="font-mono">{s.registration.registrationNo}</b>
              </p>
            )}
            <p>
              <span className="text-neutral-500">Joined:</span> {s.joiningDate ? formatDate(s.joiningDate) : "—"}
            </p>
            <p>
              <span className="text-neutral-500">Status:</span> {STUDENT_STATUS_LABEL[s.status]}
            </p>
          </div>
        </div>
        <div className="grid h-[45mm] w-[35mm] shrink-0 place-items-center overflow-hidden border border-black">
          {s.photoUrl ? <img src={s.photoUrl} alt="" className="h-full w-full object-cover" /> : <span className="text-[10px] text-neutral-500">Photo</span>}
        </div>
      </header>

      <Heading n={1}>Personal details</Heading>
      <dl className="grid grid-cols-2 gap-x-6">
        <Row label="Student's full name" value={s.name} />
        <Row label="Father's / guardian's name" value={s.guardianName} />
        <Row label="Date of birth" value={s.dob ? formatDob(s.dob) : ""} />
        <Row label="Gender" value={s.gender} />
        <Row label="Qualification" value={s.qualification} />
      </dl>

      <Heading n={2}>Contact &amp; address</Heading>
      <dl className="grid grid-cols-2 gap-x-6">
        <Row label="Mobile" value={formatMobile(s.mobile)} />
        <Row label="Parent / alternate mobile" value={s.alternateMobile ? formatMobile(s.alternateMobile) : ""} />
        <Row label="Email" value={s.email} wide />
        <Row label="Address" value={[s.address, place].filter(Boolean).join("\n")} wide />
      </dl>

      <Heading n={3}>Course details</Heading>
      <dl className="grid grid-cols-2 gap-x-6">
        <Row label="Course" value={course} />
        <Row label="Batch time" value={s.batchTime} />
        <Row label="Editing experience" value={s.experience} />
        <Row label="Software" value={s.software} />
        <Row label="Own laptop" value={s.laptop} />
        <Row label="Heard about us from" value={s.heardFrom} />
      </dl>

      <Heading n={4}>Identity proof</Heading>
      <dl className="grid grid-cols-2 gap-x-6">
        <Row label="Aadhaar number" value={fullAadhaar ? fullAadhaar.replace(/(\d{4})(?=\d)/g, "$1 ") : maskAadhaar(s.aadhaarLast4)} />
      </dl>
      {s.aadhaarFrontId &&
        (s.aadhaarSource === "e-aadhaar" ? (
          <figure className="mt-3 break-inside-avoid border border-neutral-400 p-1">
            <img src={img("front")} alt="e-Aadhaar" className="mx-auto max-h-[230mm] w-auto object-contain" />
            <figcaption className="mt-1 text-center text-[9.5px] uppercase tracking-wider text-neutral-500">e-Aadhaar (from PDF)</figcaption>
          </figure>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-4 break-inside-avoid">
            {(s.aadhaarBackId ? (["front", "back"] as const) : (["front"] as const)).map((side) => (
              <figure key={side} className="border border-neutral-400 p-1">
                <img src={img(side)} alt={`Aadhaar ${side}`} className="aspect-[1.58] w-full object-contain" />
                <figcaption className="mt-1 text-center text-[9.5px] uppercase tracking-wider text-neutral-500">Aadhaar – {side}</figcaption>
              </figure>
            ))}
          </div>
        ))}

      {s.notes && (
        <>
          <Heading n={5}>Notes</Heading>
          <p className="whitespace-pre-line text-[12px]">{s.notes}</p>
        </>
      )}

      <div className="mt-14 grid grid-cols-2 gap-16 text-[11px] break-inside-avoid">
        <p className="border-t border-black pt-1 text-center">Student&apos;s signature</p>
        <p className="border-t border-black pt-1 text-center">Authorised signatory</p>
      </div>
    </div>
  );
}

export default function PrintStudentPage(props: PageProps<"/admin/students/[id]/print">) {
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
