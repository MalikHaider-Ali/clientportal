import { docType } from "@/lib/portal/checklists";
import type { PortalDocument } from "@/lib/portal/types";

/**
 * Stand-in for the document viewer. It draws a sheet of paper with the file's
 * title and ruled lines; the real viewer (the PDF from Drive, streamed through
 * the app) replaces the inside of the frame in phase (d).
 */
export function DocumentPreview({
  document,
  signatureLine = false,
}: {
  document: PortalDocument;
  /** Shows where the signature will be placed on the last page. */
  signatureLine?: boolean;
}) {
  const type = docType(document.docType).label;
  const lines = [92, 100, 86, 97, 64, 0, 100, 90, 95, 72, 0, 98, 88, 58];

  return (
    <figure className="rounded-lg border border-hairline bg-subtle p-4 sm:p-6">
      <div
        role="img"
        aria-label={`Preview of ${document.fileName}`}
        className="mx-auto flex aspect-[1/1.3] w-full max-w-md flex-col border border-hairline bg-surface px-[9%] py-[10%] shadow-sm"
      >
        <p className="text-[11px] text-ink-muted">{type}</p>
        <p className="mt-1 font-display text-base leading-snug font-semibold break-words text-ink">
          {document.fileName.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ")}
        </p>
        <div className="mt-[8%] flex flex-1 flex-col gap-[3.2%]">
          {lines.map((width, index) =>
            width === 0 ? (
              <span key={index} className="h-[1.5%]" />
            ) : (
              <span key={index} className="h-[2.2%] min-h-1 rounded-sm bg-subtle" style={{ width: `${width}%` }} />
            ),
          )}
        </div>
        {signatureLine && (
          <div className="mt-[6%] w-3/5">
            <div className="border-b border-strong pb-5" />
            <p className="mt-1 text-[11px] text-ink-muted">Signature</p>
          </div>
        )}
      </div>
      <figcaption className="mt-3 text-center text-xs text-ink-muted">
        {document.pages === 1 ? "1 page" : `Page 1 of ${document.pages}`}
      </figcaption>
    </figure>
  );
}
