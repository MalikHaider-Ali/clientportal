import { CheckCircleIcon, CircleIcon } from "@/components/ui/icons";
import { CHECKLISTS, docType } from "@/lib/portal/checklists";
import type { PortalDocument, ServiceType } from "@/lib/portal/types";

export type ChecklistRow = {
  key: string;
  label: string;
  detail: string;
  required: boolean;
  /** Undefined before anything can have been uploaded (on the information form). */
  received?: boolean;
};

/** The documents a service needs, marked off against what the client has uploaded. */
export function checklistFor(service: ServiceType, documents?: PortalDocument[]): ChecklistRow[] {
  return CHECKLISTS[service].map((item) => ({
    key: item.docType,
    label: docType(item.docType).label,
    detail: item.detail,
    required: item.required,
    received: documents?.some(
      (document) => document.uploadedBy === "client" && document.docType === item.docType,
    ),
  }));
}

/** Required items that have not been uploaded yet. */
export function outstanding(rows: ChecklistRow[]): ChecklistRow[] {
  return rows.filter((row) => row.required && row.received === false);
}

export function Checklist({ rows }: { rows: ChecklistRow[] }) {
  return (
    <ul className="divide-y divide-hairline">
      {rows.map((row) => (
        <li key={row.key} className="flex items-start gap-3 px-5 py-3">
          {row.received ? (
            <CheckCircleIcon width={18} height={18} className="mt-0.5 shrink-0 text-approved" />
          ) : (
            <CircleIcon width={18} height={18} className="mt-0.5 shrink-0 text-ink-muted" />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink">
              {row.label}
              {!row.required && <span className="font-normal text-ink-muted"> (if you have it)</span>}
            </p>
            <p className="mt-0.5 text-sm text-ink-muted">{row.detail}</p>
            {row.received !== undefined && (
              <p
                className={`mt-1 text-xs font-medium ${row.received ? "text-approved" : row.required ? "text-pending" : "text-ink-muted"}`}
              >
                {row.received ? "Received" : row.required ? "Still needed" : "Not sent"}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
