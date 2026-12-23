"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { SignaturePad, type SignaturePadHandle } from "@/components/portal/signature-pad";
import { Button, buttonClass } from "@/components/ui/button";
import { Checkbox, TextareaField } from "@/components/ui/form";
import { LockIcon, PenIcon } from "@/components/ui/icons";
import { Notice, Section } from "@/components/ui/layout";
import { TextField } from "@/components/ui/text-field";
import { stubRequest } from "@/lib/client/stub";
import { firstName } from "@/lib/portal/format";
import type { SignatureType } from "@/lib/portal/types";
import { fieldErrors, rejectionSchema, signatureSchema } from "@/lib/validation/portal";

type ApprovalDecisionProps = {
  requiresSignature: boolean;
  /** The staff member who asked, for the confirmation messages. */
  requestedBy: string;
  /** Pre-fills the signer's name from their account. */
  defaultSignerName: string;
};

type Outcome =
  | { kind: "approved"; signature?: { type: SignatureType; name: string; image: string | null } }
  | { kind: "rejected" };

/** The client's side of an approval request: approve (signing if asked to), or reject with a reason. */
export function ApprovalDecision(props: ApprovalDecisionProps) {
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  return (
    <Section
      title={outcome ? "Your decision" : props.requiresSignature ? "Sign and approve" : "Approve this document"}
      description={
        !outcome && props.requiresSignature
          ? "Read the document first. Your signature is added to the last page."
          : undefined
      }
    >
      <Decision {...props} outcome={outcome} setOutcome={setOutcome} />
    </Section>
  );
}

