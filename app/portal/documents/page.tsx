import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FolderTree } from "@/components/documents/folder-tree";
import { Checklist, checklistFor, outstanding } from "@/components/portal/checklist";
import { UploadPanel, type QueuedFile } from "@/components/portal/upload-panel";
import { buttonClass } from "@/components/ui/button";
import { FileIcon } from "@/components/ui/icons";
import { EmptyState, Notice, PageHeader, Section, SectionSkeleton, Skeleton } from "@/components/ui/layout";
import { requireClient } from "@/lib/auth/dal";
import { getMockNewPortalClient, getMockPortalClient } from "@/lib/mock/data";
import { plural } from "@/lib/portal/format";
import type { Approval, PortalDocument } from "@/lib/portal/types";

export const metadata: Metadata = { title: "Documents" };

type Props = PageProps<"/portal/documents">;

// UI pass: files shown waiting in the upload list, so the tagging controls,
// the tax-year suggestion and a refused file can all be reviewed without
// choosing real files. ?state=empty starts with an empty list.
const SAMPLE_QUEUE: QueuedFile[] = [
  {
    id: "sample-1",
    name: "bristol-flat-valuation-oct-2026.pdf",
    size: 1_240_000,
    mimeType: "application/pdf",
    docType: "asset_statement",
    year: 2026,
    yearSource: "file name",
    state: "ready",
    progress: 0,
  },
  {
    id: "sample-2",
    name: "IMG_4471.jpg",
    size: 3_480_000,
    mimeType: "image/jpeg",
    docType: "",
    year: 2025,
    yearSource: "file date",
    state: "ready",
    progress: 0,
  },
  {
    id: "sample-3",
    name: "HSBC-statements-2019-2026.zip",
    size: 18_900_000,
    mimeType: "application/zip",
    docType: "",
    year: 2026,
    yearSource: null,
    state: "refused",
    progress: 0,
    problem: "ZIP files can't be uploaded. Use PDF, JPG, PNG or HEIC.",
  },
];

export default function DocumentsPage({ searchParams }: Props) {
  return (
    <>
      <PageHeader
        title="Documents"
        description="Upload what we've asked for and see everything you and your adviser have shared."
      />
      <div className="mt-6">
        <Suspense fallback={<DocumentsSkeleton />}>
          <Documents searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Documents({ searchParams }: Pick<Props, "searchParams">) {
  await requireClient();
  const { state } = await searchParams;
  if (state === "loading") return <DocumentsSkeleton />;

  // UI pass: sample data. Phase (d) loads this client's documents only.
  const client = state === "empty" ? getMockNewPortalClient() : getMockPortalClient();
  const rows = client.intake ? checklistFor(client.intake.serviceType, client.documents) : [];
  const needed = outstanding(rows);
  const received = rows.filter((row) => row.received).length;

  return (
    <div className="grid items-start gap-6 *:min-w-0 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {!client.intake && (
          <Notice title="Tell us what you need first">
            Your document list depends on the help you&apos;re after.{" "}
            <Link href="/portal/intake" className="font-medium text-accent hover:text-accent-hover hover:underline">
              Fill in your information
            </Link>{" "}
            and we&apos;ll show exactly what to send. You can still upload files now.
          </Notice>
        )}

        <UploadPanel initialQueue={state === "empty" ? [] : SAMPLE_QUEUE} />

        <Section
          title="Your documents"
          description={
            client.documents.length > 0
              ? `${plural(client.documents.length, "file")}, sorted by tax year and type.`
              : undefined
          }
          flush
        >
          {client.documents.length === 0 ? (
            <EmptyState icon={<FileIcon width={20} height={20} />} title="Nothing uploaded yet">
              Files you upload appear here, sorted into folders by tax year and type. Documents your adviser
              shares with you appear here too.
            </EmptyState>
          ) : (
            <FolderTree
              documents={client.documents}
              viewer="client"
              action={(document) => <ReviewLink document={document} approvals={client.approvals} />}
            />
          )}
        </Section>
      </div>

      {/* On a phone the list of what to send comes first, above the upload box. */}
      <aside className="max-lg:order-first lg:sticky lg:top-6">
        <Section
          title="What we need from you"
          description={
            rows.length === 0
              ? undefined
              : needed.length === 0
                ? "Everything we need is in. Thank you."
                : `${received} of ${rows.length} received.`
          }
          flush
        >
          {rows.length === 0 ? (
            <EmptyState
              title="No list yet"
              action={
                <Link href="/portal/intake" className={buttonClass("secondary")}>
                  Fill in your information
                </Link>
              }
            >
              We&apos;ll list the documents to send once we know what you need.
            </EmptyState>
          ) : (
            <Checklist rows={rows} />
          )}
        </Section>
      </aside>
    </div>
  );
}

/** A document waiting on the client links straight to its approval screen. */
function ReviewLink({ document, approvals }: { document: PortalDocument; approvals: Approval[] }) {
  const pending = approvals.find(
    (approval) => approval.documentId === document.id && approval.status === "pending",
  );
  if (!pending) return null;
  return (
    <Link href={`/portal/approvals/${pending.id}`} className={buttonClass("secondary", "", "sm")}>
      {pending.requiresSignature ? "Review and sign" : "Review"}
    </Link>
  );
}

function DocumentsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading documents" className="grid items-start gap-6 *:min-w-0 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Skeleton className="h-52 w-full rounded-lg" />
        <SectionSkeleton rows={5} />
      </div>
      <SectionSkeleton rows={4} />
    </div>
  );
}
