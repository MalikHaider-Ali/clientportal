import Link from "next/link";
import { PenIcon } from "@/components/ui/icons";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate, formatDateTime } from "@/lib/portal/format";
import { approvalStatus } from "@/lib/portal/status";
import type { Approval, PortalDocument } from "@/lib/portal/types";

type ApprovalListProps = {
  approvals: Approval[];
  documents: PortalDocument[];
  /** Where a row's document name links to. */
  hrefFor: (approval: Approval) => string;
  viewer: "staff" | "client";
};

/** Approval requests, newest first: what was asked, of whom, and how it ended. */
export function ApprovalList({ approvals, documents, hrefFor, viewer }: ApprovalListProps) {
  const sorted = [...approvals].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

  return (
    <ul className="divide-y divide-hairline">
      {sorted.map((approval) => {
        const document = documents.find((candidate) => candidate.id === approval.documentId);
        const status = approvalStatus(approval);
        return (
          <li key={approval.id} className="px-5 py-3.5">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
              <div className="min-w-0">
                <Link
                  href={hrefFor(approval)}
                  className="block truncate rounded text-sm font-medium text-ink hover:text-accent hover:underline"
                >
                  {document?.fileName ?? "Document"}
                </Link>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {viewer === "staff" ? `Sent by ${approval.requestedBy}` : `From ${approval.requestedBy}`},{" "}
                  {formatDate(approval.requestedAt)}
                  {approval.requiresSignature && " · Signature required"}
                </p>
              </div>
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            </div>
            <ApprovalOutcome approval={approval} />
          </li>
        );
      })}
    </ul>
  );
}

/** The decision on a request: who signed and when, or why it was rejected. */
export function ApprovalOutcome({ approval }: { approval: Approval }) {
  if (approval.status === "rejected" && approval.reason) {
    return (
      <blockquote className="mt-2.5 border-l-2 border-rejected-border pl-3 text-sm text-ink-secondary">
        <p>{approval.reason}</p>
        {approval.decidedAt && (
          <footer className="mt-1 text-xs text-ink-muted">Rejected {formatDateTime(approval.decidedAt)}</footer>
        )}
      </blockquote>
    );
  }

  if (approval.status === "approved" && approval.decidedAt) {
    return (
      <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs text-ink-muted">
        {approval.signature ? (
          <>
            <PenIcon width={13} height={13} />
            {approval.signature.type === "drawn" ? "Drawn signature" : "Typed signature"} by{" "}
            {approval.signature.signerName}, {formatDateTime(approval.signature.signedAt)}
          </>
        ) : (
          <>Approved {formatDateTime(approval.decidedAt)}</>
        )}
        {approval.decidedIp && (
          <>
            {" · IP "}
            <span className="font-mono-tabular">{approval.decidedIp}</span>
          </>
        )}
      </p>
    );
  }

  return null;
}
