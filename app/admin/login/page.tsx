import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { ApertureMark } from "@/components/layout/Logo";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata = { title: "Sign in" };

async function LoginGate({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const admin = await getCurrentAdmin().catch(() => null);
  if (admin) redirect("/admin");
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "";
  return <LoginForm next={next} />;
}

export default function LoginPage(props: PageProps<"/admin/login">) {
  return (
    <main className="grain relative grid min-h-dvh place-items-center overflow-hidden px-5 py-16">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_30%,rgb(201_169_110/0.12),transparent)]" />
      <div className="relative w-full max-w-sm">
        <div className="mb-10 text-center">
          <ApertureMark className="mx-auto h-10 w-10 text-gold" />
          <h1 className="display mt-5 text-4xl">Admin Studio</h1>
          <p className="mt-2 text-sm text-mist">Sign in to manage ARPAN FILMS ACADEMY</p>
        </div>
        <Suspense fallback={<div className="card h-72 animate-pulse" />}>
          <LoginGate searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
