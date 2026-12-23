"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { LogOutIcon } from "@/components/ui/icons";
import { api } from "@/lib/client/api";

type SignOutButtonProps = {
  redirectTo: string;
  /** `sidebar` matches the staff navigation and shrinks to an icon with it. */
  look?: "button" | "sidebar";
};

/** Ends the session, then loads the sign-in page fresh so no private page stays cached. */
export function SignOutButton({ redirectTo, look = "button" }: SignOutButtonProps) {
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await api("/api/v1/auth/logout", { method: "POST" });
    } finally {
      window.location.assign(redirectTo);
    }
  }

  if (look === "sidebar") {
    return (
      <button
        type="button"
        onClick={signOut}
        disabled={pending}
        title="Sign out"
        className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink disabled:opacity-60 rail:justify-center rail:px-0"
      >
        <LogOutIcon width={18} height={18} className="shrink-0" />
        <span className="rail:sr-only">{pending ? "Signing out…" : "Sign out"}</span>
      </button>
    );
  }

  return (
    <Button variant="secondary" className="h-9 px-3" onClick={signOut} pending={pending} pendingLabel="Signing out…">
      Sign out
    </Button>
  );
}
