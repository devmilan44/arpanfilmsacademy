import { WhatsAppIcon } from "@/components/icons/Brand";
import { waLink } from "@/lib/phone";

/** Always-visible WhatsApp shortcut, bottom-right. Shows a label on hover (desktop). */
export function FloatingWhatsApp({ phone, academyName }: { phone: string; academyName: string }) {
  return (
    <a
      href={waLink(phone, `Hello ${academyName}, I'd like to know more about your courses.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="group fixed bottom-5 right-5 z-40 flex items-center gap-3 sm:bottom-7 sm:right-7"
    >
      <span className="pointer-events-none hidden translate-x-2 rounded-full border border-line-strong bg-raised/95 px-4 py-2 text-[13px] font-medium text-paper opacity-0 shadow-[0_10px_30px_-10px_rgb(0_0_0/0.8)] backdrop-blur transition duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 sm:block">
        Chat with us
      </span>
      <span className="relative grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_12px_32px_-8px_rgb(37_211_102/0.55)] transition-transform duration-300 group-hover:scale-105">
        <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-[#25D366]/40 [animation-duration:2.4s] motion-reduce:hidden" />
        <WhatsAppIcon className="relative h-7 w-7" />
      </span>
    </a>
  );
}
