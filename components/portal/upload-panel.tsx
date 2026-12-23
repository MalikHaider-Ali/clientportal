"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CompactSelect } from "@/components/ui/form";
import {
  AlertIcon,
  CameraIcon,
  CheckCircleIcon,
  FileIcon,
  ImageIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/ui/icons";
import { Notice } from "@/components/ui/layout";
import { CLIENT_DOC_TYPES, TAX_YEARS, UPLOAD_LIMITS, docType } from "@/lib/portal/checklists";
import { formatBytes, plural } from "@/lib/portal/format";
import { suggestDocType, suggestTaxYear } from "@/lib/portal/suggest-year";

/** A file waiting in the upload list. Serialisable, so the page can pass in samples. */
export type QueuedFile = {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  /** Empty until the client (or the file-name guess) picks one. */
  docType: string;
  year: number;
  /** Where the pre-selected tax year came from, if it was guessed. */
  yearSource: "file name" | "file date" | null;
  state: "ready" | "uploading" | "done" | "refused";
  progress: number;
  /** Why a file was refused before upload. */
  problem?: string;
};

const ACCEPTED = UPLOAD_LIMITS.accept.split(",");

function toQueued(file: File, index: number): QueuedFile {
  const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
  const suggestion = suggestTaxYear(file.name, file.lastModified);
  const base: QueuedFile = {
    id: `${file.name}-${file.size}-${file.lastModified}-${index}`,
    name: file.name,
    size: file.size,
    mimeType: file.type,
    docType: suggestDocType(file.name) ?? "",
    year: suggestion?.year ?? TAX_YEARS[1],
    yearSource: suggestion?.source ?? null,
    state: "ready",
    progress: 0,
  };

  if (!ACCEPTED.includes(extension)) {
    return { ...base, state: "refused", problem: `${extension.slice(1).toUpperCase() || "This kind of"} files can't be uploaded. Use PDF, JPG, PNG or HEIC.` };
  }
  if (file.size > UPLOAD_LIMITS.maxBytes) {
    return { ...base, state: "refused", problem: `This file is ${formatBytes(file.size)}. The limit is 25 MB.` };
  }
  return base;
}

export function UploadPanel({ initialQueue = [] }: { initialQueue?: QueuedFile[] }) {
  const [queue, setQueue] = useState<QueuedFile[]>(initialQueue);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showMissing, setShowMissing] = useState(false);
  const [finished, setFinished] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const ready = queue.filter((item) => item.state === "ready");
  const untyped = ready.filter((item) => item.docType === "");

  function add(files: FileList | null) {
    if (!files?.length) return;
    setFinished(null);
    setQueue((current) => [...current, ...Array.from(files, (file, index) => toQueued(file, current.length + index))]);
  }

  function update(id: string, change: Partial<QueuedFile>) {
    setQueue((current) => current.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    add(event.dataTransfer.files);
  }

  async function upload() {
    if (untyped.length > 0) {
      setShowMissing(true);
      return;
    }
    setShowMissing(false);
    setUploading(true);

    // UI pass: progress is simulated and no bytes leave the browser. Phase (d)
    // posts each file to /api/v1/documents, which checks type and size again,
    // runs the malware-scan hook, then stores the file in Google Drive.
    const batch = ready;
    for (const item of batch) {
      for (let progress = 10; progress <= 100; progress += 15) {
        await new Promise((resolve) => setTimeout(resolve, 90));
        if (!alive.current) return;
        update(item.id, { state: "uploading", progress: Math.min(progress, 100) });
      }
      update(item.id, { state: "done", progress: 100 });
    }

    const folders = [
      ...new Set(
        batch.map((item) =>
          docType(item.docType).filedBy === "year" ? String(item.year) : (docType(item.docType).category ?? ""),
        ),
      ),
    ];
    setUploading(false);
    setFinished(`${plural(batch.length, "file")} uploaded and filed under ${listOf(folders)}.`);
  }

  return (
    <Card>
      <div className="p-4 sm:p-5">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={
            "flex flex-col items-center rounded-md border border-dashed px-4 py-8 text-center transition-colors " +
            (dragging ? "border-accent bg-accent-soft" : "border-strong bg-hover")
          }
        >
          <span className="grid size-10 place-items-center rounded-full bg-subtle text-ink-muted">
            <UploadIcon width={20} height={20} />
          </span>
          <p className="mt-3 text-sm font-medium text-ink">
            <span className="max-md:hidden">Drag files here, or choose them from your computer</span>
            <span className="md:hidden">Add files, or photograph a paper document</span>
          </p>
          <p className="mt-1 text-xs text-ink-muted">{UPLOAD_LIMITS.description}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button variant="secondary" onClick={() => fileInput.current?.click()}>
              Choose files
            </Button>
            {/* Phones and tablets: opens the rear camera to photograph a paper document. */}
            <span className="hidden max-md:inline-flex pointer-coarse:inline-flex">
              <Button variant="secondary" onClick={() => cameraInput.current?.click()}>
                <CameraIcon />
                Take a photo
              </Button>
            </span>
          </div>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept={UPLOAD_LIMITS.accept}
            className="sr-only"
            tabIndex={-1}
            aria-label="Choose files to upload"
            onChange={(event) => {
              add(event.target.files);
              event.target.value = "";
            }}
          />
          <input
            ref={cameraInput}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            tabIndex={-1}
            aria-label="Take a photo of a document"
            onChange={(event) => {
              add(event.target.files);
              event.target.value = "";
            }}
          />
        </div>
      </div>

      {queue.length > 0 && (
        <>
          <ul className="divide-y divide-hairline border-t border-hairline">
            {queue.map((item) => (
              <QueueRow
                key={item.id}
                item={item}
                locked={uploading}
                flagMissing={showMissing}
                onChange={(change) => update(item.id, change)}
                onRemove={() => setQueue((current) => current.filter((other) => other.id !== item.id))}
              />
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-4 py-3.5 sm:px-5">
            <p className="text-xs text-ink-muted">
              Files are checked for viruses, then saved to your private folder. Only you and your adviser can see them.
            </p>
            {ready.length > 0 && (
              <Button className="ml-auto" onClick={upload} pending={uploading} pendingLabel="Uploading…">
                Upload {plural(ready.length, "file")}
              </Button>
            )}
          </div>
        </>
      )}

      {(finished || (showMissing && untyped.length > 0)) && (
        <div className="border-t border-hairline p-4 sm:p-5">
          {finished ? (
            <Notice tone="success" title="Upload complete">
              {finished}
            </Notice>
          ) : (
            <Notice tone="pending" title="Choose a document type">
              {plural(untyped.length, "file")} {untyped.length === 1 ? "needs" : "need"} a type before uploading,
              so we know where to file {untyped.length === 1 ? "it" : "them"}.
            </Notice>
          )}
        </div>
      )}
    </Card>
  );
}

function listOf(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function QueueRow({
  item,
  locked,
  flagMissing,
  onChange,
  onRemove,
}: {
  item: QueuedFile;
  locked: boolean;
  flagMissing: boolean;
  onChange: (change: Partial<QueuedFile>) => void;
  onRemove: () => void;
}) {
  const Glyph = item.mimeType.startsWith("image/") ? ImageIcon : FileIcon;
  const type = item.docType ? docType(item.docType) : null;
  const byYear = type?.filedBy === "year";
  const missing = flagMissing && item.state === "ready" && item.docType === "";

  return (
    <li className="px-4 py-3.5 sm:px-5">
      <div className="flex items-start gap-3">
        <span
          className={
            "mt-0.5 grid size-8 shrink-0 place-items-center rounded-md border " +
            (item.state === "refused"
              ? "border-rejected-border bg-rejected-bg text-rejected"
              : "border-hairline bg-hover text-ink-muted")
          }
        >
          {item.state === "refused" ? <AlertIcon /> : <Glyph />}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{item.name}</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                <span className="font-mono-tabular">{formatBytes(item.size)}</span>
                {item.state === "done" && type && (
                  <> · Filed under {byYear ? item.year : type.category}</>
                )}
              </p>
            </div>
            {item.state === "done" ? (
              <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-approved">
                <CheckCircleIcon />
                Uploaded
              </span>
            ) : (
              <button
                type="button"
                onClick={onRemove}
                disabled={locked}
                aria-label={`Remove ${item.name}`}
                className="-mt-1 -mr-1.5 grid size-8 shrink-0 place-items-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink disabled:opacity-50"
              >
                <TrashIcon />
              </button>
            )}
          </div>

          {item.state === "refused" && <p className="mt-1.5 text-sm text-rejected">{item.problem}</p>}

          {item.state === "uploading" && (
            <div
              role="progressbar"
              aria-label={`Uploading ${item.name}`}
              aria-valuenow={item.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-subtle"
            >
              <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${item.progress}%` }} />
            </div>
          )}

          {item.state === "ready" && (
            <div className="mt-2.5 grid gap-2 sm:grid-cols-[minmax(0,1fr)_7.5rem]">
              <CompactSelect
                label={`Document type for ${item.name}`}
                value={item.docType}
                disabled={locked}
                onChange={(event) => onChange({ docType: event.target.value })}
                className={missing ? "border-rejected!" : ""}
              >
                <option value="">Choose a document type…</option>
                {CLIENT_DOC_TYPES.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </CompactSelect>
              {byYear ? (
                <CompactSelect
                  label={`Tax year for ${item.name}`}
                  value={item.year}
                  disabled={locked}
                  onChange={(event) => onChange({ year: Number(event.target.value), yearSource: null })}
                  className="font-mono-tabular"
                >
                  {TAX_YEARS.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </CompactSelect>
              ) : (
                type && (
                  <p className="flex h-9 items-center text-xs text-ink-muted">Goes in “{type.category}”</p>
                )
              )}
            </div>
          )}

          {item.state === "ready" && byYear && item.yearSource && (
            <p className="mt-1.5 text-xs text-ink-muted">
              Tax year {item.year} suggested from the {item.yearSource}. Change it if that&apos;s wrong.
            </p>
          )}
        </div>
      </div>
    </li>
  );
}
