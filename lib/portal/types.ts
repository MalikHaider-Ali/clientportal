// View models for the portal UI. These are the shapes screens render; the
// string unions mirror the Postgres enums in prisma/schema.prisma. Screens
// take these as props, so swapping sample data for real queries later does
// not touch the components.

export type InviteStatus =
  | "invited"
  | "link_opened"
  | "form_in_progress"
  | "form_submitted"
  | "documents_received";

/** What the staff list shows: the invite status, or "expired" for a lapsed link. */
export type OnboardingStatus = InviteStatus | "expired";

export type ServiceType = "tax_assessment" | "renunciation" | "tax_return" | "other";
export type DocumentStatus = "uploaded" | "awaiting_approval" | "approved" | "rejected";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type SignatureType = "drawn" | "typed";

export type PortalDocument = {
  id: string;
  fileName: string;
  /** Key into DOC_TYPES (lib/portal/checklists.ts). */
  docType: string;
  /** Tax year for year-tagged documents, otherwise null. */
  year: number | null;
  /** Category folder for documents without a tax year, otherwise null. */
  category: string | null;
  mimeType: string;
  sizeBytes: number;
  pages: number;
  uploadedBy: "client" | "staff";
  uploadedAt: string;
  status: DocumentStatus;
  driveFileId: string;
  /** For a signed copy: the document it was produced from. */
  sourceDocumentId?: string;
};

export type SignatureRecord = {
  type: SignatureType;
  signerName: string;
  signedAt: string;
  ip: string;
  /** The signed PDF stored alongside the original. */
  signedDocumentId: string;
};

export type Approval = {
  id: string;
  documentId: string;
  status: ApprovalStatus;
  requiresSignature: boolean;
  /** Note from staff shown to the client with the request. */
  message?: string;
  requestedBy: string;
  requestedAt: string;
  decidedAt?: string;
  decidedIp?: string;
  /** The client's reason, when rejected. */
  reason?: string;
  signature?: SignatureRecord;
};

export type IntakeAnswers = {
  serviceType: ServiceType;
  clarification?: string;
  fullName: string;
  phone: string;
  countryOfResidence: string;
  citizenships: string;
  taxYears: number[];
  notes?: string;
  submittedAt: string;
};

export type ActivityEvent = {
  id: string;
  at: string;
  actor: "client" | "staff" | "system";
  text: string;
};

export type ClientRecord = {
  id: string;
  /** Null until the invited person creates their account. */
  name: string | null;
  email: string;
  status: OnboardingStatus;
  invitedAt: string;
  inviteExpiresAt: string;
  accountCreatedAt?: string;
  driveFolderId?: string;
  intake?: IntakeAnswers;
  documents: PortalDocument[];
  approvals: Approval[];
  activity: ActivityEvent[];
  lastActivityAt: string;
};

/** What the onboarding link resolves to. */
export type InviteLookup =
  | { state: "valid"; email: string; expiresAt: string }
  | { state: "expired"; email: string; expiredAt: string }
  | { state: "used"; email: string }
  | { state: "invalid" };
