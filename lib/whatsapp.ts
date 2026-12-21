import "server-only";
import { waLink } from "./phone";

/**
 * WhatsApp notifications via the official Meta WhatsApp Cloud API.
 *
 * Business-initiated messages need an APPROVED TEMPLATE (WHATSAPP_TEMPLATE_NAME).
 * Without a template we fall back to a plain text message, which Meta only
 * delivers if the academy number messaged the business number in the last 24h.
 * If the API is not configured or fails, the visitor is offered a click-to-chat
 * link with the inquiry prefilled (they send it themselves, explicitly).
 */
export function whatsappApiEnabled() {
  return Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_NOTIFY_TO,
  );
}

export type InquiryMessage = {
  name: string;
  mobile: string;
  courseTitle: string;
  preferredTime: string;
  demoSlot?: string;
  software?: string;
  message: string;
};

export function inquiryText(i: InquiryMessage, academyName = "ARPAN FILMS ACADEMY") {
  return [
    `Hello ${academyName}, I'd like to enquire about a course.`,
    ``,
    `Name: ${i.name}`,
    `Mobile: ${i.mobile}`,
    `Course: ${i.courseTitle}`,
    i.software ? `Software: ${i.software}` : "",
    i.preferredTime ? `Preferred time: ${i.preferredTime}` : "",
    i.demoSlot ? `Demo class: ${i.demoSlot}` : "",
    i.message ? `Message: ${i.message}` : "",
  ]
    .filter((l, idx) => l !== "" || idx === 1)
    .join("\n");
}

export function inquiryClickToChat(academyWhatsapp: string, i: InquiryMessage, academyName?: string) {
  if (!academyWhatsapp) return "";
  return waLink(academyWhatsapp, inquiryText(i, academyName));
}

export async function notifyAcademyOfInquiry(i: InquiryMessage): Promise<{ sent: boolean; error?: string }> {
  if (!whatsappApiEnabled()) return { sent: false, error: "not-configured" };

  const version = process.env.WHATSAPP_API_VERSION || "v23.0";
  const to = process.env.WHATSAPP_NOTIFY_TO!.replace(/\D/g, "");
  const template = process.env.WHATSAPP_TEMPLATE_NAME;
  const clip = (s: string) => (s || "—").replace(/\s+/g, " ").slice(0, 900);

  const body = template
    ? {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: template,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: [
            {
              type: "body",
              parameters: [i.name, i.mobile, i.courseTitle, i.preferredTime, [i.demoSlot && `Demo: ${i.demoSlot}`, i.software && `Software: ${i.software}`, i.message].filter(Boolean).join(" · ")].map((t) => ({
                type: "text",
                text: clip(t),
              })),
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: {
          preview_url: false,
          body: `🎬 New course inquiry\n\nName: ${i.name}\nMobile: ${i.mobile}\nCourse: ${i.courseTitle}\nSoftware: ${i.software || "—"}\nPreferred time: ${i.preferredTime || "—"}\nDemo class: ${i.demoSlot || "—"}\nMessage: ${i.message || "—"}`,
        },
      };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      `https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
        cache: "no-store",
      },
    );
    clearTimeout(timer);
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[whatsapp] send failed", res.status, detail.slice(0, 500));
      return { sent: false, error: `api-${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.error("[whatsapp] send error", err);
    return { sent: false, error: "network" };
  }
}
