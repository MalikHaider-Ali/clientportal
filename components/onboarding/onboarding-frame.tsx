import { Brand } from "@/components/brand";
import { PreviewNotice } from "@/components/preview-notice";
import { Card } from "@/components/ui/card";
import { LockIcon } from "@/components/ui/icons";
import type { Step } from "@/components/ui/steps";

/** The three things a new client does, in order. Shared by every onboarding screen. */
export function onboardingSteps(current: 0 | 1 | 2 | 3): Step[] {
  return ["Create your account", "Tell us what you need", "Upload your documents"].map((label, index) => ({
    label,
    state: index < current ? "done" : index === current ? "current" : "todo",
  }));
}

/** Centered single column for the public onboarding pages (no session yet). */
export function OnboardingFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center px-4 pt-10 pb-24 sm:pt-16">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Brand />
        </div>
        <Card className="p-6 sm:p-8">{children}</Card>
        <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
          <LockIcon width={13} height={13} className="shrink-0" />
          We will never ask for your password by email or phone.
        </p>
      </div>
      <PreviewNotice />
    </main>
  );
}
