"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = {
  href: string;
  label: string;
  /** Match this path only, not the pages beneath it (for a section's home). */
  exact?: boolean;
};

/** Section links for the page frame. The current section is marked with the accent. */
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <>
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={
              "rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors " +
              (active
                ? "bg-accent-soft text-accent"
                : "text-ink-secondary hover:bg-subtle hover:text-ink")
            }
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

/** Rendered while the pathname is unknown (prerendering a dynamic route): links, none marked. */
export function NavLinksFallback({ items }: { items: NavItem[] }) {
  return (
    <>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap text-ink-secondary"
        >
          {item.label}
        </Link>
      ))}
    </>
  );
}
