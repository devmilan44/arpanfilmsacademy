import type { BadgeTone } from "@/components/ui/Badge";
import type { InquiryStatus, RegistrationStatus, ReviewStatus } from "./constants";

export const inquiryTone: Record<InquiryStatus, BadgeTone> = {
  new: "gold",
  contacted: "info",
  converted: "ok",
  not_interested: "neutral",
};

export const reviewTone: Record<ReviewStatus, BadgeTone> = {
  pending: "warn",
  approved: "ok",
  rejected: "danger",
};

export const registrationTone: Record<RegistrationStatus, BadgeTone> = {
  new: "gold",
  enrolled: "ok",
  rejected: "neutral",
};
