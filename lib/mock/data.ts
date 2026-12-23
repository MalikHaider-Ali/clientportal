import type {
  ActivityEvent,
  Approval,
  ClientRecord,
  InviteLookup,
  PortalDocument,
} from "@/lib/portal/types";

// SAMPLE DATA for the UI-only pass. Nothing here comes from the database and
// nothing the screens do with it is saved. Every name, email, file and IP
// address below is invented (IPs are from the ranges reserved for
// documentation). Later phases replace each getter with a real query and
// delete this file.

/** "Today" for the sample data, so 30-day figures don't drain away as real time passes. */
export const MOCK_TODAY = "2026-12-23";

const STAFF = "Rachel Stone";

type DocInput = Pick<PortalDocument, "id" | "fileName" | "docType" | "uploadedAt"> &
  Partial<PortalDocument>;

function doc(input: DocInput): PortalDocument {
  return {
    year: null,
    category: null,
    mimeType: input.fileName.endsWith(".jpg") ? "image/jpeg" : "application/pdf",
    sizeBytes: 420_000,
    pages: 2,
    uploadedBy: "client",
    status: "uploaded",
    driveFileId: `1${input.id.replace(/[^a-z0-9]/gi, "")}Qx7LmT4vKc9RzPw2NhYb`,
    ...input,
  };
}

let eventCounter = 0;
function event(at: string, actor: ActivityEvent["actor"], text: string): ActivityEvent {
  eventCounter += 1;
  return { id: `ev_${eventCounter}`, at, actor, text };
}

// ───────────────────────── Priya Raman — tax return, everything in ─────────────────────────

const PRIYA_ID = "3b1f0a52-7c4e-4d8a-9f21-5e6a7b8c9d01";

const priyaDocuments: PortalDocument[] = [
  doc({ id: "pr_1040_draft", fileName: "2025-Form-1040-draft.pdf", docType: "draft_return", year: 2025, uploadedBy: "staff", uploadedAt: "2026-12-20T10:12:00Z", status: "awaiting_approval", sizeBytes: 1_840_000, pages: 14 }),
  doc({ id: "pr_fbar_draft", fileName: "2025-FBAR-FinCEN-114-draft.pdf", docType: "draft_return", year: 2025, uploadedBy: "staff", uploadedAt: "2026-12-21T15:40:00Z", sizeBytes: 310_000, pages: 4 }),
  doc({ id: "pr_w2", fileName: "W2-2025-Meridian-Health.pdf", docType: "income_statement", year: 2025, uploadedAt: "2026-12-05T18:22:00Z", sizeBytes: 96_000, pages: 1 }),
  doc({ id: "pr_1099", fileName: "1099-INT-2025-Chase.pdf", docType: "income_statement", year: 2025, uploadedAt: "2026-12-05T18:23:00Z", sizeBytes: 74_000, pages: 1 }),
  doc({ id: "pr_lloyds", fileName: "Lloyds-year-end-statement-2025.pdf", docType: "bank_statement", year: 2025, uploadedAt: "2026-12-06T09:05:00Z", sizeBytes: 612_000, pages: 6 }),
  doc({ id: "pr_donations", fileName: "charitable-donations-2025.pdf", docType: "expense_records", year: 2025, uploadedAt: "2026-12-06T09:11:00Z", sizeBytes: 188_000, pages: 3 }),
  doc({ id: "pr_1040_2024", fileName: "2024-Form-1040-as-filed.pdf", docType: "prior_return", year: 2024, uploadedAt: "2026-12-05T18:19:00Z", sizeBytes: 1_620_000, pages: 12 }),
  doc({ id: "pr_passport", fileName: "passport-priya-raman.jpg", docType: "photo_id", category: "ID", uploadedAt: "2026-12-05T18:15:00Z", sizeBytes: 2_300_000, pages: 1 }),
  doc({ id: "pr_engagement", fileName: "engagement-letter-2025-return.pdf", docType: "engagement_letter", category: "Engagement letters", uploadedBy: "staff", uploadedAt: "2026-12-02T11:00:00Z", status: "approved", sizeBytes: 142_000, pages: 3 }),
  doc({ id: "pr_engagement_signed", fileName: "engagement-letter-2025-return-signed.pdf", docType: "signed_copy", category: "Signed approvals", uploadedBy: "client", uploadedAt: "2026-12-02T19:47:00Z", status: "approved", sizeBytes: 158_000, pages: 4, sourceDocumentId: "pr_engagement" }),
  doc({ id: "pr_cp2000", fileName: "IRS-notice-CP2000.pdf", docType: "tax_authority_letter", category: "Correspondence", uploadedAt: "2026-12-08T13:30:00Z", sizeBytes: 265_000, pages: 5 }),
];

