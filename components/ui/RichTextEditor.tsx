"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bold, Highlighter, Italic, RemoveFormatting } from "lucide-react";
import { parseRich, stripRich, type RichNode } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

const HL = "rgba(201, 169, 110, 0.35)";

/* ───────── stored text (**b**, _i_, ==mark==, ^^big^^, ~~small~~) ⇄ editor HTML ───────── */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function nodesToHtml(nodes: RichNode[]): string {
  return nodes
    .map((n) => {
      if (typeof n === "string") return esc(n).replace(/\n/g, "<br>");
      const inner = nodesToHtml(n.children);
      if (n.type === "b") return `<b>${inner}</b>`;
      if (n.type === "i") return `<i>${inner}</i>`;
      if (n.type === "big") return `<font size="5">${inner}</font>`;
      if (n.type === "small") return `<font size="2">${inner}</font>`;
      return `<span style="background-color: ${HL}">${inner}</span>`;
    })
    .join("");
}

type Size = "s" | "n" | "l";
type Run = { text: string; b: boolean; i: boolean; m: boolean; z: Size };
const PLAIN: Omit<Run, "text"> = { b: false, i: false, m: false, z: "n" };

/** The size an element sets, if any: <font size> (from the toolbar) or an inline font-size. */
function sizeOf(el: HTMLElement): Size | null {
  if (el.tagName === "FONT" && el.getAttribute("size")) {
    const n = Number(el.getAttribute("size"));
    return n <= 2 ? "s" : n >= 4 ? "l" : "n";
  }
  const fs = el.style.fontSize;
  if (!fs) return null;
  if (/^(xx-small|x-small|small|smaller)$/.test(fs)) return "s";
  if (/^(large|x-large|xx-large|xxx-large|larger)$/.test(fs)) return "l";
  const em = /^([\d.]+)(em|rem)$/.exec(fs);
  if (em) return Number(em[1]) < 0.95 ? "s" : Number(em[1]) > 1.1 ? "l" : "n";
  return "n";
}
const BLOCK = new Set(["DIV", "P", "LI", "H1", "H2", "H3", "H4", "BLOCKQUOTE"]);
const noBg = (v: string) => !v || v === "transparent" || v === "initial" || v === "inherit" || /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(v);

/** Reads the editor into runs of equally formatted text (the nearest style wins), then writes markers. */
function serialize(root: HTMLElement): string {
  const runs: Run[] = [];
  const push = (text: string, f: Omit<Run, "text">) => runs.push({ text, ...f });
  const endsWithNewline = () => runs.length === 0 || runs[runs.length - 1].text.endsWith("\n");

  const walk = (node: Node, f: Omit<Run, "text">) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = (node.textContent ?? "").replace(/ /g, " ");
      if (t) push(t, f);
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === "BR") {
      push("\n", PLAIN);
      return;
    }
    const g = { ...f };
    const tag = node.tagName;
    if (tag === "B" || tag === "STRONG") g.b = true;
    if (tag === "I" || tag === "EM") g.i = true;
    if (tag === "MARK") g.m = true;
    const st = node.style;
    if (st.fontWeight) g.b = st.fontWeight === "bold" || st.fontWeight === "bolder" || Number(st.fontWeight) >= 600;
    if (st.fontStyle) g.i = st.fontStyle === "italic" || st.fontStyle === "oblique";
    if (st.backgroundColor) g.m = !noBg(st.backgroundColor);
    const z = sizeOf(node);
    if (z) g.z = z;
    const block = BLOCK.has(tag);
    if (block && !endsWithNewline()) push("\n", PLAIN);
    node.childNodes.forEach((c) => walk(c, g));
  };
  root.childNodes.forEach((c) => walk(c, PLAIN));

  // Merge neighbours with the same formatting.
  const merged: Run[] = [];
  for (const r of runs) {
    const prev = merged[merged.length - 1];
    if (prev && prev.b === r.b && prev.i === r.i && prev.m === r.m && prev.z === r.z) prev.text += r.text;
    else merged.push({ ...r });
  }
  const wordChar = /[\p{L}\p{N}_]/u;
  return merged
    .map((r, idx) => {
      // _italic_ only works at word edges (so handles like @my_name stay intact):
      // italic in the middle of a word is dropped rather than saved as stray "_".
      const before = /^\s/.test(r.text) ? " " : (merged[idx - 1]?.text.slice(-1) ?? "");
      const after = /\s$/.test(r.text) ? " " : (merged[idx + 1]?.text.charAt(0) ?? "");
      const italic = r.i && !wordChar.test(before) && !wordChar.test(after);
      if (!r.b && !italic && !r.m && r.z === "n") return r.text;
      return r.text
        .split("\n")
        .map((line) => {
          const [, lead, core, trail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(line)!;
          if (!core) return line;
          let s = core;
          if (italic) s = `_${s}_`;
          if (r.b) s = `**${s}**`;
          if (r.m) s = `==${s}==`;
          if (r.z === "l") s = `^^${s}^^`;
          if (r.z === "s") s = `~~${s}~~`;
          return lead + s + trail;
        })
        .join("\n");
    })
    .join("")
    .replace(/\n+$/, "");
}

