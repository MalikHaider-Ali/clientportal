import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OnboardingFrame, onboardingSteps } from "@/components/onboarding/onboarding-frame";
import { buttonClass } from "@/components/ui/button";
import { ArrowRightIcon, ClockIcon, XCircleIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/layout";
import { StepList } from "@/components/ui/steps";
import { LOGIN } from "@/lib/auth/redirects";
import { PRACTICE_NAME } from "@/lib/config";
import { getMockInvite } from "@/lib/mock/data";
import { formatDate } from "@/lib/portal/format";

export const metadata: Metadata = { title: "Your invitation" };

type Props = PageProps<"/onboard/[token]">;

export default function OnboardingLandingPage({ params }: Props) {
  return (
    <OnboardingFrame>
      <Suspense fallback={<LandingSkeleton />}>
        <Landing params={params} />
      </Suspense>
    </OnboardingFrame>
  );
}

async function Landing({ params }: Pick<Props, "params">) {
  const { token } = await params;

  // UI pass: sample links (/onboard/demo, /expired, /used). Phase (b) verifies
  // the signed token, checks it is unused and unexpired, and rate-limits lookups.
  const invite = getMockInvite(token);

  if (invite.state === "valid") {
    return (
      <>
        <h1 className="text-xl font-semibold tracking-tight text-ink">Set up your secure account</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          {PRACTICE_NAME} has invited <span className="font-medium break-all text-ink">{invite.email}</span> to
          share documents and approve paperwork here, instead of by email.
        </p>

        <div className="mt-6 rounded-md border border-hairline bg-hover px-4 py-4">
          <p className="mb-3 text-sm font-medium text-ink">It takes about ten minutes</p>
          <StepList
            steps={onboardingSteps(0).map((step, index) => ({
              ...step,
              detail: [
                "Choose a password so only you can sign in.",
                "A short form about the help you're after.",
                "Send what we need. You can come back and add more later.",
              ][index],
            }))}
          />
        </div>

        <Link href={`/onboard/${token}/setup`} className={buttonClass("primary", "mt-6 w-full")}>
          Get started
          <ArrowRightIcon />
        </Link>

        <p className="mt-4 flex items-start justify-center gap-1.5 text-center text-xs text-ink-muted">
          <ClockIcon width={13} height={13} className="mt-px shrink-0" />
          This link works once and expires on {formatDate(invite.expiresAt)}.
        </p>
      </>
    );
  }

  if (invite.state === "used") {
    return (
      <Problem
        tone="pending"
        title="This link has already been used"
        action={
          <Link href={LOGIN.client} className={buttonClass("primary", "w-full")}>
            Sign in
          </Link>
        }
      >
        An account for <span className="font-medium break-all text-ink">{invite.email}</span> already exists.
        Sign in with the password you chose. If that wasn&apos;t you, contact {PRACTICE_NAME} straight away.
      </Problem>
    );
  }

  if (invite.state === "expired") {
    return (
      <Problem tone="rejected" title="This link has expired">
        The invitation for <span className="font-medium break-all text-ink">{invite.email}</span> ran out on{" "}
        {formatDate(invite.expiredAt)}. Links last 7 days. Ask {PRACTICE_NAME} to send a new one; it only
        takes them a moment.
      </Problem>
    );
  }

  return (
    <Problem tone="rejected" title="This link isn't valid">
      Check that you opened the whole link from your invitation email. If it still doesn&apos;t work, ask{" "}
      {PRACTICE_NAME} to send a new one.
    </Problem>
  );
}

function Problem({
  tone,
  title,
  children,
  action,
}: {
  tone: "pending" | "rejected";
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const Icon = tone === "pending" ? ClockIcon : XCircleIcon;
  return (
    <div className="text-center">
      <div
        className={
          "mx-auto mb-4 grid size-11 place-items-center rounded-full border " +
          (tone === "pending"
            ? "border-pending-border bg-pending-bg text-pending"
            : "border-rejected-border bg-rejected-bg text-rejected")
        }
      >
        <Icon width={20} height={20} />
      </div>
      <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
      <p className="mt-2 text-sm text-ink-secondary">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

function LandingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Checking your invitation" className="space-y-3">
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="mt-6 h-36 w-full" />
      <Skeleton className="mt-6 h-10 w-full" />
    </div>
  );
}