const priyaApprovals: Approval[] = [
  {
    id: "ap_pr_1040",
    documentId: "pr_1040_draft",
    status: "pending",
    requiresSignature: true,
    message:
      "Your 2025 return is ready to review. The refund on line 35a reflects the foreign tax credit we discussed. Please sign so we can e-file before the holidays.",
    requestedBy: STAFF,
    requestedAt: "2026-12-20T10:15:00Z",
  },
  {
    id: "ap_pr_engagement",
    documentId: "pr_engagement",
    status: "approved",
    requiresSignature: true,
    message: "Our engagement letter for your 2025 return. Please read and sign.",
    requestedBy: STAFF,
    requestedAt: "2026-12-02T11:02:00Z",
    decidedAt: "2026-12-02T19:47:00Z",
    decidedIp: "203.0.113.42",
    signature: {
      type: "drawn",
      signerName: "Priya Raman",
      signedAt: "2026-12-02T19:47:00Z",
      ip: "203.0.113.42",
      signedDocumentId: "pr_engagement_signed",
    },
  },
];

const priya: ClientRecord = {
  id: PRIYA_ID,
  name: "Priya Raman",
  email: "priya.raman@example.com",
  status: "documents_received",
  invitedAt: "2026-12-01T09:30:00Z",
  inviteExpiresAt: "2026-12-08T09:30:00Z",
  accountCreatedAt: "2026-12-01T20:14:00Z",
  driveFolderId: "1Hq8vT2mXc5LrN9wPz4KbYd7JfGs3AeU6",
  intake: {
    serviceType: "tax_return",
    fullName: "Priya Anjali Raman",
    phone: "+44 7700 900142",
    countryOfResidence: "United Kingdom",
    citizenships: "United States, India (OCI)",
    taxYears: [2025],
    notes: "I moved from Boston to London in March 2025 and started a new job in May. I'd like to understand whether I should be filing in both countries for the whole year.",
    submittedAt: "2026-12-01T20:31:00Z",
  },
  documents: priyaDocuments,
  approvals: priyaApprovals,
  activity: [
    event("2026-12-21T15:40:00Z", "staff", `${STAFF} uploaded 2025-FBAR-FinCEN-114-draft.pdf`),
    event("2026-12-20T10:15:00Z", "staff", `${STAFF} sent 2025-Form-1040-draft.pdf for approval and signature`),
    event("2026-12-08T13:30:00Z", "client", "Priya uploaded IRS-notice-CP2000.pdf"),
    event("2026-12-06T09:11:00Z", "system", "All checklist documents received"),
    event("2026-12-05T18:15:00Z", "client", "Priya uploaded 4 documents"),
    event("2026-12-02T19:47:00Z", "client", "Priya approved and signed engagement-letter-2025-return.pdf"),
    event("2026-12-01T20:31:00Z", "client", "Priya submitted the information form"),
    event("2026-12-01T20:14:00Z", "client", "Account created from the invitation link"),
    event("2026-12-01T09:30:00Z", "staff", `${STAFF} sent the invitation`),
  ],
  lastActivityAt: "2026-12-21T15:40:00Z",
};

// ─────────────── Alex Morgan — renunciation; the client the client-side screens show ───────────────

/** Matches the demo client created by prisma/seed.ts, so the header and the sample content agree. */
export const PORTAL_CLIENT_ID = "9c2e7d14-0b3a-4f6e-8a5d-1f2e3d4c5b6a";

