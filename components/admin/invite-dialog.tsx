"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { MailIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/layout";
import { Modal } from "@/components/ui/modal";
import { TextField } from "@/components/ui/text-field";
import { stubRequest } from "@/lib/client/stub";
import { fieldErrors, inviteSchema } from "@/lib/validation/portal";

type InviteDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Pre-fills the address when reissuing an expired invitation. */
  initialEmail?: string;
};

/** The "Invite client" form: one email address, nothing else. */
export function InviteDialog({ open, onClose, initialEmail = "" }: InviteDialogProps) {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  function close() {
    onClose();
    setSentTo(null);
    setError(undefined);
    if (!initialEmail) setEmail("");
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = inviteSchema.safeParse({ email });
    if (!parsed.success) {
      setError(fieldErrors(parsed.error).email);
      return;
    }

    setError(undefined);
    setPending(true);
    await stubRequest(); // UI pass: becomes POST /api/v1/invites in phase (b).
    setPending(false);
    setSentTo(parsed.data.email);
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={initialEmail ? "Reissue invitation" : "Invite a client"}
      description={
        initialEmail
          ? "The old link stops working and a new one is emailed."
          : "They'll get an email with a secure link to set up their account."
      }
    >
      {sentTo ? (
        <div className="space-y-5">
          <Notice tone="success" title="Invitation sent">
            <span className="break-all">{sentTo}</span> will receive a link that works once and expires in 7 days.
          </Notice>
          <div className="flex justify-end gap-2">
            {!initialEmail && (
              <Button
                variant="secondary"
                onClick={() => {
                  setSentTo(null);
                  setEmail("");
                }}
              >
                Invite another
              </Button>
            )}
            <Button onClick={close}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-5">
          <TextField
            id="invite-email"
            name="email"
            label="Client's email address"
            type="email"
            inputMode="email"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="name@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={error}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" pending={pending} pendingLabel="Sending…">
              <MailIcon />
              Send invitation
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
