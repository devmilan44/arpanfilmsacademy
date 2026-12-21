"use client";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { Modal } from "./Modal";
import { Button } from "./Button";

type ConfirmOptions = {
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "default";
};

const ConfirmContext = createContext<((o: ConfirmOptions) => Promise<boolean>) | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback((o: ConfirmOptions) => {
    setOpts(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOpts(null);
  }, []);

  return (
    <ConfirmContext value={confirm}>
      {children}
      <Modal open={Boolean(opts)} onClose={() => close(false)} size="sm" hideClose>
        {opts && (
          <div className="p-6 sm:p-7">
            <div className="flex gap-4">
              <div
                className={
                  opts.tone === "default"
                    ? "grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold/10 text-gold"
                    : "grid h-10 w-10 shrink-0 place-items-center rounded-full bg-danger/10 text-danger"
                }
              >
                <TriangleAlert className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-paper">{opts.title}</h2>
                {opts.description && <div className="mt-1.5 text-sm leading-relaxed text-mist">{opts.description}</div>}
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => close(false)}>
                Cancel
              </Button>
              <Button
                variant={opts.tone === "default" ? "primary" : "danger"}
                size="sm"
                onClick={() => close(true)}
                data-autofocus
              >
                {opts.confirmLabel ?? "Delete"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </ConfirmContext>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return ctx;
}