const alexDocuments: PortalDocument[] = [
  doc({ id: "al_8854", fileName: "Form-8854-expatriation-statement-draft.pdf", docType: "draft_return", year: 2026, uploadedBy: "staff", uploadedAt: "2026-12-19T14:05:00Z", status: "awaiting_approval", sizeBytes: 1_120_000, pages: 9 }),
  doc({ id: "al_assets_v1", fileName: "statement-of-assets-draft-v1.pdf", docType: "draft_return", year: 2026, uploadedBy: "staff", uploadedAt: "2026-12-14T16:20:00Z", status: "rejected", sizeBytes: 228_000, pages: 3 }),
  doc({ id: "al_1040_2025", fileName: "2025-Form-1040-as-filed.pdf", docType: "prior_return", year: 2025, uploadedAt: "2026-12-10T08:41:00Z", sizeBytes: 1_710_000, pages: 13 }),
  doc({ id: "al_hsbc_2025", fileName: "HSBC-year-end-statement-2025.pdf", docType: "bank_statement", year: 2025, uploadedAt: "2026-12-10T08:44:00Z", sizeBytes: 540_000, pages: 5 }),
  doc({ id: "al_1040_2024", fileName: "2024-Form-1040-as-filed.pdf", docType: "prior_return", year: 2024, uploadedAt: "2026-12-10T08:42:00Z", sizeBytes: 1_580_000, pages: 12 }),
  doc({ id: "al_barclays_2024", fileName: "Barclays-statement-2024.pdf", docType: "bank_statement", year: 2024, uploadedAt: "2026-12-11T19:02:00Z", sizeBytes: 498_000, pages: 4 }),
  doc({ id: "al_1040_2023", fileName: "2023-Form-1040-as-filed.pdf", docType: "prior_return", year: 2023, uploadedAt: "2026-12-10T08:43:00Z", sizeBytes: 1_490_000, pages: 11 }),
  doc({ id: "al_passport_us", fileName: "passport-us-alex-morgan.pdf", docType: "photo_id", category: "ID", uploadedAt: "2026-12-09T21:10:00Z", sizeBytes: 880_000, pages: 1 }),
  doc({ id: "al_passport_uk", fileName: "passport-uk-alex-morgan.jpg", docType: "photo_id", category: "ID", uploadedAt: "2026-12-09T21:11:00Z", sizeBytes: 2_640_000, pages: 1 }),
  doc({ id: "al_naturalisation", fileName: "naturalisation-certificate.pdf", docType: "citizenship_evidence", category: "ID", uploadedAt: "2026-12-09T21:14:00Z", sizeBytes: 1_050_000, pages: 2 }),
  doc({ id: "al_engagement", fileName: "engagement-letter-renunciation.pdf", docType: "engagement_letter", category: "Engagement letters", uploadedBy: "staff", uploadedAt: "2026-12-09T10:00:00Z", status: "approved", sizeBytes: 151_000, pages: 3 }),
  doc({ id: "al_engagement_signed", fileName: "engagement-letter-renunciation-signed.pdf", docType: "signed_copy", category: "Signed approvals", uploadedAt: "2026-12-09T20:58:00Z", status: "approved", sizeBytes: 167_000, pages: 4, sourceDocumentId: "al_engagement" }),
  doc({ id: "al_fee", fileName: "fee-estimate-2026.pdf", docType: "other", category: "Correspondence", uploadedBy: "staff", uploadedAt: "2026-12-18T09:30:00Z", status: "awaiting_approval", sizeBytes: 88_000, pages: 1 }),
];

const alexApprovals: Approval[] = [
  {
    id: "ap_al_8854",
    documentId: "al_8854",
    status: "pending",
    requiresSignature: true,
    message:
      "This is the draft of your Form 8854. Please check the asset figures in Part IV against your own records before you sign. Nothing is filed until you approve it.",
    requestedBy: STAFF,
    requestedAt: "2026-12-19T14:10:00Z",
  },
  {
    id: "ap_al_fee",
    documentId: "al_fee",
    status: "pending",
    requiresSignature: false,
    message: "Our fee estimate for the remaining work. Approve it to confirm you're happy for us to go ahead.",
    requestedBy: STAFF,
    requestedAt: "2026-12-18T09:32:00Z",
  },
  {
    id: "ap_al_assets",
    documentId: "al_assets_v1",
    status: "rejected",
    requiresSignature: false,
    message: "A first draft of your statement of assets, built from the figures you gave us. Does this look right?",
    requestedBy: STAFF,
    requestedAt: "2026-12-14T16:25:00Z",
    decidedAt: "2026-12-16T07:52:00Z",
    decidedIp: "198.51.100.17",
    reason: "The value for the Bristol flat is out of date. It was revalued in October, and I'll upload the new survey this week.",
  },
  {
    id: "ap_al_engagement",
    documentId: "al_engagement",
    status: "approved",
    requiresSignature: true,
    message: "Our engagement letter for your expatriation filing. Please read and sign.",
    requestedBy: STAFF,
    requestedAt: "2026-12-09T10:03:00Z",
    decidedAt: "2026-12-09T20:58:00Z",
    decidedIp: "198.51.100.17",
    signature: {
      type: "typed",
      signerName: "Alex Morgan",
      signedAt: "2026-12-09T20:58:00Z",
      ip: "198.51.100.17",
      signedDocumentId: "al_engagement_signed",
    },
  },
];

