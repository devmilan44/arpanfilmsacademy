"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { cn } from "@/lib/utils";
import { SelectMenu } from "@/components/ui/SelectMenu";

/** URL-driven filters (search + selects) so results are shareable and server-filtered. */
export function FilterBar({
  searchPlaceholder = "Search by name or mobile",
  selects,
}: {
  searchPlaceholder?: string;
  selects: { name: string; label: string; options: { value: string; label: string }[] }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  const push = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    start(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };

  useEffect(() => {
    if ((params.get("q") ?? "") === q) return;
    const t = setTimeout(() => push({ q }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const active = Boolean(params.get("q") || selects.some((s) => params.get(s.name)));

  return (
    <div className={cn("mb-5 flex flex-col gap-2 sm:flex-row", pending && "opacity-70")}>
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-smoke" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={searchPlaceholder}
          className="field h-12 py-0 pl-10"
          aria-label="Search"
        />
      </div>
      {selects.map((s) => (
        <div key={s.name} className="sm:w-56">
          <SelectMenu
            aria-label={s.label}
            value={params.get(s.name) ?? ""}
            onChange={(v) => push({ [s.name]: v })}
            placeholder={s.label}
            emptyOption={s.label}
            options={s.options}
          />
        </div>
      ))}
      {active && (
        <button
          type="button"
          onClick={() => {
            setQ("");
            start(() => router.replace(pathname, { scroll: false }));
          }}
          className="flex h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-sm text-mist hover:text-paper"
        >
          <X className="h-4 w-4" /> Clear
        </button>
      )}
    </div>
  );
}
