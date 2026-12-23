import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ApprovalList } from "@/components/documents/approval-record";
import { checklistFor, outstanding } from "@/components/portal/checklist";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRightIcon, CheckCircleIcon, FileIcon, FolderIcon, PenIcon } from "@/components/ui/icons";
import { EmptyState, PageHeader, Section, SectionSkeleton, Skeleton } from "@/components/ui/layout";
import { StatusBadge } from "@/components/ui/status-badge";
import { StepBar, type Step } from "@/components/ui/steps";
import { requireClient } from "@/lib/auth/dal";
import { getMockNewPortalClient, getMockPortalClient } from "@/lib/mock/data";
import { groupByFolder, serviceLabel } from "@/lib/portal/checklists";
import { firstName, formatDate, plural } from "@/lib/portal/format";
import type { ClientRecord } from "@/lib/portal/types";

export const metadata: Metadata = { title: "Home" };

type Props = PageProps<"/portal">;

export default function PortalHomePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PortalHomeSkeleton />}>
      <PortalHome searchParams={searchParams} />
    </Suspense>
  );
}

async function PortalHome({ searchParams }: Pick<Props, "searchParams">) {
  const session = await requireClient();
  const { state } = await searchParams;
  if (state === "loading") return <PortalHomeSkeleton />;

  // UI pass: sample data. ?state=empty shows a client who has only just created
  // their account. Later phases load everything for the signed-in client only.
  const client = state === "empty" ? getMockNewPortalClient() : getMockPortalClient();

  const checklist = client.intake ? checklistFor(client.intake.serviceType, client.documents) : [];
  const needed = outstanding(checklist);
  const pending = client.approvals
    .filter((approval) => approval.status === "pending")
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  const decided = client.approvals.filter((approval) => approval.status !== "pending");
  const folders = groupByFolder(client.documents);

  return (
    <>
      <PageHeader
        title={`Hello, ${firstName(session.name ?? client.name ?? "there")}`}
        description={
          !client.intake
            ? "Your account is ready. Two short steps and we can start work."
            : pending.length > 0
              ? `${plural(pending.length, "document")} ${pending.length === 1 ? "is" : "are"} waiting for your approval.`
              : "Nothing needs your attention right now."
        }
      />

      <NextStep client={client} neededLabels={needed.map((row) => row.label)} />

      <div className="mt-6 grid items-start gap-6 *:min-w-0 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section
            title="Needs your attention"
            description={pending.length > 0 ? "Documents your adviser has asked you to approve." : undefined}
            flush
          >
            {pending.length === 0 ? (
              <EmptyState icon={<CheckCircleIcon width={20} height={20} />} title="You're up to date">
                When your adviser sends a document for you to approve or sign, it appears here and we email you.
              </EmptyState>
            ) : (
              <ul className="divide-y divide-hairline">
                {pending.map((approval) => {
                  const document = client.documents.find((candidate) => candidate.id === approval.documentId);
                  return (
                    <li key={approval.id} className="flex flex-wrap items-start gap-x-4 gap-y-3 px-5 py-4">
                      <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-md border border-pending-border bg-pending-bg text-pending">
                        {approval.requiresSignature ? <PenIcon /> : <FileIcon />}
                      </span>
                      <div className="min-w-0 flex-1 basis-56">
                        <p className="text-sm font-medium break-words text-ink">{document?.fileName}</p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          From {approval.requestedBy}, {formatDate(approval.requestedAt)} ·{" "}
                          {approval.requiresSignature ? "Needs your signature" : "Needs your approval"}
                        </p>
                        {approval.message && (
                          <p className="mt-1.5 line-clamp-2 text-sm text-ink-secondary">{approval.message}</p>
                        )}
                      </div>
                      <Link href={`/portal/approvals/${approval.id}`} className={buttonClass("primary", "shrink-0")}>
                        {approval.requiresSignature ? "Review and sign" : "Review"}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          {decided.length > 0 && (
            <Section title="Approval history" description="Documents you've already approved, signed or rejected." flush>
              <ApprovalList
                approvals={decided}
                documents={client.documents}
                viewer="client"
                hrefFor={(approval) => `/portal/approvals/${approval.id}`}
              />
            </Section>
          )}
        </div>

        <div className="space-y-6">
          <Section
            title="Your documents"
            action={
              client.documents.length > 0 && (
                <Link
                  href="/portal/documents"
                  className="text-sm font-medium text-accent hover:text-accent-hover hover:underline"
                >
                  View all
                </Link>
              )
            }
            flush
          >
            {client.documents.length === 0 ? (
              <EmptyState
                icon={<FileIcon width={20} height={20} />}
                title="No documents yet"
                action={
                  <Link href="/portal/documents" className={buttonClass("secondary")}>
                    Upload documents
                  </Link>
                }
              >
                Everything you upload, and everything your adviser shares, is kept here.
              </EmptyState>
            ) : (
              <>
                <ul className="divide-y divide-hairline">
                  {folders.map((folder) => (
                    <li key={folder.name} className="flex items-center gap-2.5 px-5 py-2.5 text-sm">
                      <FolderIcon className="shrink-0 text-ink-muted" />
                      <span className={`text-ink ${folder.kind === "year" ? "font-mono-tabular" : ""}`}>
                        {folder.name}
                      </span>
                      {folder.kind === "year" && <span className="text-ink-muted">tax year</span>}
                      <span className="ml-auto text-xs text-ink-muted">{plural(folder.documents.length, "file")}</span>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-hairline px-5 py-3.5">
                  <Link href="/portal/documents" className={buttonClass("secondary", "w-full")}>
                    Upload documents
                  </Link>
                </div>
              </>
            )}
          </Section>

          <Section title="Your request" flush>
            {client.intake ? (
              <dl className="divide-y divide-hairline text-sm">
                <div className="px-5 py-3">
                  <dt className="text-ink-muted">Service</dt>
                  <dd className="mt-0.5 text-ink">{serviceLabel(client.intake.serviceType)}</dd>
                </div>
                <div className="px-5 py-3">
                  <dt className="text-ink-muted">Tax years</dt>
                  <dd className="font-mono-tabular mt-0.5 text-ink">
                    {[...client.intake.taxYears].sort().join(", ")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="text-ink-muted">Submitted {formatDate(client.intake.submittedAt)}</span>
                  <Link
                    href="/portal/intake"
                    className="font-medium text-accent hover:text-accent-hover hover:underline"
                  >
                    View or change
                  </Link>
                </div>
              </dl>
            ) : (
              <EmptyState title="Not sent yet">
                Tell us what you need and we&apos;ll list the documents to send.
              </EmptyState>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}

/** Where the client is in getting set up, and the one thing to do next. */
function NextStep({ client, neededLabels }: { client: ClientRecord; neededLabels: string[] }) {
  const hasIntake = Boolean(client.intake);
  const documentsDone = hasIntake && neededLabels.length === 0;

  const steps: Step[] = [
    { label: "Account created", state: "done" },
    { label: "Your information", state: hasIntake ? "done" : "current" },
    { label: "Your documents", state: documentsDone ? "done" : hasIntake ? "current" : "todo" },
  ];

  let message: React.ReactNode;
  let action: React.ReactNode = null;

  if (!hasIntake) {
    message = "Next: tell us what you need help with. It takes about five minutes.";
    action = (
      <Link href="/portal/intake" className={buttonClass("primary")}>
        Start the form
        <ArrowRightIcon />
      </Link>
    );
  } else if (!documentsDone) {
    message = (
      <>
        <StatusBadge tone="pending">{plural(neededLabels.length, "document")} still needed</StatusBadge>
        <span className="mt-1.5 block">{neededLabels.join(" · ")}</span>
      </>
    );
    action = (
      <Link href="/portal/documents" className={buttonClass("secondary")}>
        Upload documents
      </Link>
    );
  } else {
    message = (
      <>
        <StatusBadge tone="approved">Documents received</StatusBadge>
        <span className="mt-1.5 block">We have everything we asked for. Thank you.</span>
      </>
    );
  }

  return (
    <Card className="mt-6 px-5 py-4">
      <StepBar steps={steps} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-hairline pt-4">
        <div className="min-w-0 text-sm text-ink-secondary">{message}</div>
        {action}
      </div>
    </Card>
  );
}

function PortalHomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your portal">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-3 h-5 w-80 max-w-full" />
      <Skeleton className="mt-6 h-28 w-full rounded-lg" />
      <div className="mt-6 grid items-start gap-6 *:min-w-0 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <SectionSkeleton rows={2} />
          <SectionSkeleton rows={2} />
        </div>
        <div className="space-y-6">
          <SectionSkeleton rows={4} />
        </div>
      </div>
    </div>
  );
}