const alex: ClientRecord = {
  id: PORTAL_CLIENT_ID,
  name: "Alex Morgan",
  email: "client@example.com",
  status: "form_submitted",
  invitedAt: "2026-12-08T14:00:00Z",
  inviteExpiresAt: "2026-12-15T14:00:00Z",
  accountCreatedAt: "2026-12-08T19:26:00Z",
  driveFolderId: "1Kd4sW8nBv2XqM6tRy9HcZj3PfLe7UaG5",
  intake: {
    serviceType: "renunciation",
    fullName: "Alexander James Morgan",
    phone: "+44 7700 900318",
    countryOfResidence: "United Kingdom",
    citizenships: "United States, United Kingdom",
    taxYears: [2026, 2025, 2024, 2023],
    notes: "I've lived in the UK since 2011 and became a British citizen in 2019. My renunciation appointment at the embassy is booked for 14 January.",
    submittedAt: "2026-12-08T19:48:00Z",
  },
  documents: alexDocuments,
  approvals: alexApprovals,
  activity: [
    event("2026-12-19T14:10:00Z", "staff", `${STAFF} sent Form-8854-expatriation-statement-draft.pdf for approval and signature`),
    event("2026-12-18T09:32:00Z", "staff", `${STAFF} sent fee-estimate-2026.pdf for approval`),
    event("2026-12-16T07:52:00Z", "client", "Alex rejected statement-of-assets-draft-v1.pdf"),
    event("2026-12-14T16:25:00Z", "staff", `${STAFF} sent statement-of-assets-draft-v1.pdf for approval`),
    event("2026-12-11T19:02:00Z", "client", "Alex uploaded Barclays-statement-2024.pdf"),
    event("2026-12-10T08:41:00Z", "client", "Alex uploaded 4 documents"),
    event("2026-12-09T21:10:00Z", "client", "Alex uploaded 3 documents"),
    event("2026-12-09T20:58:00Z", "client", "Alex approved and signed engagement-letter-renunciation.pdf"),
    event("2026-12-08T19:48:00Z", "client", "Alex submitted the information form"),
    event("2026-12-08T19:26:00Z", "client", "Account created from the invitation link"),
    event("2026-12-08T14:00:00Z", "staff", `${STAFF} sent the invitation`),
  ],
  lastActivityAt: "2026-12-19T14:10:00Z",
};

// ───────────────────────────────── The rest of the list ─────────────────────────────────

const james: ClientRecord = {
  id: "7e3c5a91-4d6b-4f8a-a2c3-b4d5e6f7a8b9",
  name: "James Whitfield",
  email: "james.whitfield@example.com",
  status: "documents_received",
  invitedAt: "2026-11-17T10:00:00Z",
  inviteExpiresAt: "2026-11-24T10:00:00Z",
  accountCreatedAt: "2026-11-17T12:40:00Z",
  driveFolderId: "1Zt6yR3cVn8QwE5uJm2LsXh9BgDf4KaP7",
  intake: {
    serviceType: "tax_return",
    fullName: "James Edward Whitfield",
    phone: "+1 617 555 0164",
    countryOfResidence: "United States",
    citizenships: "United Kingdom",
    taxYears: [2025, 2024],
    notes: "UK rental income from a flat in Leeds. I have not filed a UK return since moving in 2023.",
    submittedAt: "2026-11-17T13:05:00Z",
  },
  documents: [
    doc({ id: "jw_sa100", fileName: "2025-SA100-draft.pdf", docType: "draft_return", year: 2025, uploadedBy: "staff", uploadedAt: "2026-12-03T11:20:00Z", status: "approved", sizeBytes: 930_000, pages: 10 }),
    doc({ id: "jw_rental", fileName: "Leeds-rental-statement-2025.pdf", docType: "income_statement", year: 2025, uploadedAt: "2026-11-19T17:30:00Z", sizeBytes: 204_000, pages: 2 }),
    doc({ id: "jw_passport", fileName: "passport-james-whitfield.pdf", docType: "photo_id", category: "ID", uploadedAt: "2026-11-19T17:28:00Z", sizeBytes: 760_000, pages: 1 }),
    doc({ id: "jw_sa100_signed", fileName: "2025-SA100-draft-signed.pdf", docType: "signed_copy", category: "Signed approvals", uploadedAt: "2026-12-04T08:15:00Z", status: "approved", sizeBytes: 948_000, pages: 11, sourceDocumentId: "jw_sa100" }),
  ],
  approvals: [
    {
      id: "ap_jw_sa100",
      documentId: "jw_sa100",
      status: "approved",
      requiresSignature: true,
      message: "Your 2025 UK return, ready to submit to HMRC once signed.",
      requestedBy: STAFF,
      requestedAt: "2026-12-03T11:25:00Z",
      decidedAt: "2026-12-04T08:15:00Z",
      decidedIp: "192.0.2.88",
      signature: { type: "drawn", signerName: "James Whitfield", signedAt: "2026-12-04T08:15:00Z", ip: "192.0.2.88", signedDocumentId: "jw_sa100_signed" },
    },
  ],
  activity: [
    event("2026-12-04T08:15:00Z", "client", "James approved and signed 2025-SA100-draft.pdf"),
    event("2026-12-03T11:25:00Z", "staff", `${STAFF} sent 2025-SA100-draft.pdf for approval and signature`),
    event("2026-11-19T17:28:00Z", "client", "James uploaded 2 documents"),
    event("2026-11-17T13:05:00Z", "client", "James submitted the information form"),
  ],
  lastActivityAt: "2026-12-04T08:15:00Z",
};

