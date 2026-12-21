import { Fragment } from "react";
import { parseRich, type RichNode } from "@/lib/rich-text";

function render(nodes: RichNode[], key = ""): React.ReactNode {
  return nodes.map((n, i) => {
    const k = `${key}${i}`;
    if (typeof n === "string") return <Fragment key={k}>{n}</Fragment>;
    const inner = render(n.children, `${k}-`);
    if (n.type === "b") return <strong key={k} className="font-semibold text-paper">{inner}</strong>;
    if (n.type === "i") return <em key={k} className="italic">{inner}</em>;
    if (n.type === "big") return <span key={k} className="text-[1.3em] leading-snug">{inner}</span>;
    if (n.type === "small") return <span key={k} className="text-[0.82em]">{inner}</span>;
    return (
      <mark key={k} className="rounded-[3px] bg-gold/25 px-0.5 text-paper [box-decoration-break:clone]">
        {inner}
      </mark>
    );
  });
}

/** Renders review text with **bold**, *italic* and ==highlight== formatting. */
export function RichText({ text }: { text: string }) {
  return <>{render(parseRich(text))}</>;
}
