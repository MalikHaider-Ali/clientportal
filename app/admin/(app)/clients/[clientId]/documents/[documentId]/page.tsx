import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SendForApprovalForm } from "@/components/admin/send-for-approval-form";
import { ApprovalOutcome } from "@/components/documents/approval-record";
import { DocumentPreview } from "@/components/documents/document-preview";
import { ExternalLinkIcon } from "@/components/ui/icons";
import {
  Breadcrumbs,
  DetailList,
  Notice,
  PageHeader,
  Section,
  SectionSkeleton,
  Skeleton,
} from "@/components/ui/layout";
import { OneShotButton } from "@/components/ui/one-shot-button";
import { StatusBadge } from "@/components/ui/status-badge";
import { requireAdmin } from "@/lib/auth/dal";
import { getMockClient } from "@/lib/mock/data";
import { docType, driveFolderName, folderFor } from "@/lib/portal/checklists";
import { formatBytes, formatDate, formatDateTime, plural } from "@/lib/portal/format";
import { approvalStatus, documentStatus } from "@/lib/portal/status";
import type { Approval, ClientRecord, PortalDocument } from "@/lib/portal/types";

export const metadata: Metadata = { title: "Document" };

type Props = PageProps<"/admin/clients/[clientId]/documents/[documentId]">;