const daniel: ClientRecord = {
  id: "5d8a1c3e-2f4b-4a7c-b6d9-0e1f2a3b4c5d",
  name: "Daniel Okafor",
  email: "daniel.okafor@example.com",
  status: "form_submitted",
  invitedAt: "2026-12-15T09:10:00Z",
  inviteExpiresAt: "2026-12-22T09:10:00Z",
  accountCreatedAt: "2026-12-16T07:55:00Z",
  intake: {
    serviceType: "tax_assessment",
    fullName: "Daniel Chukwuma Okafor",
    phone: "+44 7700 900571",
    countryOfResidence: "United Kingdom",
    citizenships: "United States, Nigeria",
    taxYears: [2025, 2024, 2023],
    notes: "I've never filed a US return and only recently learned I should have been. I'd like to know where I stand before doing anything.",
    submittedAt: "2026-12-16T08:20:00Z",
  },
  documents: [],
  approvals: [],
  activity: [
    event("2026-12-16T08:20:00Z", "client", "Daniel submitted the information form"),
    event("2026-12-16T07:55:00Z", "client", "Account created from the invitation link"),
    event("2026-12-15T09:10:00Z", "staff", `${STAFF} sent the invitation`),
  ],
  lastActivityAt: "2026-12-16T08:20:00Z",
};

const elena: ClientRecord = {
  id: "b65e8c2d-3f7a-4d1b-8c9e-0a1b2c3d4e5f",
  name: "Elena Petrova",
  email: "elena.petrova@example.com",
  status: "form_submitted",
  invitedAt: "2026-12-12T15:45:00Z",
  inviteExpiresAt: "2026-12-19T15:45:00Z",
  accountCreatedAt: "2026-12-13T10:02:00Z",
  driveFolderId: "1Mb7xG4pLk1WsC8vTn5YqRe2HdJz9FoA3",
  intake: {
    serviceType: "other",
    clarification: "I'm selling a flat in Manchester in February and need to know what I have to report in the US, and when.",
    fullName: "Elena Petrova",
    phone: "+44 7700 900806",
    countryOfResidence: "United Kingdom",
    citizenships: "United States",
    taxYears: [2026],
    submittedAt: "2026-12-13T10:30:00Z",
  },
  documents: [
    doc({ id: "ep_passport", fileName: "passport-elena-petrova.pdf", docType: "photo_id", category: "ID", uploadedAt: "2026-12-13T10:41:00Z", sizeBytes: 810_000, pages: 1 }),
    doc({ id: "ep_completion", fileName: "Manchester-flat-purchase-completion-2017.pdf", docType: "other", category: "Correspondence", uploadedAt: "2026-12-13T10:44:00Z", sizeBytes: 1_330_000, pages: 8 }),
  ],
  approvals: [],
  activity: [
    event("2026-12-13T10:41:00Z", "client", "Elena uploaded 2 documents"),
    event("2026-12-13T10:30:00Z", "client", "Elena submitted the information form"),
    event("2026-12-13T10:02:00Z", "client", "Account created from the invitation link"),
    event("2026-12-12T15:45:00Z", "staff", `${STAFF} sent the invitation`),
  ],
  lastActivityAt: "2026-12-13T10:44:00Z",
};

