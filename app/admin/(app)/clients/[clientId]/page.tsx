import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReinviteButton, StaffUploadButton } from "@/components/admin/staff-upload-dialog";
import { ApprovalList } from "@/components/documents/approval-record";
import { FolderTree } from "@/components/documents/folder-tree";
import { buttonClass } from "@/components/ui/button";
import { ExternalLinkIcon, FileIcon, PenIcon } from "@/components/ui/icons";
import {
  Breadcrumbs,
  DetailList,
  EmptyState,
  Notice,
  PageHeader,
  Section,
  SectionSkeleton,
  Skeleton,
} from "@/components/ui/layout";
import { StatusBadge } from "@/components/ui/status-badge";
import { StepList, type Step } from "@/components/ui/steps";
import { requireAdmin } from "@/lib/auth/dal";
import { getMockClient } from "@/lib/mock/data";
import { driveFolderName, serviceLabel } from "@/lib/portal/checklists";
import { formatDate, formatDateTime, plural } from "@/lib/portal/format";
import { ONBOARDING_STATUS } from "@/lib/portal/status";
import type { ClientRecord, PortalDocument } from "@/lib/portal/types";

export const metadata: Metadata = { title: "Client" };

type Props = PageProps<"/admin/clients/[clientId]">;

export default function AdminClientPage(props: Props) {
  return (
    <Suspense fallback={<ClientDetailSkeleton />}>
      <ClientDetail params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function ClientDetail({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  await requireAdmin();
  const { clientId } = await params;
  if ((await searchParams).state === "loading") return <ClientDetailSkeleton />;

  // UI pass: sample data. Later phases load the client and their records by id.
  const client = getMockClient(clientId);
  if (!client) notFound();

  const displayName = client.name ?? client.email;
  const status = ONBOARDING_STATUS[client.status];
  const base = `/admin/clients/${client.id}`;
  const hasAccount = Boolean(client.accountCreatedAt);

  return (
    <>
      <Breadcrumbs items={[{ label: "Clients", href: "/admin/clients" }, { label: displayName }]} />

      <PageHeader
        title={displayName}
        actions={
          hasAccount ? (
            <StaffUploadButton clientName={displayName} />
          ) : (
            <ReinviteButton
              email={client.email}
              label={client.status === "expired" ? "Reissue invitation" : "Resend invitation"}
              variant={client.status === "expired" ? "primary" : "secondary"}
            />
          )
        }
      >
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-secondary">
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          {client.name && <span className="break-all">{client.email}</span>}
          <span>
            {hasAccount
              ? `Client since ${formatDate(client.accountCreatedAt!)}`
              : `Invited ${formatDate(client.invitedAt)}`}
          </span>
        </div>
      </PageHeader>

      {client.status === "expired" && (
        <div className="mt-6">
          <Notice tone="rejected" title={`Invitation expired on ${formatDate(client.inviteExpiresAt)}`}>
            The link was never used. Reissue it to send a new one; the old link stays dead.
          </Notice>
        </div>
      )}

      <div className="mt-6 grid items-start gap-6 *:min-w-0 @4xl:grid-cols-3">
        <div className="space-y-6 @4xl:col-span-2">
          <Section
            title="Documents"
            description={<DriveFolder client={client} />}
            flush
          >
            {client.documents.length === 0 ? (
              <EmptyState icon={<FileIcon width={20} height={20} />} title="No documents yet">
                {hasAccount
                  ? "Files appear here as the client uploads them, sorted into tax-year and category folders. You can also upload one yourself."
                  : "A Google Drive folder is created when the client uploads their first document."}
              </EmptyState>
            ) : (
              <FolderTree
                documents={client.documents}
                viewer="staff"
                hrefFor={(document) => `${base}/documents/${document.id}`}
                action={(document) => <DocumentAction document={document} href={`${base}/documents/${document.id}`} />}
              />
            )}
          </Section>

          <Section title="Approvals" description="Documents sent to the client to approve or sign." flush>
            {client.approvals.length === 0 ? (
              <EmptyState icon={<PenIcon width={20} height={20} />} title="Nothing sent for approval">
                Open a document and choose “Send for approval” to ask the client to approve or sign it.
              </EmptyState>
            ) : (
              <ApprovalList
                approvals={client.approvals}
                documents={client.documents}
                viewer="staff"
                hrefFor={(approval) => `${base}/documents/${approval.documentId}`}
              />
            )}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Onboarding">
            <StepList steps={onboardingSteps(client)} />
          </Section>

          <Section title="Information form" flush>
            {client.intake ? (
              <DetailList
                items={[
                  { label: "Service", value: serviceLabel(client.intake.serviceType) },
                  ...(client.intake.clarification
                    ? [{ label: "In their words", value: client.intake.clarification }]
                    : []),
                  { label: "Legal name", value: client.intake.fullName },
                  { label: "Phone", value: <span className="font-mono-tabular">{client.intake.phone}</span> },
                  { label: "Lives in", value: client.intake.countryOfResidence },
                  { label: "Citizenship", value: client.intake.citizenships },
                  {
                    label: "Tax years",
                    value: <span className="font-mono-tabular">{[...client.intake.taxYears].sort().join(", ")}</span>,
                  },
                  ...(client.intake.notes ? [{ label: "Notes", value: client.intake.notes }] : []),
                  { label: "Submitted", value: formatDateTime(client.intake.submittedAt) },
                ]}
              />
            ) : (
              <EmptyState title="Not submitted yet">
                {hasAccount
                  ? "The client has an account but hasn't sent the form."
                  : "The form opens once the client has set up their account."}
              </EmptyState>
            )}
          </Section>

          <Section title="Activity" description="From the audit log." flush>
            <ul className="divide-y divide-hairline">
              {client.activity.map((entry) => (
                <li key={entry.id} className="px-5 py-3">
                  <p className="text-sm text-ink-secondary">{entry.text}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{formatDateTime(entry.at)}</p>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </>
  );
}

function DriveFolder({ client }: { client: ClientRecord }) {
  if (!client.driveFolderId || !client.name) {
    return "No Drive folder yet.";
  }
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <span>
        {plural(client.documents.length, "file")} in{" "}
        <span className="font-medium break-all text-ink-secondary">{driveFolderName(client)}</span>
      </span>
      {/* UI pass: links to Drive's root. The real link opens the client's folder. */}
      <a
        href="https://drive.google.com/drive/"
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 font-medium text-accent hover:text-accent-hover hover:underline"
      >
        Open in Drive
        <ExternalLinkIcon width={13} height={13} />
      </a>
    </span>
  );
}

/** What staff can do with a document from the list: send it, or see where its request stands. */
function DocumentAction({ document, href }: { document: PortalDocument; href: string }) {
  if (document.docType === "signed_copy" || document.uploadedBy === "client") {
    return (
      <Link href={href} className={buttonClass("quiet", "", "sm")}>
        View
      </Link>
    );
  }
  if (document.status === "uploaded" || document.status === "rejected") {
    return (
      <Link href={href} className={buttonClass("secondary", "", "sm")}>
        Send for approval
      </Link>
    );
  }
  return (
    <Link href={href} className={buttonClass("quiet", "", "sm")}>
      View request
    </Link>
  );
}

function onboardingSteps(client: ClientRecord): Step[] {
  const opened = client.status !== "invited" && client.status !== "expired";
  const steps: { label: string; done: boolean; detail?: string }[] = [
    { label: "Invitation sent", done: true, detail: formatDateTime(client.invitedAt) },
    {
      label: "Link opened",
      done: opened,
      detail: opened
        ? undefined
        : `Link ${client.status === "expired" ? "expired" : "expires"} ${formatDate(client.inviteExpiresAt)}`,
    },
    {
      label: "Account created",
      done: Boolean(client.accountCreatedAt),
      detail: client.accountCreatedAt && formatDateTime(client.accountCreatedAt),
    },
    {
      label: "Information form submitted",
      done: Boolean(client.intake),
      detail: client.intake && formatDateTime(client.intake.submittedAt),
    },
    {
      label: "Documents received",
      done: client.status === "documents_received",
      detail:
        client.status === "documents_received"
          ? "Everything on the checklist is in"
          : client.documents.length > 0
            ? "Some checklist items are still outstanding"
            : undefined,
    },
  ];

  const firstOpen = steps.findIndex((step) => !step.done);
  return steps.map((step, index) => ({
    label: step.label,
    detail: step.detail,
    state: step.done ? "done" : index === firstOpen && client.status !== "expired" ? "current" : "todo",
  }));
}

function ClientDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading client">
      <Skeleton className="mb-4 h-4 w-40" />
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-3 h-5 w-80 max-w-full" />
      <div className="mt-6 grid items-start gap-6 *:min-w-0 @4xl:grid-cols-3">
        <div className="space-y-6 @4xl:col-span-2">
          <SectionSkeleton rows={5} />
          <SectionSkeleton rows={2} />
        </div>
        <div className="space-y-6">
          <SectionSkeleton rows={3} />
          <SectionSkeleton rows={4} />
        </div>
      </div>
    </div>
  );
}
