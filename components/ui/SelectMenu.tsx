"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export type SelectOption = { value: string; label: string; hint?: string; icon?: ReactNode };

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
  size?: "md" | "sm";
  className?: string;
  "aria-label"?: string;
  /** Lets the user pick the empty value again (e.g. "No preference"). */
  emptyOption?: string;
};

type Position = { left: number; width: number; top?: number; bottom?: number; maxHeight: number; up: boolean };

/**
 * Custom select: styled trigger + animated listbox rendered in a portal, so it
 * is never clipped by scrolling modals. Follows the WAI-ARIA combobox/listbox
 * pattern: focus stays on the trigger, arrow keys move the active option,
 * Enter/Space selects, Escape closes, typing jumps to matching options.
 */
export function SelectMenu({
  id,
  value,
  onChange,
  options,
  placeholder = "Select…",
  invalid,
  disabled,
  size = "md",
  className,
  emptyOption,
  ...aria
}: Props) {
  const autoId = useId();
  const triggerId = id ?? `select-${autoId}`;
  const listId = `${triggerId}-list`;
  const items: SelectOption[] = useMemo(
    () => (emptyOption ? [{ value: "", label: emptyOption }, ...options] : options),
    [emptyOption, options],
  );

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState<Position | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typeahead = useRef({ text: "", at: 0 });

  const selected = items.find((o) => o.value === value && (o.value !== "" || emptyOption));

  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const gap = 6;
    const below = window.innerHeight - r.bottom - gap - 8;
    const above = r.top - gap - 8;
    const wanted = Math.min(300, items.length * 44 + 12);
    const up = below < Math.min(wanted, 200) && above > below;
    setPos({
      left: r.left,
      width: Math.max(r.width, size === "sm" ? 180 : 0),
      maxHeight: Math.max(120, Math.min(300, up ? above : below)),
      up,
      ...(up ? { bottom: window.innerHeight - r.top + gap } : { top: r.bottom + gap }),
    });
  }, [items.length, size]);

  const openMenu = useCallback(() => {
    if (disabled) return;
    place();
    const idx = items.findIndex((o) => o.value === value);
    setActive(idx >= 0 ? idx : 0);
    setOpen(true);
  }, [disabled, items, place, value]);

  const close = useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const choose = (idx: number) => {
    const opt = items[idx];
    if (!opt) return;
    onChange(opt.value);
    close();
  };

  // Keep the popover attached while the page or a modal scrolls / resizes.
  useLayoutEffect(() => {
    if (!open) return;
    const onMove = () => place();
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open, place]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || listRef.current?.contains(t)) return;
      close(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open, close]);

  // Keep the active option in view.
  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    const last = items.length - 1;
    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp": {
        e.preventDefault();
        if (!open) return openMenu();
        const step = e.key === "ArrowDown" ? 1 : -1;
        setActive((a) => Math.min(last, Math.max(0, a + step)));
        return;
      }
      case "Home":
      case "End":
        if (!open) return;
        e.preventDefault();
        setActive(e.key === "Home" ? 0 : last);
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        if (open) choose(active);
        else openMenu();
        return;
      case "Escape":
        if (open) {
          e.preventDefault();
          e.stopPropagation(); // don't close the surrounding modal
          close();
        }
        return;
      case "Tab":
        if (open) close(false);
        return;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const now = Date.now();
          const t = typeahead.current;
          t.text = now - t.at > 600 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
          t.at = now;
          const start = open ? active + 1 : 0;
          const order = [...items.keys()].map((i) => (i + start) % items.length);
          const hit = order.find((i) => items[i].label.toLowerCase().startsWith(t.text));
          if (hit !== undefined) {
            if (open) setActive(hit);
            else onChange(items[hit].value);
          }
        }
    }
  }

  const heights = size === "sm" ? "h-9 rounded-lg px-3 text-[12.5px]" : "h-12 rounded-xl px-4 text-[15px]";

  return (
    <>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-label={aria["aria-label"]}
        disabled={disabled}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onKeyDown}
        className={cn(
          "group flex w-full items-center justify-between gap-3 border bg-coal/80 text-left outline-none transition-[border-color,background-color,box-shadow] duration-200",
          heights,
          open
            ? "border-gold/70 bg-coal shadow-[0_0_0_4px_rgb(201_169_110/0.08)]"
            : invalid
              ? "border-danger/70"
              : "border-line-strong hover:border-gold/40",
          "focus-visible:border-gold/70 disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
      >
        <span className={cn("flex min-w-0 items-center gap-2.5 truncate", !selected && "text-smoke")}>
          {selected?.icon}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            "shrink-0 text-mist transition-transform duration-300 ease-[var(--ease-cinema)] group-hover:text-paper",
            size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4",
            open && "rotate-180 text-gold",
          )}
        />
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <motion.ul
                ref={listRef}
                id={listId}
                role="listbox"
                aria-labelledby={triggerId}
                tabIndex={-1}
                initial={{ opacity: 0, y: pos.up ? 6 : -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: pos.up ? 4 : -4, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: "fixed",
                  left: pos.left,
                  width: pos.width,
                  top: pos.top,
                  bottom: pos.bottom,
                  maxHeight: pos.maxHeight,
                  transformOrigin: pos.up ? "bottom" : "top",
                }}
                className="admin-scroll z-[200] overflow-y-auto rounded-2xl border border-line-strong bg-raised/95 p-1.5 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.85)] backdrop-blur-xl"
              >
                {items.map((o, i) => {
                  const isSel = o.value === value && (o.value !== "" || Boolean(emptyOption));
                  return (
                    <li
                      key={o.value || "__empty"}
                      id={`${listId}-${i}`}
                      data-index={i}
                      role="option"
                      aria-selected={isSel}
                      onPointerEnter={() => setActive(i)}
                      onPointerDown={(e) => e.preventDefault()} // keep focus on the trigger
                      onClick={() => choose(i)}
                      className={cn(
                        "flex cursor-pointer select-none items-center justify-between gap-3 rounded-xl px-3.5 transition-colors duration-150",
                        size === "sm" ? "py-2 text-[12.5px]" : "py-2.5 text-[14.5px]",
                        i === active ? "bg-white/[0.06] text-paper" : "text-paper/80",
                        isSel && "text-gold-soft",
                        o.value === "" && emptyOption && !isSel && "text-mist",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {o.icon}
                        <span className="min-w-0">
                          <span className="block truncate">{o.label}</span>
                          {o.hint && <span className="block truncate text-[11.5px] text-smoke">{o.hint}</span>}
                        </span>
                      </span>
                      {isSel && <Check className="h-4 w-4 shrink-0 text-gold" aria-hidden />}
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
