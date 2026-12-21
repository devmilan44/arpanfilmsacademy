"use client";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

/* ───────────── Local-date helpers (value format: "YYYY-MM-DD") ───────────── */

const pad = (n: number) => String(n).padStart(2, "0");

export function toISODate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Today in the user's local timezone (toISOString() would use UTC). */
export function todayISODate() {
  return toISODate(new Date());
}

/** A real calendar date or null (rejects 31/02, 00/05 …). */
function makeDate(y: number, m: number, d: number): Date | null {
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d ? dt : null;
}

function parseISODate(v: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
  return m ? makeDate(Number(m[1]), Number(m[2]), Number(m[3])) : null;
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Same day-of-month in another month, clamped (31 Jan + 1 month → 28/29 Feb). */
function addMonths(d: Date, n: number) {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** 6×7 grid of days for a month, weeks starting on Monday. */
function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - offset);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

const displayFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const labelFmt = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/* ───────────── Typed input (DD/MM/YYYY) ───────────── */

const toText = (iso: string) => {
  const d = parseISODate(iso);
  return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : "";
};

/**
 * Keep only digits and insert the slashes: "12032004" → "12/03/2004".
 * A separator typed after one digit pads it ("1/" → "01/"); pasted
 * "2004-03-12" (ISO) is turned round.
 */
function maskDate(raw: string, prev: string) {
  const iso = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(raw);
  if (iso) raw = `${iso[3].padStart(2, "0")}/${iso[2].padStart(2, "0")}/${iso[1]}`;
  raw = raw.replace(/^(\d)[/\-. ]/, "0$1/").replace(/^(\d{2})[/\-. ]+(\d)[/\-. ]/, "$1/0$2/");
  const adding = raw.length > prev.length;
  const d = raw.replace(/\D/g, "").slice(0, 8);
  let out = d.slice(0, 2);
  if (d.length > 2 || (adding && d.length === 2)) out += "/";
  out += d.slice(2, 4);
  if (d.length > 4 || (adding && d.length === 4)) out += "/";
  out += d.slice(4);
  return out;
}

function textToDate(text: string): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  return m ? makeDate(Number(m[3]), Number(m[2]), Number(m[1])) : null;
}

/* ───────────────────────────────── Component ───────────────────────────────── */

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
  /** Show a "Clear" action that sets the value to "". */
  clearable?: boolean;
  /** Inclusive bounds, "YYYY-MM-DD". */
  min?: string;
  max?: string;
  className?: string;
  "aria-label"?: string;
};

const PANEL_W = 308;
const PANEL_H = 380;

type View = "days" | "months" | "years";
type Position = { left: number; top?: number; bottom?: number; up: boolean };

/**
 * Date field: type the date as DD/MM/YYYY (slashes are added for you), or open
 * the calendar. The calendar jumps straight to any year or month from its
 * header and is rendered in a portal, so modals never clip it. Keyboard:
 * arrows move by day/week, PageUp/PageDown by month (Shift = year), Home/End to
 * the week's start/end, Enter selects, Escape steps back / closes.
 */