const sophie: ClientRecord = {
  id: "e47b9a60-13cd-4e2f-a8b1-7c6d5e4f3a2b",
  name: "Sophie Laurent",
  email: "sophie.laurent@example.com",
  status: "form_in_progress",
  invitedAt: "2026-12-18T11:20:00Z",
  inviteExpiresAt: "2026-12-25T11:20:00Z",
  accountCreatedAt: "2026-12-21T18:03:00Z",
  documents: [],
  approvals: [],
  activity: [
    event("2026-12-21T18:03:00Z", "client", "Account created from the invitation link"),
    event("2026-12-18T11:20:00Z", "staff", `${STAFF} sent the invitation`),
  ],
  lastActivityAt: "2026-12-21T18:03:00Z",
};

const marcus: ClientRecord = {
  id: "1a6f3e8c-9d2b-4c5a-8e7f-6b5a4c3d2e1f",
  name: null,
  email: "marcus.bell@example.com",
  status: "link_opened",
  invitedAt: "2026-12-20T16:30:00Z",
  inviteExpiresAt: "2026-12-27T16:30:00Z",
  documents: [],
  approvals: [],
  activity: [
    event("2026-12-22T08:47:00Z", "client", "Invitation link opened"),
    event("2026-12-20T16:30:00Z", "staff", `${STAFF} sent the invitation`),
  ],
  lastActivityAt: "2026-12-22T08:47:00Z",
};

const hannah: ClientRecord = {
  id: "c80d2b4f-6a1e-4b3c-9d5e-8f7a6b5c4d3e",
  name: null,
  email: "hannah.weiss@example.com",
  status: "invited",
  invitedAt: "2026-12-22T13:05:00Z",
  inviteExpiresAt: "2026-12-29T13:05:00Z",
  documents: [],
  approvals: [],
  activity: [event("2026-12-22T13:05:00Z", "staff", `${STAFF} sent the invitation`)],
  lastActivityAt: "2026-12-22T13:05:00Z",
};

const takeshi: ClientRecord = {
  id: "2f9b4d6a-8c1e-4a3b-b5d7-9e0f1a2b3c4d",
  name: null,
  email: "t.nakamura@example.com",
  status: "expired",
  invitedAt: "2026-12-07T10:15:00Z",
  inviteExpiresAt: "2026-12-14T10:15:00Z",
  documents: [],
  approvals: [],
  activity: [
    event("2026-12-14T10:15:00Z", "system", "Invitation expired without being used"),
    event("2026-12-07T10:15:00Z", "staff", `${STAFF} sent the invitation`),
  ],
  lastActivityAt: "2026-12-14T10:15:00Z",
};

const CLIENTS: ClientRecord[] = [priya, alex, hannah, marcus, sophie, daniel, elena, james, takeshi];

// ───────────────────────────────── Getters ─────────────────────────────────

/** Staff list, most recent activity first. */
export function getMockClients(): ClientRecord[] {
  return [...CLIENTS].sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
}

export function getMockClient(id: string): ClientRecord | null {
  return CLIENTS.find((client) => client.id === id) ?? null;
}

/** The client the client-side screens are shown as. */
export function getMockPortalClient(): ClientRecord {
  return alex;
}

/** The same client on day one: account just created, nothing else yet. */
export function getMockNewPortalClient(): ClientRecord {
  return {
    ...alex,
    status: "link_opened",
    intake: undefined,
    documents: [],
    approvals: [],
    activity: alex.activity.slice(-2),
    driveFolderId: undefined,
  };
}

/** Sample onboarding links: /onboard/demo, /onboard/expired, /onboard/used. */
export function getMockInvite(token: string): InviteLookup {
  switch (token) {
    case "demo":
      return { state: "valid", email: hannah.email, expiresAt: hannah.inviteExpiresAt };
    case "expired":
      return { state: "expired", email: takeshi.email, expiredAt: takeshi.inviteExpiresAt };
    case "used":
      return { state: "used", email: alex.email };
    default:
      return { state: "invalid" };
  }
}
