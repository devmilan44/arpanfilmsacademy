import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/admin/PageHeader";
import { ReviewsManager } from "@/components/admin/ReviewsManager";
import { getAllCourses, getReviews } from "@/lib/data/admin";

export const metadata = { title: "Student Reviews" };

async function Content({ searchParams }: { searchParams: PageProps<"/admin/reviews">["searchParams"] }) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const [{ reviews, counts }, courses] = await Promise.all([getReviews(status), getAllCourses()]);
  return (
    <ReviewsManager
      key={status}
      reviews={reviews}
      counts={counts}
      status={status}
      courses={courses.map((c) => ({ slug: c.slug, title: c.title }))}
    />
  );
}

export default function ReviewsPage(props: PageProps<"/admin/reviews">) {
  return (
    <>
      <PageHeader title="Student Reviews" description="Only approved reviews with publishing consent appear on the website." />
      <Suspense fallback={<PageSkeleton />}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
