import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { NavLinks, NavLinksFallback, type NavItem } from "@/components/nav-links";
import { PreviewNotice } from "@/components/preview-notice";

type AppShellProps = {
  /** Where the brand links to: the home of the signed-in area. */
  homeHref: string;
  nav?: NavItem[];
  /** The account menu. Pass it wrapped in <Suspense>: it reads the session. */
  account: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Page frame for the client area (staff pages use components/admin/admin-shell.tsx). The header is static, so it renders
 * instantly; only the account slot waits on the session.
 */
export function AppShell({ homeHref, nav = [], account, children }: AppShellProps) {
  const links = nav.length > 0 && (
    <Suspense fallback={<NavLinksFallback items={nav} />}>
      <NavLinks items={nav} />
    </Suspense>
  );

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-10 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>
      <header className="border-b border-hairline bg-surface">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link href={homeHref} className="shrink-0 rounded-md">
            <Brand />
          </Link>
          {links && (
            <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
              {links}
            </nav>
          )}
          <div className="ml-auto flex min-h-10 items-center gap-3">{account}</div>
        </div>
        {links && (
          <nav
            aria-label="Main"
            className="flex items-center gap-1 overflow-x-auto border-t border-hairline px-3 py-2 md:hidden"
          >
            {links}
          </nav>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-20 sm:px-6 sm:pt-10">
        {children}
      </main>
      <PreviewNotice />
    </>
  );
}

/** Placeholder for the account slot while the session loads. */
export function AccountFallback() {
  return <span className="h-4 w-36 rounded bg-subtle" aria-hidden="true" />;
}
