import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { ConfirmProvider } from "@/components/ui/ConfirmDialog";
import { getCurrentAdmin } from "@/lib/auth";
import { logoutAction } from "@/lib/actions/auth";
import { initials } from "@/lib/utils";

async function AdminBadge() {
  const admin = await getCurrentAdmin().catch(() => null);
  if (!admin) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold/15 text-[13px] font-semibold text-gold">
        {initials(admin.name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-paper">{admin.name}</p>
        <p className="truncate text-[11.5px] text-smoke">{admin.email}</p>
      </div>
      <form action={logoutAction}>
        <button type="submit" aria-label="Sign out" title="Sign out" className="grid h-8 w-8 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-danger">
          <LogOut className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <ConfirmProvider>
      <div className="lg:flex">
        <AdminSidebar
          footer={
            <Suspense fallback={<div className="h-16 animate-pulse rounded-2xl bg-white/[0.04]" />}>
              <AdminBadge />
            </Suspense>
          }
        />
        <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </ConfirmProvider>
  );
}
