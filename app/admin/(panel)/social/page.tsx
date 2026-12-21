import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/admin/PageHeader";
import { SocialForm } from "@/components/admin/SocialForm";
import { getAdminSettings } from "@/lib/data/admin";

export const metadata = { title: "Social Links" };

async function Content() {
  return <SocialForm settings={await getAdminSettings()} />;
}

export default function SocialPage() {
  return (
    <>
      <PageHeader title="Social Links" description="Shown in the header, footer, and WhatsApp buttons across the website." />
      <Suspense fallback={<PageSkeleton rows={3} />}>
        <Content />
      </Suspense>
    </>
  );
}
