"use client";

import { useState } from "react";
import { Button, type ButtonVariant } from "@/components/ui/button";
import { CheckIcon } from "@/components/ui/icons";
import { stubRequest } from "@/lib/client/stub";

/**
 * A button for an action that happens once and then confirms itself in place,
 * such as "Send reminder" → "Reminder sent".
 */
export function OneShotButton({
  children,
  pendingLabel,
  doneLabel,
  variant = "secondary",
  className,
}: {
  children: React.ReactNode;
  pendingLabel: string;
  doneLabel: string;
  variant?: ButtonVariant;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");

  if (state === "done") {
    return (
      <p role="status" className="inline-flex h-10 items-center gap-1.5 text-sm font-medium text-approved">
        <CheckIcon />
        {doneLabel}
      </p>
    );
  }

  return (
    <Button
      variant={variant}
      className={className}
      pending={state === "pending"}
      pendingLabel={pendingLabel}
      onClick={async () => {
        setState("pending");
        await stubRequest(); // UI pass: no request is made.
        setState("done");
      }}
    >
      {children}
    </Button>
  );
}
