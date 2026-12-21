"use client";
import { Button } from "@/components/ui/Button";

export default function GlobalSegmentError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-[70svh] place-items-center px-6 text-center">
      <div>
        <p className="font-mono text-[11px] tracking-[0.3em] text-gold">SOMETHING WENT WRONG</p>
        <h1 className="display mt-5 text-5xl">We hit an unexpected cut.</h1>
        <p className="mx-auto mt-4 max-w-md text-mist">Please try again. If the problem continues, contact the academy.</p>
        <Button className="mt-8" onClick={reset}>
          Try again
        </Button>
      </div>
    </main>
  );
}
