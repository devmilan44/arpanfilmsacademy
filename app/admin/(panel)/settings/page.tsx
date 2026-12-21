import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/admin/PageHeader";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { getAdminSettings } from "@/lib/data/admin";

export const metadata = { title: "Website Settings" };

async function Content() {
  return <SettingsForm settings={await getAdminSettings()} />;
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Website Settings" description="Brand, homepage hero, contact details and footer. Course content lives under Courses." />
      <Suspense fallback={<PageSkeleton rows={4} />}>
        <Content />
      </Suspense>
    </>
  );
}
