"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CheckIcon, CircleIcon, EyeIcon, EyeOffIcon } from "@/components/ui/icons";
import { TextField } from "@/components/ui/text-field";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/password-policy";
import { stubRequest } from "@/lib/client/stub";
import { accountSetupSchema, fieldErrors } from "@/lib/validation/portal";

/** First visit: the invited person chooses a name and password for their account. */
export function SetupForm({ email }: { email: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const longEnough = password.length >= PASSWORD_MIN_LENGTH;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = accountSetupSchema.safeParse({ name, password, confirmPassword });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setPending(true);
    await stubRequest(); // UI pass: becomes POST /api/v1/onboarding/accept in phase (b).
    router.push("/portal/intake");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <TextField
        id="email"
        label="Email"
        type="email"
        value={email}
        readOnly
        disabled
        hint="You'll sign in with this address."
      />

      <TextField
        id="name"
        label="Full name"
        autoComplete="name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={errors.name}
      />

      <div>
        <div className="relative">
          <TextField
            id="password"
            label="Choose a password"
            type={visible ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
            className="[&_input]:pr-11"
          />
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? "Hide passwords" : "Show passwords"}
            aria-pressed={visible}
            className="absolute top-[30px] right-1 grid size-8 place-items-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
        {!errors.password && (
          <p className={`mt-1.5 flex items-center gap-1.5 text-sm ${longEnough ? "text-approved" : "text-ink-muted"}`}>
            {longEnough ? <CheckIcon width={14} height={14} /> : <CircleIcon width={14} height={14} />}
            At least {PASSWORD_MIN_LENGTH} characters
          </p>
        )}
      </div>

      <TextField
        id="confirmPassword"
        label="Type it again"
        type={visible ? "text" : "password"}
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        error={errors.confirmPassword}
      />

      <Button type="submit" className="w-full" pending={pending} pendingLabel="Creating your account…">
        Create account
      </Button>
    </form>
  );
}
