import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/admin/PageHeader";
import { FilterBar } from "@/components/admin/FilterBar";
import { StudentsManager } from "@/components/admin/StudentsManager";
import { getAllCourses, getStudents } from "@/lib/data/admin";
import { getSiteSettings } from "@/lib/data/public";
import { STUDENT_STATUSES, STUDENT_STATUS_LABEL } from "@/lib/constants";
import { siteUrl } from "@/lib/utils";

export const metadata = { title: "Students" };

async function Content({ searchParams }: { searchParams: PageProps<"/admin/students">["searchParams"] }) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [students, courses, settings] = await Promise.all([
    getStudents({ q: str("q"), course: str("course"), status: str("status") }),
    getAllCourses(),
    getSiteSettings(),
  ]);
  const options = courses.map((c) => ({ slug: c.slug, title: c.title }));
  return (
    <>
      <FilterBar
        selects={[
          { name: "course", label: "All courses", options: options.map((c) => ({ value: c.slug, label: c.title })) },
          { name: "status", label: "All statuses", options: STUDENT_STATUSES.map((s) => ({ value: s, label: STUDENT_STATUS_LABEL[s] })) },
        ]}
      />
      <StudentsManager students={students} courses={options} reviewLink={`${siteUrl()}/submit-review`} academyName={settings.academyName} />
    </>
  );
}

export default function StudentsPage(props: PageProps<"/admin/students">) {
  return (
    <>
      <PageHeader title="Students" description="Your enrolled students, their course, status and review submission." />
      <Suspense fallback={<PageSkeleton />}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