/* ───────────────────────────────── component ───────────────────────────────── */

function ToolButton({ label, active, onPress, children }: { label: string; active?: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      // Keep the text selection: act on mousedown and never take focus from the editor.
      onMouseDown={(e) => {
        e.preventDefault();
        onPress();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPress();
        }
      }}
      className={cn(
        "grid h-8 w-8 place-items-center rounded-lg transition",
        active ? "bg-gold/20 text-gold-soft" : "text-mist hover:bg-white/[0.06] hover:text-paper",
      )}
    >
      {children}
    </button>
  );
}

/**
 * Small WYSIWYG editor for review text: select words, then make them bold,
 * italic or highlighted. Stores plain text with simple marks, so the value is
 * safe and works everywhere a plain string does.
 */
export function RichTextEditor({
  id,
  value,
  onChange,
  maxLength = 2000,
  placeholder,
  invalid,
  minHeight = 140,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  placeholder?: string;
  invalid?: boolean;
  minHeight?: number;
  "aria-label"?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<string | null>(null);
  const [active, setActive] = useState<{ b: boolean; i: boolean; m: boolean; z: Size }>({ b: false, i: false, m: false, z: "n" });
  const [empty, setEmpty] = useState(!value);
  const [length, setLength] = useState(value.length);

  // Load the value into the editor, unless it's the text we just emitted while typing.
  useEffect(() => {
    if (!ref.current || value === last.current) return;
    ref.current.innerHTML = nodesToHtml(parseRich(value));
    last.current = value;
    setEmpty(!stripRich(value).trim());
    setLength(value.length);
  }, [value]);

  const readActive = () => {
    const el = ref.current;
    const sel = document.getSelection();
    if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) return null;
    const f = { b: false, i: false, m: false, z: "n" as Size };
    const seen = { b: false, i: false, m: false, z: false };
    for (let n: Node | null = sel.anchorNode; n && n !== el; n = n.parentNode) {
      if (!(n instanceof HTMLElement)) continue;
      const st = n.style;
      if (!seen.b && (n.tagName === "B" || n.tagName === "STRONG" || st.fontWeight)) {
        seen.b = true;
        f.b = n.tagName === "B" || n.tagName === "STRONG" || st.fontWeight === "bold" || Number(st.fontWeight) >= 600;
      }
      if (!seen.i && (n.tagName === "I" || n.tagName === "EM" || st.fontStyle)) {
        seen.i = true;
        f.i = n.tagName === "I" || n.tagName === "EM" || st.fontStyle === "italic";
      }
      const z = sizeOf(n);
      if (!seen.z && z) {
        seen.z = true;
        f.z = z;
      }
      if (!seen.m && (n.tagName === "MARK" || st.backgroundColor)) {
        seen.m = true;
        f.m = n.tagName === "MARK" || !noBg(st.backgroundColor);
      }
    }
    setActive(f);
    return f;
  };

  useEffect(() => {
    document.addEventListener("selectionchange", readActive);
    return () => document.removeEventListener("selectionchange", readActive);
  }, []);

  const emit = () => {
    if (!ref.current) return;
    const text = serialize(ref.current);
    last.current = text;
    setEmpty(!stripRich(text).trim());
    setLength(text.length);
    onChange(text);
  };

  const exec = (kind: "b" | "i" | "m" | "clear" | Size) => {
    ref.current?.focus();
    if (kind === "s" || kind === "n" || kind === "l") {
      document.execCommand("styleWithCSS", false, "false");
      document.execCommand("fontSize", false, kind === "s" ? "2" : kind === "l" ? "5" : "3");
    }
    if (kind === "m" || kind === "clear") {
      document.execCommand("styleWithCSS", false, "true");
      document.execCommand("hiliteColor", false, kind === "m" && !(readActive() ?? active).m ? HL : "transparent");
      document.execCommand("styleWithCSS", false, "false");
    }
    if (kind === "clear") document.execCommand("removeFormat");
    if (kind === "b") document.execCommand("bold");
    if (kind === "i") document.execCommand("italic");
    emit();
    readActive();
  };

  return (
    <div
      className={cn(
        "field overflow-hidden p-0 focus-within:border-gold/60",
        invalid && "field-error",
      )}
    >
      <div role="toolbar" aria-label="Text formatting" className="flex items-center gap-0.5 border-b border-line px-2 py-1.5">
        <ToolButton label="Bold (Ctrl+B)" active={active.b} onPress={() => exec("b")}>
          <Bold className="h-4 w-4" strokeWidth={2.5} />
        </ToolButton>
        <ToolButton label="Italic (Ctrl+I)" active={active.i} onPress={() => exec("i")}>
          <Italic className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Highlight (Ctrl+Shift+H)" active={active.m} onPress={() => exec("m")}>
          <Highlighter className="h-4 w-4" />
        </ToolButton>
        <span className="mx-1 h-5 w-px bg-line" />
        <div role="group" aria-label="Text size" className="flex items-end gap-0.5">
          <ToolButton label="Small text" active={active.z === "s"} onPress={() => exec("s")}>
            <span className="font-display text-[11px] font-semibold leading-none">A</span>
          </ToolButton>
          <ToolButton label="Normal text" active={active.z === "n"} onPress={() => exec("n")}>
            <span className="font-display text-[14px] font-semibold leading-none">A</span>
          </ToolButton>
          <ToolButton label="Large text" active={active.z === "l"} onPress={() => exec("l")}>
            <span className="font-display text-[18px] font-semibold leading-none">A</span>
          </ToolButton>
        </div>
        <span className="mx-1 h-5 w-px bg-line" />
        <ToolButton label="Clear formatting" onPress={() => exec("clear")}>
          <RemoveFormatting className="h-4 w-4" />
        </ToolButton>
        <span className={cn("ml-auto pr-1 font-mono text-[11px]", length > maxLength ? "text-danger" : "text-smoke")}>
          {length}/{maxLength}
        </span>
      </div>
      <div className="relative">
        {empty && placeholder && (
          <p aria-hidden className="pointer-events-none absolute left-4 top-3 text-[15px] text-smoke">
            {placeholder}
          </p>
        )}
        <div
          ref={ref}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-label={ariaLabel}
          aria-invalid={invalid || undefined}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          style={{ minHeight }}
          className="max-h-[420px] overflow-y-auto whitespace-pre-wrap break-words px-4 py-3 leading-relaxed text-paper outline-none [&_b]:font-semibold [&_strong]:font-semibold [&_font[size='1']]:text-[0.82em] [&_font[size='2']]:text-[0.82em] [&_font[size='3']]:text-[1em] [&_font[size='4']]:text-[1.3em] [&_font[size='5']]:text-[1.3em] [&_font[size='6']]:text-[1.3em] [&_font[size='7']]:text-[1.3em] [&_font]:leading-snug"
          onInput={emit}
          onBeforeInput={(e) => {
            const type = (e.nativeEvent as InputEvent).inputType ?? "";
            if (type.startsWith("insert") && length >= maxLength) e.preventDefault();
          }}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "h") {
              e.preventDefault();
              exec("m");
            }
          }}
          onPaste={(e) => {
            // Paste as plain text: no fonts, colours or links from other apps.
            e.preventDefault();
            const text = e.clipboardData.getData("text/plain");
            const room = Math.max(0, maxLength - length);
            document.execCommand("insertText", false, text.slice(0, room));
          }}
          onDrop={(e) => e.preventDefault()}
        />
      </div>
    </div>
  );
}
