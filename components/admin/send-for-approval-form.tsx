"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, TextareaField } from "@/components/ui/form";
import { MailIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/layout";
import { stubRequest } from "@/lib/client/stub";

type SendForApprovalFormProps = {
  clientName: string;
  clientEmail: string;
  /** Pre-ticks "requires signature" for documents that normally need one. */
  defaultRequiresSignature: boolean;
};

export function SendForApprovalForm({
  clientName,
  clientEmail,
  defaultRequiresSignature,
}: SendForApprovalFormProps) {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState<{ signature: boolean } | null>(null);
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    await stubRequest(); // UI pass: becomes POST /api/v1/approvals in phase (e).
    setPending(false);
    setSent({ signature: form.get("requiresSignature") === "on" });
  }

  if (sent) {
    return (
      <Notice tone="success" title={`Sent to ${clientName}`}>
        They&apos;ve been emailed a link to review{sent.signature ? " and sign" : ""} this document.
        You&apos;ll be notified when they respond.
      </Notice>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="rounded-md border border-hairline bg-hover px-3.5 py-2.5 text-sm">
        <p className="text-ink-muted">To</p>
        <p className="mt-0.5 font-medium text-ink">{clientName}</p>
        <p className="break-all text-ink-secondary">{clientEmail}</p>
      </div>

      <Checkbox id="requiresSignature" defaultChecked={defaultRequiresSignature}>
        <span className="font-medium text-ink">Requires a signature</span>
        <span className="mt-0.5 block text-ink-muted">
          The client signs on screen. A signed PDF is saved next to this document.
        </span>
      </Checkbox>

      <TextareaField
        id="message"
        label="Message to the client"
        optional
        hint="Shown above the document. Say what to check and why it matters."
        rows={4}
        maxLength={1000}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
      />

      <Button type="submit" className="w-full" pending={pending} pendingLabel="Sending…">
        <MailIcon />
        Send for approval
      </Button>
    </form>
  );
}
