import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/admin/PageHeader";
import { FilterBar } from "@/components/admin/FilterBar";
import { InquiriesManager } from "@/components/admin/InquiriesManager";
import { getAllCourses, getInquiries } from "@/lib/data/admin";
import { getSiteSettings } from "@/lib/data/public";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABEL } from "@/lib/constants";

export const metadata = { title: "Inquiries" };

async function Content({ searchParams }: { searchParams: PageProps<"/admin/inquiries">["searchParams"] }) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [data, courses, settings] = await Promise.all([
    getInquiries({ q: str("q"), course: str("course"), status: str("status"), page: Number(str("page")) || 1 }),
    getAllCourses(),
    getSiteSettings(),
  ]);
  const query = new URLSearchParams(
    Object.fromEntries(["q", "course", "status"].map((k) => [k, str(k)]).filter(([, v]) => v)),
  ).toString();

  return (
    <>
      <FilterBar
        selects={[
          { name: "course", label: "All courses", options: courses.map((c) => ({ value: c.slug, label: c.title })) },
          { name: "status", label: "All statuses", options: INQUIRY_STATUSES.map((s) => ({ value: s, label: INQUIRY_STATUS_LABEL[s] })) },
        ]}
      />
      <InquiriesManager {...data} academyName={settings.academyName} query={query} />
    </>
  );
}

export default function InquiriesPage(props: PageProps<"/admin/inquiries">) {
  return (
    <>
      <PageHeader title="Inquiries" description="Course inquiries from the website popup and enquiry buttons." />
      <Suspense fallback={<PageSkeleton />}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
