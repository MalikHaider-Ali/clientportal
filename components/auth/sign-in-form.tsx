"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ErrorAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { destinationFor } from "@/lib/auth/redirects";
import { api, ApiRequestError } from "@/lib/client/api";

type Role = "client" | "admin";

export function SignInForm({ role }: { role: Role }) {
  const searchParams = useSearchParams();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    setPending(true);
    setError(null);
    setFieldErrors({});

    try {
      await api("/api/v1/auth/login", {
        method: "POST",
        json: { email: form.get("email"), password: form.get("password"), role },
      });
      // A full page load, so the signed-in page is rendered with the new session.
      window.location.assign(destinationFor(role, searchParams.get("next")));
    } catch (caught) {
      if (caught instanceof ApiRequestError) {
        setFieldErrors(caught.fields);
        // Field messages are shown next to their inputs; don't repeat them above.
        setError(Object.keys(caught.fields).length > 0 ? null : caught.message);
      } else {
        setError("Couldn't reach the server. Check your connection and try again.");
      }
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error && <ErrorAlert>{error}</ErrorAlert>}

      <TextField
        id="email"
        label="Email"
        type="email"
        autoComplete="username"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        error={fieldErrors.email?.[0]}
      />
      <TextField
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        error={fieldErrors.password?.[0]}
      />

      <Button type="submit" className="w-full" pending={pending} pendingLabel="Signing in…">
        Sign in
      </Button>
    </form>
  );
}

/** Shown while the form's search params resolve; keeps the card from jumping. */
export function SignInFormFallback() {
  return <div className="h-[212px]" aria-hidden="true" />;
}
