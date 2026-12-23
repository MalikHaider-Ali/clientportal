import type { PortalDocument, ServiceType } from "@/lib/portal/types";

// The services a client can ask for, the document types the portal knows, and
// which documents each service needs. Hardcoded for Phase 1, per the PRD.

export const SERVICES: { value: ServiceType; label: string; description: string }[] = [
  {
    value: "tax_assessment",
    label: "Tax assessment",
    description: "A review of your position: what you owe, where, and what to file.",
  },
  {
    value: "renunciation",
    label: "Expatriation / renunciation filing",
    description: "Giving up US citizenship or a green card, including Form 8854.",
  },
  {
    value: "tax_return",
    label: "Tax return filing",
    description: "Preparing and filing a US or UK return for one or more years.",
  },
  {
    value: "other",
    label: "Something else",
    description: "Tell us in your own words and we'll work out what's needed.",
  },
];

export function serviceLabel(value: ServiceType): string {
  return SERVICES.find((service) => service.value === value)?.label ?? value;
}

/** Folders for documents that are not tied to a tax year. */
export const CATEGORIES = [
  "ID",
  "Engagement letters",
  "Signed approvals",
  "Correspondence",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type DocType = {
  key: string;
  label: string;
  /** Year-tagged types are filed under a tax-year folder; the rest under a category. */
  filedBy: "year" | "category";
  category?: Category;
};

export const DOC_TYPES: DocType[] = [
  { key: "photo_id", label: "Passport or photo ID", filedBy: "category", category: "ID" },
  { key: "citizenship_evidence", label: "Citizenship or residency evidence", filedBy: "category", category: "ID" },
  { key: "prior_return", label: "Tax return (as filed)", filedBy: "year" },
  { key: "income_statement", label: "Income statement (W-2, 1099, P60, P45)", filedBy: "year" },
  { key: "bank_statement", label: "Bank or investment statement", filedBy: "year" },
  { key: "asset_statement", label: "Statement of assets and liabilities", filedBy: "year" },
  { key: "expense_records", label: "Deductions and expense records", filedBy: "year" },
  { key: "draft_return", label: "Draft return or computation", filedBy: "year" },
  { key: "tax_authority_letter", label: "Letter from HMRC or the IRS", filedBy: "category", category: "Correspondence" },
  { key: "engagement_letter", label: "Engagement letter", filedBy: "category", category: "Engagement letters" },
  { key: "signed_copy", label: "Signed copy", filedBy: "category", category: "Signed approvals" },
  { key: "other", label: "Other document", filedBy: "category", category: "Correspondence" },
];

export function docType(key: string): DocType {
  return DOC_TYPES.find((type) => type.key === key) ?? DOC_TYPES[DOC_TYPES.length - 1];
}

/** Document types a client can pick when uploading (staff-only types excluded). */
export const CLIENT_DOC_TYPES = DOC_TYPES.filter(
  (type) => !["draft_return", "engagement_letter", "signed_copy"].includes(type.key),
);

export type ChecklistItem = {
  docType: string;
  /** Plain-language description of what to send. */
  detail: string;
  required: boolean;
};

export const CHECKLISTS: Record<ServiceType, ChecklistItem[]> = {
  tax_assessment: [
    { docType: "photo_id", detail: "Photo page of your current passport.", required: true },
    { docType: "prior_return", detail: "Your most recent US and UK returns, as filed.", required: true },
    { docType: "income_statement", detail: "Income statements for the years in question.", required: true },
    { docType: "bank_statement", detail: "Year-end statements for accounts held outside the US.", required: false },
    { docType: "tax_authority_letter", detail: "Any letters you've had from HMRC or the IRS.", required: false },
  ],
  renunciation: [
    { docType: "photo_id", detail: "Photo page of every passport you hold.", required: true },
    { docType: "citizenship_evidence", detail: "Naturalisation certificate or proof of your other citizenship.", required: true },
    { docType: "prior_return", detail: "US returns for the last five tax years.", required: true },
    { docType: "asset_statement", detail: "A list of what you own and owe, with values, for Form 8854.", required: true },
    { docType: "bank_statement", detail: "Year-end statements for all non-US accounts.", required: true },
  ],
  tax_return: [
    { docType: "photo_id", detail: "Photo page of your current passport.", required: true },
    { docType: "prior_return", detail: "Last year's return, as filed.", required: true },
    { docType: "income_statement", detail: "W-2, 1099, P60 or P45 for the year being filed.", required: true },
    { docType: "bank_statement", detail: "Year-end statements for accounts held outside the US.", required: true },
    { docType: "expense_records", detail: "Receipts or summaries for anything you want to deduct.", required: false },
  ],
  other: [
    { docType: "photo_id", detail: "Photo page of your current passport.", required: true },
    { docType: "other", detail: "Anything you think will help us understand your situation.", required: false },
  ],
};

/** A client's top-level Drive folder: "<Client Name> - <clientId>". */
export function driveFolderName(client: { name: string | null; id: string }): string {
  return `${client.name ?? "Client"} - ${client.id}`;
}

/** The Drive subfolder a document is filed under: its tax year, or its category. */
export function folderFor(document: Pick<PortalDocument, "year" | "category">): string {
  return document.year !== null ? String(document.year) : (document.category ?? "Correspondence");
}

export type DocumentFolder = { name: string; kind: "year" | "category"; documents: PortalDocument[] };

/** Groups documents the way Drive stores them: year folders newest first, then categories. */
export function groupByFolder(documents: PortalDocument[]): DocumentFolder[] {
  const folders = new Map<string, DocumentFolder>();

  for (const document of documents) {
    const name = folderFor(document);
    const folder = folders.get(name) ?? {
      name,
      kind: document.year !== null ? "year" : "category",
      documents: [],
    };
    folder.documents.push(document);
    folders.set(name, folder);
  }

  const order = (folder: DocumentFolder) =>
    folder.kind === "year" ? -Number(folder.name) : CATEGORIES.indexOf(folder.name as Category) + 1;

  return [...folders.values()].sort((a, b) => order(a) - order(b));
}

/** Tax years a client can tag a document with: the current filing year and the six before. */
export const TAX_YEARS = [2026, 2025, 2024, 2023, 2022, 2021, 2020];

export const UPLOAD_LIMITS = {
  maxBytes: 25 * 1024 * 1024,
  accept: ".pdf,.jpg,.jpeg,.png,.heic",
  description: "PDF, JPG, PNG or HEIC, up to 25 MB each",
};
