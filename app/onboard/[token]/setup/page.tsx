import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OnboardingFrame, onboardingSteps } from "@/components/onboarding/onboarding-frame";
import { SetupForm } from "@/components/onboarding/setup-form";
import { Skeleton } from "@/components/ui/layout";
import { StepBar } from "@/components/ui/steps";
import { getMockInvite } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Create your account" };

type Props = PageProps<"/onboard/[token]/setup">;

export default function OnboardingSetupPage({ params }: Props) {
  return (
    <OnboardingFrame>
      <div className="mb-6">
        <StepBar steps={onboardingSteps(0)} compact />
      </div>
      <h1 className="text-xl font-semibold tracking-tight text-ink">Create your account</h1>
      <p className="mt-1.5 mb-6 text-sm text-ink-muted">
        Choose a password. You&apos;ll use it with your email address each time you sign in.
      </p>
      <Suspense fallback={<SetupSkeleton />}>
        <Setup params={params} />
      </Suspense>
    </OnboardingFrame>
  );
}

async function Setup({ params }: Pick<Props, "params">) {
  const { token } = await params;

  // UI pass: sample links. Anything but a valid link goes back to the landing
  // page, which explains what's wrong.
  const invite = getMockInvite(token);
  if (invite.state !== "valid") redirect(`/onboard/${token}`);

  return <SetupForm email={invite.email} />;
}

function SetupSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-5">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
      <Skeleton className="h-10 w-full" />
    </div>
  );
}
