"use client";
import { useState } from "react";
import { Check, Copy, Eye, EyeOff, Lock } from "lucide-react";
import { toast } from "sonner";
import { revealAadhaar } from "@/lib/actions/aadhaar";
import { maskAadhaar } from "@/lib/aadhaar";

const fmt = (n: string) => n.replace(/(\d{4})(?=\d)/g, "$1 ");

/**
 * Masked Aadhaar number with a "Show" button for admins. The full number is
 * fetched (decrypted) only when asked for, and hidden again on "Hide".
 */
export function AadhaarNumber({
  kind,
  id,
  last4,
  hasFull,
}: {
  kind: "student" | "registration";
  id: string;
  last4: string;
  hasFull: boolean;
}) {
  const [full, setFull] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  if (!last4) return <span className="text-sm text-smoke">Not provided</span>;

  async function show() {
    setLoading(true);
    const res = await revealAadhaar(kind, id);
    setLoading(false);
    if (res.ok) setFull(res.number);
    else toast.error(res.error);
  }

  const btn = "inline-flex h-7 items-center gap-1.5 rounded-full border border-line-strong px-2.5 text-[11.5px] text-mist transition-colors hover:border-gold/60 hover:text-paper disabled:opacity-50";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-[15px] tracking-wider text-paper">{full ? fmt(full) : maskAadhaar(last4)}</span>
      {hasFull ? (
        full ? (
          <>
            <button
              type="button"
              className={btn}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(full);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                } catch {
                  toast.error("Could not copy");
                }
              }}
            >
              {copied ? <Check className="h-3.5 w-3.5 text-ok" /> : <Copy className="h-3.5 w-3.5" />} Copy
            </button>
            <button type="button" className={btn} onClick={() => setFull(null)}>
              <EyeOff className="h-3.5 w-3.5" /> Hide
            </button>
          </>
        ) : (
          <button type="button" className={btn} onClick={show} disabled={loading}>
            <Eye className="h-3.5 w-3.5" /> {loading ? "Loading…" : "Show full number"}
          </button>
        )
      ) : (
        <span className="inline-flex items-center gap-1 text-[11.5px] text-smoke">
          <Lock className="h-3 w-3" /> Only last 4 digits on file – see the card image
        </span>
      )}
    </div>
  );
}
