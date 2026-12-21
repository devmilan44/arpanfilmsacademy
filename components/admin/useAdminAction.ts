"use client";
import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ActionResult } from "@/types";

/** Runs a server action with a pending state and toast feedback. */
export function useAdminAction() {
  const [pending, startTransition] = useTransition();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const router = useRouter();

  const run = useCallback(
    (action: () => Promise<ActionResult>, opts?: { onSuccess?: () => void; silent?: boolean }) =>
      new Promise<boolean>((resolve) => {
        startTransition(async () => {
          try {
            const res = await action();
            if (res.ok) {
              setFieldErrors({});
              if (!opts?.silent && res.message) toast.success(res.message);
              opts?.onSuccess?.();
              resolve(true);
            } else {
              setFieldErrors(res.fieldErrors ?? {});
              toast.error(res.error);
              if (/session has expired/i.test(res.error)) router.push("/admin/login");
              resolve(false);
            }
          } catch {
            toast.error("Network error. Please try again.");
            resolve(false);
          }
        });
      }),
    [router],
  );

  return { run, pending, fieldErrors, setFieldErrors };
}
