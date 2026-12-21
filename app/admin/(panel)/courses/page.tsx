import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/admin/PageHeader";
import { CoursesManager } from "@/components/admin/CoursesManager";
import { getAllCourses } from "@/lib/data/admin";

export const metadata = { title: "Courses" };

async function Content() {
  return <CoursesManager courses={await getAllCourses()} />;
}

export default function CoursesAdminPage() {
  return (
    <>
      <PageHeader title="Courses" description="Course cards on the website and options in the inquiry and review forms." />
      <Suspense fallback={<PageSkeleton rows={2} />}>
        <Content />
      </Suspense>
    </>
  );
}