function Decision({
  requiresSignature,
  requestedBy,
  defaultSignerName,
  outcome,
  setOutcome,
}: ApprovalDecisionProps & { outcome: Outcome | null; setOutcome: (outcome: Outcome) => void }) {
  const [mode, setMode] = useState<"decide" | "reject">("decide");
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [signatureType, setSignatureType] = useState<SignatureType>("drawn");
  const [signerName, setSignerName] = useState(defaultSignerName);
  const [hasInk, setHasInk] = useState(false);
  const [consent, setConsent] = useState(false);
  const [reason, setReason] = useState("");
  const pad = useRef<SignaturePadHandle>(null);

  async function approve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (requiresSignature) {
      const parsed = signatureSchema.safeParse({ signerName, consent });
      const found = parsed.success ? {} : fieldErrors(parsed.error);
      if (signatureType === "drawn" && !hasInk) {
        found.signature = "Draw your signature in the box, or switch to “Type it”.";
      }
      if (Object.keys(found).length > 0) {
        setErrors(found);
        return;
      }
    }

    setErrors({});
    setPending(true);
    // UI pass: becomes POST /api/v1/approvals/:id/approve in phases (e) and (f),
    // which records the time, client id and IP, and produces the signed PDF.
    await stubRequest(900);
    setPending(false);
    setOutcome({
      kind: "approved",
      signature: requiresSignature
        ? {
            type: signatureType,
            name: signerName.trim(),
            image: signatureType === "drawn" ? (pad.current?.toDataUrl() ?? null) : null,
          }
        : undefined,
    });
  }

  async function reject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = rejectionSchema.safeParse({ reason });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setPending(true);
    await stubRequest(); // UI pass: becomes POST /api/v1/approvals/:id/reject in phase (e).
    setPending(false);
    setOutcome({ kind: "rejected" });
  }

  if (outcome?.kind === "approved") {
    return (
      <div className="space-y-4">
        <Notice tone="success" title={outcome.signature ? "Signed and approved" : "Approved"}>
          {outcome.signature
            ? "A signed copy has been saved to your documents, under “Signed approvals”. "
            : "Your approval has been recorded. "}
          {firstName(requestedBy)} has been told.
        </Notice>
        {outcome.signature && (
          <div className="rounded-md border border-hairline bg-hover px-4 py-3">
            <p className="text-xs text-ink-muted">Your signature</p>
            {outcome.signature.image ? (
              // A data URL made in the browser a moment ago; next/image has nothing to optimise.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={outcome.signature.image} alt={`Signature of ${outcome.signature.name}`} className="mt-1 h-20 w-auto" />
            ) : (
              <p className="font-display mt-1 text-3xl text-ink italic">{outcome.signature.name}</p>
            )}
            <p className="mt-1 text-sm text-ink-secondary">{outcome.signature.name}</p>
          </div>
        )}
        <Link href="/portal" className={buttonClass("secondary", "w-full")}>
          Back to home
        </Link>
      </div>
    );
  }

  if (outcome?.kind === "rejected") {
    return (
      <div className="space-y-4">
        <Notice tone="rejected" title="You rejected this document">
          {firstName(requestedBy)} has been sent your reason and will be in touch. Nothing will be filed in the
          meantime.
        </Notice>
        <Link href="/portal" className={buttonClass("secondary", "w-full")}>
          Back to home
        </Link>
      </div>
    );
  }

  if (mode === "reject") {
    return (
      <form onSubmit={reject} noValidate className="space-y-4">
        <TextareaField
          id="reason"
          label="What needs to change?"
          hint={`${firstName(requestedBy)} will see this and send you a corrected version.`}
          rows={5}
          maxLength={1000}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          error={errors.reason}
          autoFocus
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="danger" pending={pending} pendingLabel="Sending…">
            Reject document
          </Button>
          <Button
            variant="quiet"
            disabled={pending}
            onClick={() => {
              setMode("decide");
              setErrors({});
              // The pad was unmounted while this form was showing, so it is empty again.
              setHasInk(false);
            }}
          >
            Go back
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={approve} noValidate className="space-y-5">
      {requiresSignature ? (
        <>
          <TextField
            id="signerName"
            label="Your full legal name"
            autoComplete="name"
            value={signerName}
            onChange={(event) => setSignerName(event.target.value)}
            error={errors.signerName}
          />

          <div>
            <div className="flex items-end justify-between gap-3">
              <p id="signature-label" className="text-sm font-medium text-ink">
                Your signature
              </p>
              <div role="tablist" aria-labelledby="signature-label" className="flex rounded-md border border-hairline bg-subtle p-0.5">
                {(
                  [
                    ["drawn", "Draw it"],
                    ["typed", "Type it"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={signatureType === value}
                    aria-controls="signature-panel"
                    onClick={() => {
                      setSignatureType(value);
                      setErrors((current) => {
                        const next = { ...current };
                        delete next.signature;
                        return next;
                      });
                    }}
                    className={
                      "h-7 rounded px-3 text-xs font-medium transition-colors " +
                      (signatureType === value
                        ? "bg-surface text-ink shadow-sm"
                        : "text-ink-muted hover:text-ink")
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div id="signature-panel" role="tabpanel" className="mt-2">
              {/* The pad stays mounted while "Type it" is showing, so a drawing isn't lost by switching. */}
              <div className={signatureType === "drawn" ? "" : "hidden"}>
                <SignaturePad ref={pad} onInkChange={setHasInk} invalid={Boolean(errors.signature)} />
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <p className="text-xs text-ink-muted">Use your finger, a pen or the mouse.</p>
                  <button
                    type="button"
                    onClick={() => pad.current?.clear()}
                    disabled={!hasInk}
                    className="rounded text-xs font-medium text-accent hover:text-accent-hover hover:underline disabled:text-ink-muted disabled:no-underline"
                  >
                    Clear and start again
                  </button>
                </div>
              </div>
              {signatureType === "typed" && (
                <div className="relative flex h-40 items-center overflow-hidden rounded-md border border-strong bg-surface px-6">
                  <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 bottom-9 border-b border-strong" />
                  <p
                    className={
                      "font-display w-full pb-3 text-center text-2xl leading-tight [overflow-wrap:anywhere] italic sm:text-3xl " +
                      (signerName.trim() ? "text-ink" : "text-ink-muted")
                    }
                  >
                    {signerName.trim() || "Your name"}
                  </p>
                  <p aria-hidden="true" className="pointer-events-none absolute inset-x-6 bottom-2.5 text-xs text-ink-muted">
                    Your typed name is your signature
                  </p>
                </div>
              )}
            </div>
            {errors.signature && (
              <p role="alert" className="mt-1.5 text-sm text-rejected">
                {errors.signature}
              </p>
            )}
          </div>

          <Checkbox
            id="consent"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            error={errors.consent}
          >
            I&apos;ve read this document. I agree that this is my electronic signature and that it has the same
            effect as signing on paper.
          </Checkbox>

          <Button type="submit" className="w-full" pending={pending} pendingLabel="Signing…">
            <PenIcon />
            Sign and approve
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm text-ink-secondary">
            Approving confirms you&apos;ve read this document and are happy for us to go ahead. No signature is
            needed.
          </p>
          <Button type="submit" className="w-full" pending={pending} pendingLabel="Approving…">
            Approve
          </Button>
        </>
      )}

      <div className="border-t border-hairline pt-4">
        <p className="text-sm text-ink-secondary">Something not right?</p>
        <Button variant="danger" className="mt-2 w-full" disabled={pending} onClick={() => setMode("reject")}>
          Reject and say why
        </Button>
      </div>

      <p className="flex items-start gap-1.5 text-xs text-ink-muted">
        <LockIcon width={13} height={13} className="mt-px shrink-0" />
        We record the date, time and your IP address with your decision.
      </p>
    </form>
  );
}