export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "DD/MM/YYYY",
  invalid,
  disabled,
  clearable,
  min,
  max,
  className,
  ...aria
}: Props) {
  const autoId = useId();
  const inputId = id ?? `date-${autoId}`;
  const dialogId = `${inputId}-dialog`;
  const titleId = `${inputId}-title`;
  const errorId = `${inputId}-format`;

  const selected = parseISODate(value);
  const minD = min ? parseISODate(min) : null;
  const maxD = max ? parseISODate(max) : null;
  const outOfRange = (d: Date) => Boolean((minD && d < minD) || (maxD && d > maxD));

  /** The value a piece of typed text stands for: a full, real, in-range date, else "". */
  const commit = (t: string) => {
    const d = textToDate(t);
    return d && !outOfRange(d) ? toISODate(d) : "";
  };

  // Typed text follows the value whenever it changes from outside (calendar pick, form reset).
  const [text, setText] = useState(() => toText(value));
  const [typedError, setTypedError] = useState<string | null>(null);
  const [syncedValue, setSyncedValue] = useState(value);
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value !== commit(text)) {
      setText(toText(value));
      setTypedError(null);
    }
  }

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("days");
  /** Where the calendar opens: the selected date, else today clamped into [min, max]. */
  const startDate = () => {
    if (selected) return selected;
    const now = new Date();
    if (maxD && now > maxD) return maxD;
    if (minD && now < minD) return minD;
    return now;
  };
  const [focus, setFocus] = useState<Date>(startDate);
  const [pos, setPos] = useState<Position | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const yearsRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

  const place = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const gap = 6;
    const below = window.innerHeight - r.bottom - gap;
    const up = below < PANEL_H + 8 && r.top > below;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - PANEL_W - 8));
    setPos({ left, up, ...(up ? { bottom: window.innerHeight - r.top + gap } : { top: r.bottom + gap }) });
  }, []);

  const switchView = (v: View) => {
    moveFocus.current = true;
    setView(v);
  };

  const openPicker = () => {
    if (disabled) return;
    place();
    const typed = textToDate(text);
    const start = typed && !outOfRange(typed) ? typed : startDate();
    setFocus(start);
    // Far from today (e.g. a date of birth): open on the year list for quick jumping.
    setView(!selected && !typed && Math.abs(start.getTime() - Date.now()) > 366 * 864e5 ? "years" : "days");
    moveFocus.current = true;
    setOpen(true);
  };

  const close = useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) inputRef.current?.focus({ preventScroll: true });
  }, []);

  const pick = (d: Date) => {
    if (outOfRange(d)) return;
    setTypedError(null);
    onChange(toISODate(d));
    close();
  };

  /* ── typing ── */

  function onType(e: ChangeEvent<HTMLInputElement>) {
    const next = maskDate(e.target.value, text);
    setText(next);
    setTypedError(next.length === 10 ? explain(next) : null);
    const iso = commit(next);
    if (iso !== value) onChange(iso);
    if (iso) setFocus(parseISODate(iso)!);
  }

  /** Explain what is wrong with the typed text, once the user leaves the field. */
  function explain(t: string): string | null {
    if (!t || commit(t)) return null;
    if (t.length < 10) return "Enter the full date as DD/MM/YYYY.";
    const d = textToDate(t);
    if (!d) return "That date doesn't exist. Check the day and month.";
    if (minD && d < minD) return `Date must be on or after ${displayFmt.format(minD)}.`;
    if (maxD && d > maxD) return `Date must be on or before ${displayFmt.format(maxD)}.`;
    return null;
  }

  function onFieldBlur(e: FocusEvent<HTMLDivElement>) {
    const to = e.relatedTarget as Node | null;
    if (to && (wrapRef.current?.contains(to) || panelRef.current?.contains(to))) return;
    setTypedError(explain(text));
  }

  // Follow the field while the page or a modal scrolls / resizes.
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
      if (wrapRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      close(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open, close]);

  // Move DOM focus to the focused day / month / year after opening, switching view or keyboard moves.
  useEffect(() => {
    if (!open || !moveFocus.current) return;
    moveFocus.current = false;
    const raf = requestAnimationFrame(() => {
      const el = panelRef.current?.querySelector<HTMLButtonElement>('[data-focus="true"]');
      if (!el) return;
      el.focus({ preventScroll: true });
      const list = yearsRef.current;
      if (view === "years" && list) list.scrollTop = el.offsetTop - list.clientHeight / 2 + el.offsetHeight / 2;
    });
    return () => cancelAnimationFrame(raf);
  }, [open, view, focus]);

  const goto = (d: Date) => {
    moveFocus.current = true;
    setFocus(d);
  };

  function onGridKey(e: KeyboardEvent<HTMLDivElement>) {
    const dow = (focus.getDay() + 6) % 7;
    const map: Record<string, () => Date> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      Home: () => addDays(focus, -dow),
      End: () => addDays(focus, 6 - dow),
      PageUp: () => addMonths(focus, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focus, e.shiftKey ? 12 : 1),
    };
    const next = map[e.key];
    if (next) {
      e.preventDefault();
      goto(next());
    }
  }

  /** Arrow keys inside the month / year grids. */
  function onCellsKey(e: KeyboardEvent<HTMLDivElement>, cols: number) {
    const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols } as Record<string, number>)[e.key];
    if (!step) return;
    const cells = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    let j = cells.indexOf(document.activeElement as HTMLButtonElement);
    if (j < 0) return;
    e.preventDefault();
    do {
      j += step;
    } while (cells[j]?.disabled);
    cells[j]?.focus();
  }

  function onPanelKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation(); // keep the surrounding modal open
      if (view !== "days") switchView("days");
      else close();
    } else if (e.key === "Tab") {
      // Keep focus inside the popover while it is open.
      const items = [...(panelRef.current?.querySelectorAll<HTMLElement>("[data-tabstop]") ?? [])].filter(
        (n) => !n.hasAttribute("disabled"),
      );
      if (!items.length) return;
      const i = items.indexOf(document.activeElement as HTMLElement);
      const nextIdx = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i === items.length - 1 ? 0 : i + 1;
      e.preventDefault();
      items[nextIdx].focus();
    }
  }

  const today = new Date();
  const year = focus.getFullYear();
  const month = focus.getMonth();
  const days = monthGrid(year, month);
  const yearFrom = minD ? minD.getFullYear() : today.getFullYear() - 100;
  const yearTo = maxD ? maxD.getFullYear() : today.getFullYear() + 20;
  const monthOff = (y: number, m: number) =>
    Boolean((minD && new Date(y, m + 1, 0) < minD) || (maxD && new Date(y, m, 1) > maxD));

  /** Move the calendar's focus to another month/year, kept inside [min, max]. */
  const clampFocus = (d: Date) => (minD && d < minD ? minD : maxD && d > maxD ? maxD : d);

  const navBtn =
    "grid h-8 w-8 place-items-center rounded-full text-mist transition-colors hover:bg-white/[0.06] hover:text-paper disabled:opacity-30";
  const headBtn = (active: boolean) =>
    cn(
      "flex items-center gap-1 rounded-lg px-2 py-1.5 font-display text-[18px] leading-none transition-colors hover:bg-white/[0.06]",
      active ? "bg-white/[0.07]" : "",
    );
  const cellBtn = (isSel: boolean, isCur: boolean) =>
    cn(
      "rounded-xl text-[13.5px] tabular-nums outline-none transition-colors",
      "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gold/80",
      "disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-transparent",
      isSel
        ? "bg-gold font-semibold text-ink hover:bg-[#b8955a]"
        : isCur
          ? "bg-white/[0.06] text-paper ring-1 ring-inset ring-gold/30"
          : "text-paper/80 hover:bg-white/[0.06]",
    );

  const prevDisabled =
    view === "days" ? Boolean(minD && new Date(year, month, 1) <= minD) : Boolean(minD && year <= minD.getFullYear());
  const nextDisabled =
    view === "days" ? Boolean(maxD && new Date(year, month + 1, 0) >= maxD) : Boolean(maxD && year >= maxD.getFullYear());

  return (
    <div ref={wrapRef} onBlur={onFieldBlur} className={cn("relative", className)}>
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        maxLength={10}
        placeholder={placeholder}
        value={text}
        onChange={onType}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            openPicker();
          } else if (e.key === "Enter") {
            // Don't submit the form with a half-typed date.
            const err = explain(text);
            if (err) {
              e.preventDefault();
              setTypedError(err);
            }
          }
        }}
        disabled={disabled}
        aria-label={aria["aria-label"]}
        aria-invalid={invalid || Boolean(typedError) || undefined}
        aria-describedby={typedError ? errorId : undefined}
        className={cn(
          "field h-12 pr-12 tabular-nums tracking-[0.04em]",
          (invalid || typedError) && "field-error",
          open && "border-gold/70 bg-coal shadow-[0_0_0_4px_rgb(201_169_110/0.08)]",
        )}
      />
      <button
        type="button"
        aria-label={selected ? `Change date, ${labelFmt.format(selected)}` : "Choose date from calendar"}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openPicker())}
        className={cn(
          "absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-lg text-mist transition-colors hover:bg-white/[0.06] hover:text-paper disabled:pointer-events-none",
          open && "text-gold",
        )}
      >
        <CalendarDays aria-hidden className="h-[18px] w-[18px]" />
      </button>
      {typedError && (
        <p id={errorId} role="alert" className="mt-2 text-[12.5px] text-danger">
          {typedError}
        </p>
      )}

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <motion.div
                ref={panelRef}
                id={dialogId}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onKeyDown={onPanelKey}
                initial={{ opacity: 0, y: pos.up ? 6 : -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: pos.up ? 4 : -4, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: "fixed",
                  left: pos.left,
                  top: pos.top,
                  bottom: pos.bottom,
                  width: PANEL_W,
                  transformOrigin: pos.up ? "bottom left" : "top left",
                }}
                className="z-[200] rounded-2xl border border-line-strong bg-raised/95 p-3 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.85)] backdrop-blur-xl"
              >
                <span id={titleId} className="sr-only" aria-live="polite">
                  {view === "years" ? "Choose year" : view === "months" ? `Choose month, ${year}` : `${MONTHS[month]} ${year}`}
                </span>

                {/* Header: month and year are separate, directly clickable */}
                <div className="flex items-center justify-between px-0.5 pb-2">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      data-tabstop
                      aria-label={`Month: ${MONTHS[month]}. Choose month`}
                      aria-pressed={view === "months"}
                      onClick={() => switchView(view === "months" ? "days" : "months")}
                      className={cn(headBtn(view === "months"), "text-paper")}
                    >
                      {MONTHS[month].slice(0, 3)}
                      <ChevronDown aria-hidden className={cn("h-3.5 w-3.5 text-mist transition-transform", view === "months" && "rotate-180")} />
                    </button>
                    <button
                      type="button"
                      data-tabstop
                      aria-label={`Year: ${year}. Choose year`}
                      aria-pressed={view === "years"}
                      onClick={() => switchView(view === "years" ? "days" : "years")}
                      className={cn(headBtn(view === "years"), "text-gold-soft")}
                    >
                      {year}
                      <ChevronDown aria-hidden className={cn("h-3.5 w-3.5 text-mist transition-transform", view === "years" && "rotate-180")} />
                    </button>
                  </div>
                  {view !== "years" && (
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        data-tabstop
                        aria-label={view === "days" ? "Previous month" : "Previous year"}
                        className={navBtn}
                        disabled={prevDisabled}
                        onClick={() => setFocus(addMonths(focus, view === "days" ? -1 : -12))}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        data-tabstop
                        aria-label={view === "days" ? "Next month" : "Next year"}
                        className={navBtn}
                        disabled={nextDisabled}
                        onClick={() => setFocus(addMonths(focus, view === "days" ? 1 : 12))}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="hairline mb-2" />

                {view === "days" && (
                  <div role="grid" aria-labelledby={titleId} onKeyDown={onGridKey}>
                    <div role="row" className="grid grid-cols-7">
                      {WEEKDAYS.map((w, i) => (
                        <span
                          key={w}
                          role="columnheader"
                          className={cn(
                            "grid h-8 place-items-center font-mono text-[10.5px] uppercase tracking-[0.12em]",
                            i >= 5 ? "text-gold/70" : "text-smoke",
                          )}
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                    {Array.from({ length: 6 }, (_, r) => (
                      <div role="row" key={r} className="grid grid-cols-7 gap-y-0.5">
                        {days.slice(r * 7, r * 7 + 7).map((d) => {
                          const inMonth = d.getMonth() === month;
                          const isSel = selected ? sameDay(d, selected) : false;
                          const isToday = sameDay(d, today);
                          const isFocus = sameDay(d, focus);
                          const off = outOfRange(d);
                          return (
                            <div role="gridcell" key={d.getTime()} aria-selected={isSel} className="grid place-items-center">
                              <button
                                type="button"
                                data-tabstop={isFocus || undefined}
                                data-focus={isFocus}
                                tabIndex={isFocus ? 0 : -1}
                                disabled={off}
                                aria-label={labelFmt.format(d)}
                                aria-current={isToday ? "date" : undefined}
                                onClick={() => pick(d)}
                                className={cn(
                                  "relative grid h-9 w-9 place-items-center rounded-full text-[13.5px] tabular-nums outline-none transition-colors duration-150",
                                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gold/80",
                                  isSel
                                    ? "bg-gold font-semibold text-ink hover:bg-[#b8955a]"
                                    : inMonth
                                      ? "text-paper/90 hover:bg-white/[0.07]"
                                      : "text-smoke/60 hover:bg-white/[0.04]",
                                  isToday && !isSel && "text-gold-soft ring-1 ring-inset ring-gold/40",
                                  off && "cursor-not-allowed line-through opacity-30 hover:bg-transparent",
                                )}
                              >
                                {d.getDate()}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}

                {view === "months" && (
                  <div
                    className="grid h-[262px] grid-cols-3 content-center gap-1.5"
                    role="group"
                    aria-label={`Months of ${year}`}
                    onKeyDown={(e) => onCellsKey(e, 3)}
                  >
                    {MONTHS.map((m, i) => {
                      const isSel = Boolean(selected && selected.getFullYear() === year && selected.getMonth() === i);
                      return (
                        <button
                          key={m}
                          type="button"
                          data-tabstop={i === month || undefined}
                          data-focus={i === month}
                          tabIndex={i === month ? 0 : -1}
                          disabled={monthOff(year, i)}
                          aria-label={`${m} ${year}`}
                          onClick={() => {
                            const last = new Date(year, i + 1, 0).getDate();
                            setFocus(clampFocus(new Date(year, i, Math.min(focus.getDate(), last))));
                            switchView("days");
                          }}
                          className={cn("h-14", cellBtn(isSel, i === month))}
                        >
                          {m.slice(0, 3)}
                        </button>
                      );
                    })}
                  </div>
                )}

                {view === "years" && (
                  <div
                    ref={yearsRef}
                    className="no-scrollbar relative grid h-[262px] grid-cols-4 content-start gap-1.5 overflow-y-auto overscroll-contain py-1"
                    role="group"
                    aria-label="Years"
                    onKeyDown={(e) => onCellsKey(e, 4)}
                  >
                    {Array.from({ length: yearTo - yearFrom + 1 }, (_, i) => yearFrom + i).map((y) => {
                      const isSel = selected?.getFullYear() === y;
                      return (
                        <button
                          key={y}
                          type="button"
                          data-tabstop={y === year || undefined}
                          data-focus={y === year}
                          tabIndex={y === year ? 0 : -1}
                          onClick={() => {
                            const last = new Date(y, month + 1, 0).getDate();
                            setFocus(clampFocus(new Date(y, month, Math.min(focus.getDate(), last))));
                            switchView("months");
                          }}
                          className={cn("h-11", cellBtn(isSel, y === year))}
                        >
                          {y}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Footer */}
                <div className="hairline mt-2" />
                <div className="flex items-center justify-between px-1 pt-2.5">
                  {clearable ? (
                    <button
                      type="button"
                      data-tabstop
                      onClick={() => {
                        setText("");
                        setTypedError(null);
                        onChange("");
                        close();
                      }}
                      className="rounded-lg px-2.5 py-1.5 text-[12.5px] text-mist transition-colors hover:bg-white/[0.05] hover:text-paper"
                    >
                      Clear
                    </button>
                  ) : (
                    <span className="px-1 text-[11.5px] text-smoke">Tip: you can type the date</span>
                  )}
                  {!outOfRange(today) && (
                    <button
                      type="button"
                      data-tabstop
                      onClick={() => pick(today)}
                      className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-gold transition-colors hover:bg-gold/10"
                    >
                      Today
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
