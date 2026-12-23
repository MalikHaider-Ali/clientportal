import { Suspense } from "react";
import { AccountFallback, AppShell } from "@/components/app-shell";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireClient } from "@/lib/auth/dal";
import { HOME, LOGIN } from "@/lib/auth/redirects";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      homeHref={HOME.client}
      nav={[
        { href: "/portal", label: "Home", exact: true },
        { href: "/portal/intake", label: "Your information" },
        { href: "/portal/documents", label: "Documents" },
      ]}
      account={
        <Suspense fallback={<AccountFallback />}>
          <ClientAccount />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}

async function ClientAccount() {
  const client = await requireClient();
  return (
    <>
      <span className="hidden text-sm text-ink-secondary sm:inline">{client.name}</span>
      <SignOutButton redirectTo={LOGIN.client} />
    </>
  );
}
