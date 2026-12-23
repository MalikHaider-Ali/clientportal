import Link from "next/link";
import { FileIcon, FolderIcon, ImageIcon } from "@/components/ui/icons";
import { StatusBadge } from "@/components/ui/status-badge";
import { docType, groupByFolder } from "@/lib/portal/checklists";
import { formatBytes, formatDate, plural } from "@/lib/portal/format";
import { documentStatus } from "@/lib/portal/status";
import type { PortalDocument } from "@/lib/portal/types";

type FolderTreeProps = {
  documents: PortalDocument[];
  /** Makes each file name a link, e.g. to the document's detail page. */
  hrefFor?: (document: PortalDocument) => string;
  /** Extra control at the end of a row, e.g. "Send for approval". */
  action?: (document: PortalDocument) => React.ReactNode;
  /** How to describe the uploader. Staff see "Client"/"Staff"; clients see "You"/"Your adviser". */
  viewer: "staff" | "client";
};

/**
 * Documents grouped the way Google Drive stores them: one folder per tax year
 * (newest first), then the category folders. Read-only.
 */
export function FolderTree({ documents, hrefFor, action, viewer }: FolderTreeProps) {
  const folders = groupByFolder(documents);

  return (
    <div className="divide-y divide-hairline">
      {folders.map((folder) => (
        <section key={folder.name} aria-label={`Folder ${folder.name}`}>
          <div className="flex items-center gap-2 bg-hover px-5 py-2.5">
            <FolderIcon className="shrink-0 text-ink-muted" />
            <h3 className={`text-sm font-semibold text-ink ${folder.kind === "year" ? "font-mono-tabular" : ""}`}>
              {folder.name}
            </h3>
            {folder.kind === "year" && <span className="text-sm text-ink-muted">tax year</span>}
            <span className="ml-auto text-xs text-ink-muted">{plural(folder.documents.length, "file")}</span>
          </div>
          <ul className="divide-y divide-hairline">
            {folder.documents.map((document) => (
              <DocumentRow
                key={document.id}
                document={document}
                href={hrefFor?.(document)}
                action={action?.(document)}
                hasActionColumn={Boolean(action)}
                viewer={viewer}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function uploaderLabel(document: PortalDocument, viewer: "staff" | "client"): string {
  if (viewer === "staff") return document.uploadedBy === "client" ? "Client" : "Staff";
  return document.uploadedBy === "client" ? "You" : "Your adviser";
}

function DocumentRow({
  document,
  href,
  action,
  hasActionColumn,
  viewer,
}: {
  document: PortalDocument;
  href?: string;
  action?: React.ReactNode;
  /** Reserves the action's space on every row, so the status badges line up. */
  hasActionColumn: boolean;
  viewer: "staff" | "client";
}) {
  const status = documentStatus(document);
  const Glyph = document.mimeType.startsWith("image/") ? ImageIcon : FileIcon;

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
      <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md border border-hairline bg-hover text-ink-muted">
          <Glyph />
        </span>
        <div className="min-w-0">
          {href ? (
            <Link href={href} className="block truncate rounded text-sm font-medium text-ink hover:text-accent hover:underline">
              {document.fileName}
            </Link>
          ) : (
            <p className="truncate text-sm font-medium text-ink">{document.fileName}</p>
          )}
          <p className="mt-0.5 text-xs text-ink-muted">
            {docType(document.docType).label} · {formatBytes(document.sizeBytes)} ·{" "}
            {uploaderLabel(document, viewer)}, {formatDate(document.uploadedAt)}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3 pl-11 sm:pl-0">
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        {hasActionColumn && <div className="flex justify-end sm:w-32">{action}</div>}
      </div>
    </li>
  );
}
