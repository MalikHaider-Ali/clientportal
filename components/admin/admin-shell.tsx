"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useSyncExternalStore } from "react";
import { Brand } from "@/components/brand";
import { PreviewNotice } from "@/components/preview-notice";
import {
  BriefcaseIcon,
  GridIcon,
  MenuIcon,
  SidebarIcon,
  UsersIcon,
  XIcon,
} from "@/components/ui/icons";

const NAV = [
  { href: "/admin", label: "Dashboard", Icon: GridIcon, exact: true },
  { href: "/admin/clients", label: "Clients", Icon: UsersIcon, exact: false },
  { href: "/admin/staff", label: "Staff", Icon: BriefcaseIcon, exact: false },
];

// ───────────── Collapsed state, remembered in localStorage ─────────────

const STORAGE_KEY = "cp_admin_sidebar";
const CHANGED = "cp-admin-sidebar";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "collapsed";
  } catch {
    return false; // Storage is blocked: the sidebar stays open.
  }
}

function writeCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, collapsed ? "collapsed" : "open");
  } catch {}
  window.dispatchEvent(new Event(CHANGED));
}

/** Applies the saved state while the HTML is parsed, so a collapsed sidebar never flashes open. */
const APPLY_BEFORE_PAINT = `try{if(localStorage.getItem("${STORAGE_KEY}")==="collapsed")document.currentScript.parentElement.dataset.sidebar="collapsed"}catch(e){}`;

/** Frame for signed-in staff pages: a docked sidebar on wide screens, a drawer on small ones. */
export function AdminShell({
  account,
  children,
}: {
  /** Name and sign-out. Pass it wrapped in <Suspense>: it reads the session. */
  account: React.ReactNode;
  children: React.ReactNode;
}) {
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const drawer = useRef<HTMLDialogElement>(null);

  // A drawer left open while the window is widened would keep the page inert.
  useEffect(() => {
    const wide = window.matchMedia("(width >= 64rem)");
    const close = () => drawer.current?.close();
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  return (
    <div
      data-sidebar={collapsed ? "collapsed" : "open"}
      suppressHydrationWarning
      className="flex flex-1 flex-col lg:flex-row"
    >
      <script
        // Runs from the server's HTML only; React would warn about a live script in the browser.
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: APPLY_BEFORE_PAINT }}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-30 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>

      <header className="flex h-14 items-center gap-2 border-b border-hairline bg-surface px-3 lg:hidden">
        <button
          type="button"
          onClick={() => drawer.current?.showModal()}
          aria-label="Open menu"
          aria-haspopup="dialog"
          className="grid size-10 place-items-center rounded-md text-ink-secondary hover:bg-subtle"
        >
          <MenuIcon width={20} height={20} />
        </button>
        <Link href="/admin" className="rounded-md">
          <Brand suffix="Staff" />
        </Link>
      </header>

      <dialog
        ref={drawer}
        aria-label="Menu"
        onClick={(event) => {
          // The backdrop is the dialog element itself; links close it as they navigate.
          const target = event.target as HTMLElement;
          if (target === drawer.current || target.closest("a")) drawer.current?.close();
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-hairline bg-surface p-0 text-ink shadow-xl backdrop:bg-ink/40 lg:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-hairline pr-2 pl-4">
            <Brand suffix="Staff" />
            <button
              type="button"
              onClick={() => drawer.current?.close()}
              aria-label="Close menu"
              className="grid size-10 place-items-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
            >
              <XIcon />
            </button>
          </div>
          <SidebarBody collapsed={false} account={account} />
        </div>
      </dialog>

      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-hairline bg-surface transition-[width] duration-200 lg:flex rail:w-16">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-hairline pr-2 pl-4 rail:justify-center rail:px-0">
          <Link href="/admin" className="min-w-0 truncate rounded-md rail:hidden">
            <Brand suffix="Staff" />
          </Link>
          <button
            type="button"
            onClick={() => writeCollapsed(!collapsed)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="grid size-9 shrink-0 place-items-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
          >
            <SidebarIcon width={18} height={18} />
          </button>
        </div>
        <SidebarBody collapsed={collapsed} account={account} />
      </aside>

      {/* A size container: page layouts respond to the room the sidebar leaves, not the window. */}
      <main id="main" className="@container min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-20 sm:px-6 sm:pt-10">{children}</div>
      </main>
      <PreviewNotice />
    </div>
  );
}

function SidebarBody({ collapsed, account }: { collapsed: boolean; account: React.ReactNode }) {
  return (
    <>
      <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto p-3">
        <Suspense fallback={<NavList pathname={null} collapsed={collapsed} />}>
          <CurrentNavList collapsed={collapsed} />
        </Suspense>
      </nav>
      <div className="shrink-0 border-t border-hairline p-3">{account}</div>
    </>
  );
}

function CurrentNavList({ collapsed }: { collapsed: boolean }) {
  return <NavList pathname={usePathname()} collapsed={collapsed} />;
}

function NavList({ pathname, collapsed }: { pathname: string | null; collapsed: boolean }) {
  return NAV.map(({ href, label, Icon, exact }) => {
    const active = pathname === href || (!exact && pathname?.startsWith(`${href}/`));
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        title={collapsed ? label : undefined}
        className={
          "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors rail:justify-center rail:px-0 " +
          (active ? "bg-accent-soft text-accent" : "text-ink-secondary hover:bg-subtle hover:text-ink")
        }
      >
        <Icon width={18} height={18} className="shrink-0" />
        <span className="rail:sr-only">{label}</span>
      </Link>
    );
  });
}
