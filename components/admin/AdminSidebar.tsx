"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  BookOpen,
  ClipboardList,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  Menu,
  MessageSquareQuote,
  Settings,
  Share2,
  Users,
  Clapperboard,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ApertureMark } from "@/components/layout/Logo";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/inquiries", label: "Inquiries", icon: Inbox },
  { href: "/admin/registrations", label: "Registrations", icon: ClipboardList },
  { href: "/admin/reviews", label: "Student Reviews", icon: MessageSquareQuote },
  { href: "/admin/students", label: "Students", icon: Users },
  { href: "/admin/reels", label: "Reels", icon: Clapperboard },
  { href: "/admin/courses", label: "Courses", icon: BookOpen },
  { href: "/admin/social", label: "Social Links", icon: Share2 },
  { href: "/admin/settings", label: "Website Settings", icon: Settings },
];

export function AdminSidebar({ footer }: { footer: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const nav = (
    <nav aria-label="Admin" className="flex flex-1 flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] transition",
              active ? "bg-gold/10 text-gold-soft" : "text-mist hover:bg-white/[0.04] hover:text-paper",
            )}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
            {label}
          </Link>
        );
      })}
      <Link
        href="/"
        target="_blank"
        className="mt-4 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] text-mist hover:bg-white/[0.04] hover:text-paper"
      >
        <ExternalLink className="h-[18px] w-[18px]" strokeWidth={1.7} /> View website
      </Link>
    </nav>
  );

  const brand = (
    <Link href="/admin" className="flex items-center gap-2.5">
      <ApertureMark className="h-7 w-7 text-gold" />
      <span className="leading-none">
        <span className="block font-display text-lg">ARPAN</span>
        <span className="block font-mono text-[8.5px] uppercase tracking-[0.3em] text-mist">Admin Studio</span>
      </span>
    </Link>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-line bg-ink/90 px-4 backdrop-blur lg:hidden">
        {brand}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid h-10 w-10 place-items-center rounded-full border border-line"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} aria-hidden />
          <aside className="admin-scroll absolute inset-y-0 left-0 flex w-72 flex-col overflow-y-auto border-r border-line bg-coal p-5">
            <div className="mb-8 flex items-center justify-between">
              {brand}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close navigation" className="text-mist">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
            <div className="mt-6">{footer}</div>
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="admin-scroll sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto border-r border-line bg-coal p-5 lg:flex">
        <div className="mb-10 px-1.5 pt-1">{brand}</div>
        {nav}
        <div className="mt-6">{footer}</div>
      </aside>
    </>
  );
}
