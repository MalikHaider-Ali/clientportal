import type { StatusTone } from "@/components/ui/status-badge";
import type {
  Approval,
  ApprovalStatus,
  DocumentStatus,
  OnboardingStatus,
  PortalDocument,
} from "@/lib/portal/types";

// One place that decides the label and color of every status in the app.
// Tones follow the design system: approved = green, pending = amber,
// rejected = red. "info" is the cobalt accent, used for a milestone that is
// neither waiting on anyone nor finished.

type StatusMeta = { label: string; tone: StatusTone };

export const ONBOARDING_STATUS: Record<OnboardingStatus, StatusMeta> = {
  invited: { label: "Invited", tone: "pending" },
  link_opened: { label: "Link opened", tone: "pending" },
  form_in_progress: { label: "Form in progress", tone: "pending" },
  form_submitted: { label: "Form submitted", tone: "info" },
  documents_received: { label: "Documents received", tone: "approved" },
  expired: { label: "Expired", tone: "rejected" },
};

/** Order used by filters and progress displays. */
export const ONBOARDING_ORDER: OnboardingStatus[] = [
  "invited",
  "link_opened",
  "form_in_progress",
  "form_submitted",
  "documents_received",
  "expired",
];

export const APPROVAL_STATUS: Record<ApprovalStatus, StatusMeta> = {
  pending: { label: "Pending approval", tone: "pending" },
  approved: { label: "Approved", tone: "approved" },
  rejected: { label: "Rejected", tone: "rejected" },
};

const DOCUMENT_STATUS: Record<DocumentStatus, StatusMeta> = {
  uploaded: { label: "Uploaded", tone: "neutral" },
  awaiting_approval: { label: "Pending approval", tone: "pending" },
  approved: { label: "Approved", tone: "approved" },
  rejected: { label: "Rejected", tone: "rejected" },
};

export function documentStatus(document: PortalDocument): StatusMeta {
  if (document.docType === "signed_copy") return { label: "Signed", tone: "approved" };
  return DOCUMENT_STATUS[document.status];
}

export function approvalStatus(approval: Approval): StatusMeta {
  if (approval.status === "approved" && approval.signature) {
    return { label: "Approved and signed", tone: "approved" };
  }
  return APPROVAL_STATUS[approval.status];
}
