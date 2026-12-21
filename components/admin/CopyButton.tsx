"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";

export function CopyButton({ text, label = "Copy", size = "sm" as const }: { text: string; label?: string; size?: "sm" | "md" }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="subtle"
      size={size}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          toast.success("Copied to clipboard");
          setTimeout(() => setCopied(false), 1800);
        } catch {
          toast.error("Could not copy — please copy manually");
        }
      }}
      icon={copied ? <Check className="h-4 w-4 text-ok" /> : <Copy className="h-4 w-4" />}
    >
      {label}
    </Button>
  );
}
