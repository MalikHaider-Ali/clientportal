import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApprovalOutcome } from "@/components/documents/approval-record";
import { DocumentPreview } from "@/components/documents/document-preview";
import { ApprovalDecision } from "@/components/portal/approval-decision";
import { buttonClass } from "@/components/ui/button";
import {
  Breadcrumbs,
  Notice,
  PageHeader,
  Section,
  SectionSkeleton,
  Skeleton,
} from "@/components/ui/layout";
import { StatusBadge } from "@/components/ui/status-badge";
import { requireClient } from "@/lib/auth/dal";
import { getMockPortalClient } from "@/lib/mock/data";
import { docType } from "@/lib/portal/checklists";
import { formatBytes, formatDate, plural } from "@/lib/portal/format";
import { approvalStatus } from "@/lib/portal/status";

export const metadata: Metadata = { title: "Review document" };

type Props = PageProps<"/portal/approvals/[approvalId]">;

export default function ApprovalPage(props: Props) {
  return (
    <Suspense fallback={<ApprovalSkeleton />}>
      <ApprovalScreen params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function ApprovalScreen({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const session = await requireClient();
  const { approvalId } = await params;
  if ((await searchParams).state === "loading") return <ApprovalSkeleton />;

  // UI pass: sample data. Phase (e) loads the request by id AND client id, so
  // one client can never open another's.
  const client = getMockPortalClient();
  const approval = client.approvals.find((candidate) => candidate.id === approvalId);
  const document = client.documents.find((candidate) => candidate.id === approval?.documentId);
  if (!approval || !document) notFound();

  const status = approvalStatus(approval);
  const signedCopy = client.documents.find((candidate) => candidate.sourceDocumentId === document.id);

  return (
    <>
      <Breadcrumbs items={[{ label: "Home", href: "/portal" }, { label: document.fileName }]} />

      <PageHeader title={<span className="[overflow-wrap:anywhere]">{document.fileName}</span>}>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-secondary">
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          <span>
            Sent by {approval.requestedBy}, {formatDate(approval.requestedAt)}
          </span>
        </div>
      </PageHeader>

      <div className="mt-6 grid items-start gap-6 *:min-w-0 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          {approval.message && (
            <figure className="rounded-lg border border-hairline bg-surface px-5 py-4">
              <figcaption className="text-xs font-medium text-ink-muted">
                A note from {approval.requestedBy}
              </figcaption>
              <blockquote className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{approval.message}</blockquote>
            </figure>
          )}

          <DocumentPreview document={document} signatureLine={approval.requiresSignature} />

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-muted">
            <span>
              {docType(document.docType).label} · {plural(document.pages, "page")} · {formatBytes(document.sizeBytes)}
            </span>
            {/* UI pass: no file to open yet. Phase (d) streams the PDF from Drive. */}
            <span className={buttonClass("secondary", "cursor-default opacity-60")} aria-disabled="true">
              Open the full document
            </span>
          </div>
        </div>

        <div className="lg:sticky lg:top-6 lg:col-span-2">
          {/* Pending requests get the interactive panel, which titles itself as the client decides. */}
          {approval.status === "pending" && (
            <ApprovalDecision
              requiresSignature={approval.requiresSignature}
              requestedBy={approval.requestedBy}
              defaultSignerName={client.intake?.fullName ?? session.name ?? ""}
            />
          )}

          {approval.status !== "pending" && (
          <Section title="Your decision">
            {approval.status === "approved" && (
              <div className="space-y-4">
                <Notice tone="success" title={approval.signature ? "You signed and approved this" : "You approved this"}>
                  <ApprovalOutcome approval={approval} />
                </Notice>
                {approval.signature && (
                  <div className="rounded-md border border-hairline bg-hover px-4 py-3">
                    <p className="text-xs text-ink-muted">Your signature</p>
                    {/* UI pass: drawn signatures show the stored image here; the sample one is typed. */}
                    <p className="font-display mt-1 text-3xl text-ink italic">{approval.signature.signerName}</p>
                  </div>
                )}
                {signedCopy && (
                  <p className="text-sm text-ink-secondary">
                    Signed copy: <span className="font-medium break-all text-ink">{signedCopy.fileName}</span>, in{" "}
                    <Link
                      href="/portal/documents"
                      className="font-medium text-accent hover:text-accent-hover hover:underline"
                    >
                      your documents
                    </Link>
                    .
                  </p>
                )}
              </div>
            )}

            {approval.status === "rejected" && (
              <div className="space-y-4">
                <Notice tone="rejected" title="You rejected this">
                  <ApprovalOutcome approval={approval} />
                </Notice>
                <p className="text-sm text-ink-secondary">
                  {approval.requestedBy} will send a corrected version for you to review. You don&apos;t need to do
                  anything else here.
                </p>
              </div>
            )}
          </Section>
          )}
        </div>
      </div>
    </>
  );
}

function ApprovalSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading document">
      <Skeleton className="mb-4 h-4 w-56 max-w-full" />
      <Skeleton className="h-8 w-96 max-w-full" />
      <Skeleton className="mt-3 h-5 w-64 max-w-full" />
      <div className="mt-6 grid items-start gap-6 *:min-w-0 lg:grid-cols-5">
        <Skeleton className="aspect-[1/1.2] w-full rounded-lg lg:col-span-3" />
        <div className="lg:col-span-2">
          <SectionSkeleton rows={4} />
        </div>
      </div>
    </div>
  );
}
