/**
 * Tiny formatting language for review text, stored as plain text:
 *   **bold**   _italic_   ==highlight==   ^^large text^^   ~~small text~~
 * Safe by design: it is parsed into React nodes (never injected as HTML).
 */
export type RichNode = string | { type: "b" | "i" | "mark" | "big" | "small"; children: RichNode[] };

// _italic_ only at word edges, so snake_case words stay as they are.
const TOKEN = /\^\^([\s\S]+?)\^\^|~~([\s\S]+?)~~|\*\*([\s\S]+?)\*\*|==([\s\S]+?)==|(?<![\p{L}\p{N}_])_([^_\n]+?)_(?![\p{L}\p{N}_])/gu;

export function parseRich(text: string): RichNode[] {
  const out: RichNode[] = [];
  let last = 0;
  TOKEN.lastIndex = 0;
  const matches = [...text.matchAll(TOKEN)];
  for (const m of matches) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    const [, big, small, b, mark, it] = m;
    if (big !== undefined) out.push({ type: "big", children: parseRich(big) });
    else if (small !== undefined) out.push({ type: "small", children: parseRich(small) });
    else if (b !== undefined) out.push({ type: "b", children: parseRich(b) });
    else if (mark !== undefined) out.push({ type: "mark", children: parseRich(mark) });
    else out.push({ type: "i", children: parseRich(it ?? "") });
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** The text without formatting marks (for counters, previews and search). */
export function stripRich(text: string): string {
  const walk = (nodes: RichNode[]): string => nodes.map((n) => (typeof n === "string" ? n : walk(n.children))).join("");
  return walk(parseRich(text));
}
