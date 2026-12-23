"use client";

import { useRef, useState, type FormEvent } from "react";
import { InviteDialog } from "@/components/admin/invite-dialog";
import { Button, type ButtonVariant } from "@/components/ui/button";
import { Checkbox, SelectField } from "@/components/ui/form";
import { FileIcon, MailIcon, UploadIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/layout";
import { Modal } from "@/components/ui/modal";
import { stubRequest } from "@/lib/client/stub";
import { DOC_TYPES, TAX_YEARS, UPLOAD_LIMITS, docType } from "@/lib/portal/checklists";
import { formatBytes } from "@/lib/portal/format";
import { suggestTaxYear } from "@/lib/portal/suggest-year";

/** "Upload document" on a client's page: staff add a file to the client's folder. */
export function StaffUploadButton({ clientName }: { clientName: string }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState("draft_return");
  const [year, setYear] = useState(String(TAX_YEARS[1]));
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<{ sent: boolean } | null>(null);
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);

  const filedByYear = docType(type).filedBy === "year";

  function close() {
    setOpen(false);
    setFile(null);
    setDone(null);
    setError(undefined);
  }

  function choose(chosen: File | undefined) {
    if (!chosen) return;
    if (chosen.size > UPLOAD_LIMITS.maxBytes) {
      setError(`That file is ${formatBytes(chosen.size)}. The limit is 25 MB.`);
      return;
    }
    setError(undefined);
    setFile(chosen);
    const suggestion = suggestTaxYear(chosen.name, chosen.lastModified);
    if (suggestion) setYear(String(suggestion.year));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Choose a file to upload.");
      return;
    }
    const form = new FormData(event.currentTarget);
    setPending(true);
    await stubRequest(900); // UI pass: becomes POST /api/v1/clients/:id/documents in phase (d).
    setPending(false);
    setDone({ sent: form.get("sendAfterUpload") === "on" });
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <UploadIcon />
        Upload document
      </Button>

      <Modal
        open={open}
        onClose={close}
        title="Upload a document"
        description={`Saved to ${clientName}'s folder in Google Drive.`}
      >
        {done ? (
          <div className="space-y-5">
            <Notice tone="success" title="Uploaded">
              <span className="break-all">{file?.name}</span> was filed under{" "}
              {filedByYear ? year : docType(type).category}.
              {done.sent && ` ${clientName} has been asked to approve it.`}
            </Notice>
            <div className="flex justify-end">
              <Button onClick={close}>Done</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <input
                ref={input}
                type="file"
                accept={UPLOAD_LIMITS.accept}
                className="sr-only"
                aria-label="Choose a file"
                onChange={(event) => choose(event.target.files?.[0])}
              />
              {file ? (
                <div className="flex items-center gap-3 rounded-md border border-hairline bg-hover px-3.5 py-2.5">
                  <FileIcon className="shrink-0 text-ink-muted" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{file.name}</p>
                    <p className="text-xs text-ink-muted">{formatBytes(file.size)}</p>
                  </div>
                  <Button variant="quiet" size="sm" onClick={() => input.current?.click()}>
                    Change
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => input.current?.click()}
                  className="flex w-full flex-col items-center rounded-md border border-dashed border-strong bg-hover px-4 py-6 text-center hover:border-accent hover:bg-accent-soft"
                >
                  <UploadIcon width={20} height={20} className="text-ink-muted" />
                  <span className="mt-2 text-sm font-medium text-accent">Choose a file</span>
                  <span className="mt-0.5 text-xs text-ink-muted">{UPLOAD_LIMITS.description}</span>
                </button>
              )}
              {error && (
                <p role="alert" className="mt-1.5 text-sm text-rejected">
                  {error}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <SelectField id="staff-doc-type" label="Document type" value={type} onChange={(event) => setType(event.target.value)}>
                {DOC_TYPES.filter((option) => option.key !== "signed_copy").map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </SelectField>
              {filedByYear ? (
                <SelectField id="staff-doc-year" label="Tax year" value={year} onChange={(event) => setYear(event.target.value)}>
                  {TAX_YEARS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </SelectField>
              ) : (
                <div>
                  <p className="text-sm font-medium text-ink">Folder</p>
                  <p className="mt-1.5 flex h-10 items-center text-sm text-ink-secondary">{docType(type).category}</p>
                </div>
              )}
            </div>

            <Checkbox id="sendAfterUpload" defaultChecked>
              Go on to send it for approval
            </Checkbox>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" pending={pending} pendingLabel="Uploading…">
                Upload
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}

/** "Resend / Reissue invitation" on a client's page, for people who haven't set up an account. */
export function ReinviteButton({
  email,
  label,
  variant = "secondary",
}: {
  email: string;
  label: string;
  variant?: ButtonVariant;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <MailIcon />
        {label}
      </Button>
      <InviteDialog open={open} onClose={() => setOpen(false)} initialEmail={email} />
    </>
  );
}
