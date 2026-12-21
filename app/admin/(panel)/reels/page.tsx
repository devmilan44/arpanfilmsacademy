import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/admin/PageHeader";
import { ReelsManager } from "@/components/admin/ReelsManager";
import { getAllReels } from "@/lib/data/admin";

export const metadata = { title: "Reels" };

async function Content() {
  const reels = await getAllReels();
  return <ReelsManager reels={reels} />;
}

export default function ReelsPage() {
  return (
    <>
      <PageHeader title="Reels" description="The homepage carousel shows enabled reels in this order." />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
