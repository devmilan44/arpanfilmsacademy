import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/admin/PageHeader";
import { FilterBar } from "@/components/admin/FilterBar";
import { RegistrationsManager } from "@/components/admin/RegistrationsManager";
import { getAllCourses, getRegistrations } from "@/lib/data/admin";
import { getSiteSettings } from "@/lib/data/public";
import { REGISTRATION_STATUSES, REGISTRATION_STATUS_LABEL } from "@/lib/constants";

export const metadata = { title: "Registrations" };

async function Content({ searchParams }: { searchParams: PageProps<"/admin/registrations">["searchParams"] }) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [data, courses, settings] = await Promise.all([
    getRegistrations({ q: str("q"), course: str("course"), status: str("status"), page: Number(str("page")) || 1 }),
    getAllCourses(),
    getSiteSettings(),
  ]);
  const query = new URLSearchParams(
    Object.fromEntries(["q", "course", "status"].map((k) => [k, str(k)]).filter(([, v]) => v)),
  ).toString();

  return (
    <>
      <FilterBar
        searchPlaceholder="Search by name, mobile or reg. no"
        selects={[
          { name: "course", label: "All courses", options: courses.map((c) => ({ value: c.slug, label: c.title })) },
          {
            name: "status",
            label: "All statuses",
            options: REGISTRATION_STATUSES.map((s) => ({ value: s, label: `${REGISTRATION_STATUS_LABEL[s]} (${data.counts[s]})` })),
          },
        ]}
      />
      <RegistrationsManager {...data} academyName={settings.academyName} query={query} />
    </>
  );
}

export default function RegistrationsPage(props: PageProps<"/admin/registrations">) {
  return (
    <>
      <PageHeader
        title="Registrations"
        description="Admission forms submitted on the website, with Aadhaar card copies (stored privately)."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