export default function AdminDocumentPage(props: Props) {
  return (
    <Suspense fallback={<DocumentDetailSkeleton />}>
      <DocumentDetail params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function DocumentDetail({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  await requireAdmin();
  const { clientId, documentId } = await params;
  if ((await searchParams).state === "loading") return <DocumentDetailSkeleton />;

  // UI pass: sample data. Phase (e) loads the document and its approvals, scoped to the client.
  const client = getMockClient(clientId);
  const document = client?.documents.find((candidate) => candidate.id === documentId);
  if (!client || !document) notFound();

  const clientName = client.name ?? client.email;
  const base = `/admin/clients/${client.id}`;
  const status = documentStatus(document);
  const type = docType(document.docType);

  const requests = client.approvals
    .filter((approval) => approval.documentId === document.id)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  const latest = requests[0];

  const isSignedCopy = document.docType === "signed_copy";
  const source = isSignedCopy
    ? client.documents.find((candidate) => candidate.id === document.sourceDocumentId)
    : undefined;
  const signedCopy = client.documents.find((candidate) => candidate.sourceDocumentId === document.id);

  const canSend = !isSignedCopy && (!latest || latest.status === "rejected");

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Clients", href: "/admin/clients" },
          { label: clientName, href: base },
          { label: document.fileName },
        ]}
      />

      <PageHeader title={<span className="[overflow-wrap:anywhere]">{document.fileName}</span>}>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-secondary">
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          <span>{type.label}</span>
          <span>
            For{" "}
            <Link href={base} className="font-medium text-accent hover:text-accent-hover hover:underline">
              {clientName}
            </Link>
          </span>
        </div>
      </PageHeader>

      <div className="mt-6 grid items-start gap-6 *:min-w-0 @4xl:grid-cols-5">
        <div className="@4xl:col-span-3">
          <DocumentPreview
            document={document}
            signatureLine={Boolean(latest?.requiresSignature) || type.key === "draft_return" || type.key === "engagement_letter"}
          />
        </div>

        <div className="space-y-6 @4xl:col-span-2">
          <Section title={canSend ? "Send for approval" : "Approval"}>
            <ApprovalPanel
              client={client}
              clientName={clientName}
              document={document}
              latest={latest}
              canSend={canSend}
              source={source}
              signedCopy={signedCopy}
              base={base}
            />
          </Section>

          {requests.length > 0 && (
            <Section title="Request history" flush>
              <ul className="divide-y divide-hairline">
                {requests.map((request) => {
                  const meta = approvalStatus(request);
                  return (
                    <li key={request.id} className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm text-ink">
                          Sent by {request.requestedBy}, {formatDate(request.requestedAt)}
                        </p>
                        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      </div>
                      {request.message && (
                        <p className="mt-1.5 text-sm text-ink-muted">“{request.message}”</p>
                      )}
                      <ApprovalOutcome approval={request} />
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}

          <Section title="File details" flush>
            <DetailList
              items={[
                { label: "Type", value: type.label },
                {
                  label: "Drive folder",
                  value: (
                    <span className="break-all">
                      {driveFolderName(client)} / {folderFor(document)}
                    </span>
                  ),
                },
                {
                  label: "Size",
                  value: `${formatBytes(document.sizeBytes)} · ${plural(document.pages, "page")}`,
                },
                {
                  label: "Uploaded",
                  value: `${document.uploadedBy === "client" ? clientName : "Staff"}, ${formatDateTime(document.uploadedAt)}`,
                },
                {
                  label: "Drive file",
                  // UI pass: links to Drive's root. The real link opens this file.
                  value: (
                    <a
                      href="https://drive.google.com/drive/"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-accent hover:text-accent-hover hover:underline"
                    >
                      Open in Drive
                      <ExternalLinkIcon width={13} height={13} />
                    </a>
                  ),
                },
              ]}
            />
          </Section>
        </div>
      </div>
    </>
  );
}

function ApprovalPanel({
  client,
  clientName,
  document,
  latest,
  canSend,
  source,
  signedCopy,
  base,
}: {
  client: ClientRecord;
  clientName: string;
  document: PortalDocument;
  latest: Approval | undefined;
  canSend: boolean;
  source: PortalDocument | undefined;
  signedCopy: PortalDocument | undefined;
  base: string;
}) {
  const link = "font-medium text-accent hover:text-accent-hover hover:underline";

  if (document.docType === "signed_copy") {
    return (
      <Notice tone="success" title="Signed copy">
        Produced when {clientName} signed
        {source ? (
          <>
            {" "}
            <Link href={`${base}/documents/${source.id}`} className={`${link} break-all`}>
              {source.fileName}
            </Link>
          </>
        ) : (
          " the original"
        )}
        . It can&apos;t be sent for approval again.
      </Notice>
    );
  }

  if (latest?.status === "pending") {
    return (
      <div className="space-y-4">
        <Notice tone="pending" title={`Waiting for ${clientName}`}>
          Sent {formatDateTime(latest.requestedAt)}
          {latest.requiresSignature ? ", signature required." : "."} You&apos;ll see their answer here.
        </Notice>
        <OneShotButton pendingLabel="Sending…" doneLabel={`Reminder sent to ${client.email}`}>
          Send a reminder
        </OneShotButton>
      </div>
    );
  }

  if (latest?.status === "approved") {
    return (
      <div className="space-y-3">
        <Notice
          tone="success"
          title={latest.signature ? `Approved and signed by ${clientName}` : `Approved by ${clientName}`}
        >
          <ApprovalOutcome approval={latest} />
        </Notice>
        {signedCopy && (
          <p className="text-sm text-ink-secondary">
            Signed copy:{" "}
            <Link href={`${base}/documents/${signedCopy.id}`} className={`${link} break-all`}>
              {signedCopy.fileName}
            </Link>
          </p>
        )}
      </div>
    );
  }

  if (!canSend) return null;

  return (
    <div className="space-y-5">
      {latest?.status === "rejected" && (
        <Notice tone="rejected" title={`${clientName} rejected this document`}>
          {latest.reason}
          <span className="mt-1.5 block text-ink-muted">
            If the fix needs a new file, upload it from the client&apos;s page instead of sending this one again.
          </span>
        </Notice>
      )}
      <SendForApprovalForm
        clientName={clientName}
        clientEmail={client.email}
        defaultRequiresSignature={document.docType === "draft_return" || document.docType === "engagement_letter"}
      />
    </div>
  );
}

function DocumentDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading document">
      <Skeleton className="mb-4 h-4 w-64 max-w-full" />
      <Skeleton className="h-8 w-80 max-w-full" />
      <Skeleton className="mt-3 h-5 w-72 max-w-full" />
      <div className="mt-6 grid items-start gap-6 *:min-w-0 @4xl:grid-cols-5">
        <Skeleton className="aspect-[1/1.2] w-full rounded-lg @4xl:col-span-3" />
        <div className="space-y-6 @4xl:col-span-2">
          <SectionSkeleton rows={2} />
          <SectionSkeleton rows={4} />
        </div>
      </div>
    </div>
  );
}
