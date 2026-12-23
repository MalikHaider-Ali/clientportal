import { Brand } from "@/components/brand";
import { Card } from "@/components/ui/card";
import { LockIcon } from "@/components/ui/icons";

type AuthCardProps = {
  title: string;
  description: string;
  /** Small label beside the brand, e.g. "Staff". */
  suffix?: string;
  children: React.ReactNode;
  /** Links shown under the card. */
  footer?: React.ReactNode;
};

/** Centered single-column layout for sign-in and onboarding pages. */
export function AuthCard({ title, description, suffix, children, footer }: AuthCardProps) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Brand suffix={suffix} />
        </div>

        <Card className="p-6 sm:p-7">
          <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
          <p className="mt-1.5 mb-6 text-sm text-ink-muted">{description}</p>
          {children}
        </Card>

        {footer && <div className="mt-5 text-center text-sm text-ink-muted">{footer}</div>}

        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-ink-muted">
          <LockIcon width={13} height={13} />
          We will never ask for your password by email or phone.
        </p>
      </div>
    </main>
  );
}
