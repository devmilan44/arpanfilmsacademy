import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="grain relative grid min-h-[100svh] place-items-center overflow-hidden px-6 text-center">
      <div>
        <p className="font-mono text-[11px] tracking-[0.3em] text-gold">SCENE 404 · TAKE 1</p>
        <h1 className="display mt-5 text-6xl sm:text-7xl">This scene didn&apos;t make the cut.</h1>
        <p className="mx-auto mt-5 max-w-md text-mist">The page you’re looking for doesn’t exist or has been moved.</p>
        <Link href="/" className={buttonClass("primary", "lg", "mt-9")}>
          Back to home
        </Link>
      </div>
    </main>
  );
}
