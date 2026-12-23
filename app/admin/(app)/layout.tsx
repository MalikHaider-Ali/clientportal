import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AccountFallback } from "@/components/app-shell";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireAdmin } from "@/lib/auth/dal";
import { LOGIN } from "@/lib/auth/redirects";

// The (app) route group holds every signed-in staff page, so /admin/login
// (outside the group) does not inherit this frame.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell
      account={
        <Suspense fallback={<AccountFallback />}>
          <AdminAccount />
        </Suspense>
      }
    >
      {children}
    </AdminShell>
  );
}

async function AdminAccount() {
  const admin = await requireAdmin();
  return (
    <>
      <p className="truncate px-3 pt-1 pb-1.5 text-sm text-ink-muted rail:sr-only">{admin.name}</p>
      <SignOutButton redirectTo={LOGIN.admin} look="sidebar" />
    </>
  );
}
