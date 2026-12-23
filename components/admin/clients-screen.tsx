"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { InviteDialog } from "@/components/admin/invite-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChevronRightIcon, MailIcon, PlusIcon, SearchIcon, UserIcon } from "@/components/ui/icons";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { StatusBadge } from "@/components/ui/status-badge";
import { ONBOARDING_ORDER, ONBOARDING_STATUS } from "@/lib/portal/status";
import type { OnboardingStatus } from "@/lib/portal/types";

/** One line of the client list, already formatted for display by the page. */
export type ClientRow = {
  id: string;
  name: string | null;
  email: string;
  status: OnboardingStatus;
  service: string | null;
  documentCount: number;
  pendingApprovals: number;
  lastActivity: string;
};

type Filter = OnboardingStatus | "all";

export function ClientsScreen({
  rows,
  initialInviteOpen = false,
}: {
  rows: ClientRow[];
  initialInviteOpen?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [invite, setInvite] = useState<{ open: boolean; email: string }>({
    open: initialInviteOpen,
    email: "",
  });

  const counts = useMemo(() => {
    const result = new Map<OnboardingStatus, number>();
    for (const row of rows) result.set(row.status, (result.get(row.status) ?? 0) + 1);
    return result;
  }, [rows]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter(
      (row) =>
        (filter === "all" || row.status === filter) &&
        (needle === "" ||
          row.email.toLowerCase().includes(needle) ||
          (row.name ?? "").toLowerCase().includes(needle)),
    );
  }, [rows, query, filter]);

  const stats = [
    { label: "Clients with an account", value: rows.filter((row) => row.name !== null).length },
    { label: "Invitations not yet accepted", value: (counts.get("invited") ?? 0) + (counts.get("link_opened") ?? 0) },
    { label: "Approvals awaiting a client", value: rows.reduce((sum, row) => sum + row.pendingApprovals, 0) },
  ];

  const openInvite = (email = "") => setInvite({ open: true, email });

  return (
    <>
      <PageHeader
        title="Clients"
        description="Everyone you've invited, and how far each has got."
        actions={
          <Button onClick={() => openInvite()}>
            <PlusIcon />
            Invite client
          </Button>
        }
      />

      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label} className="px-5 py-4">
            <dt className="text-sm text-ink-muted">{stat.label}</dt>
            <dd className="font-mono-tabular mt-1 text-2xl font-medium text-ink">{stat.value}</dd>
          </Card>
        ))}
      </dl>

      <Card className="mt-6">
        <div className="flex flex-col gap-3 border-b border-hairline p-4 @6xl:flex-row @6xl:items-center @6xl:justify-between">
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1.5">
            <FilterChip active={filter === "all"} onClick={() => setFilter("all")} count={rows.length}>
              All
            </FilterChip>
            {ONBOARDING_ORDER.filter((status) => counts.has(status)).map((status) => (
              <FilterChip
                key={status}
                active={filter === status}
                onClick={() => setFilter(status)}
                count={counts.get(status) ?? 0}
              >
                {ONBOARDING_STATUS[status].label}
              </FilterChip>
            ))}
          </div>
          <label className="relative block @6xl:w-56 @6xl:shrink-0">
            <span className="sr-only">Search by name or email</span>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name or email"
              className="block h-9 w-full rounded-md border border-strong bg-surface pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted"
            />
          </label>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={<UserIcon width={20} height={20} />}
            title="No clients yet"
            action={
              <Button onClick={() => openInvite()}>
                <PlusIcon />
                Invite your first client
              </Button>
            }
          >
            Invite a client by email. They&apos;ll appear here as soon as the invitation goes out.
          </EmptyState>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<SearchIcon width={20} height={20} />}
            title="No clients match"
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              >
                Clear search and filter
              </Button>
            }
          >
            Try a different name, email or status.
          </EmptyState>
        ) : (
          <>
            {/* Table when the content area is wide enough, whatever the sidebar takes up; stacked cards otherwise. */}
            <table className="hidden w-full text-left text-sm @4xl:table">
              <thead>
                <tr className="border-b border-hairline text-xs text-ink-muted">
                  <th scope="col" className="px-5 py-2.5 font-medium">Client</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Service</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Documents</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Approvals</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Last activity</th>
                  <th scope="col" className="py-2.5 pr-5 pl-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {visible.map((row) => (
                  <tr key={row.id} className="hover:bg-hover">
                    <td className="max-w-64 px-5 py-3">
                      <ClientIdentity row={row} />
                    </td>
                    <td className="px-3 py-3 text-ink-secondary">{row.service ?? <Dash />}</td>
                    <td className="px-3 py-3">
                      <StatusBadge tone={ONBOARDING_STATUS[row.status].tone}>
                        {ONBOARDING_STATUS[row.status].label}
                      </StatusBadge>
                    </td>
                    <td className="font-mono-tabular px-3 py-3 text-right text-ink-secondary">
                      {row.documentCount || <Dash />}
                    </td>
                    <td className="px-3 py-3">
                      {row.pendingApprovals > 0 ? (
                        <StatusBadge tone="pending">{row.pendingApprovals} pending</StatusBadge>
                      ) : (
                        <Dash />
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-ink-secondary">{row.lastActivity}</td>
                    <td className="py-3 pr-5 pl-3 text-right">
                      <RowAction row={row} onReissue={openInvite} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="divide-y divide-hairline @4xl:hidden">
              {visible.map((row) => (
                <li key={row.id} className="space-y-2.5 px-4 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <ClientIdentity row={row} />
                    </div>
                    <StatusBadge tone={ONBOARDING_STATUS[row.status].tone}>
                      {ONBOARDING_STATUS[row.status].label}
                    </StatusBadge>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                    <span>
                      {[row.service, row.documentCount ? `${row.documentCount} documents` : null, row.lastActivity]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {row.pendingApprovals > 0 && (
                      <StatusBadge tone="pending">{row.pendingApprovals} pending</StatusBadge>
                    )}
                  </div>
                  {row.status === "expired" && <RowAction row={row} onReissue={openInvite} />}
                </li>
              ))}
            </ul>

            <p className="border-t border-hairline px-5 py-3 text-xs text-ink-muted">
              Showing {visible.length} of {rows.length}
            </p>
          </>
        )}
      </Card>

      <InviteDialog
        // Remount per address so a reissue never shows the previous dialog's state.
        key={invite.email}
        open={invite.open}
        initialEmail={invite.email}
        onClose={() => setInvite((current) => ({ ...current, open: false }))}
      />
    </>
  );
}

function ClientIdentity({ row }: { row: ClientRow }) {
  return (
    <Link href={`/admin/clients/${row.id}`} className="group block min-w-0 rounded">
      <span className="block truncate font-medium text-ink group-hover:text-accent group-hover:underline">
        {row.name ?? row.email}
      </span>
      <span className="block truncate text-xs text-ink-muted">
        {row.name ? row.email : "No account yet"}
      </span>
    </Link>
  );
}

function RowAction({ row, onReissue }: { row: ClientRow; onReissue: (email: string) => void }) {
  if (row.status === "expired") {
    return (
      <Button variant="secondary" size="sm" onClick={() => onReissue(row.email)}>
        <MailIcon width={14} height={14} />
        Reissue invite
      </Button>
    );
  }
  return (
    <Link
      href={`/admin/clients/${row.id}`}
      aria-label={`Open ${row.name ?? row.email}`}
      className="inline-grid size-8 place-items-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
    >
      <ChevronRightIcon />
    </Link>
  );
}

function FilterChip({
  active,
  onClick,
  count,
  children,
}: {
  active: boolean;
  onClick: () => void;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors " +
        (active
          ? "border-accent-border bg-accent-soft text-accent"
          : "border-hairline bg-surface text-ink-secondary hover:bg-hover")
      }
    >
      {children}
      <span className={`font-mono-tabular ${active ? "text-accent" : "text-ink-muted"}`}>{count}</span>
    </button>
  );
}

function Dash() {
  return (
    <span className="text-ink-muted" aria-label="None">
      –
    </span>
  );
}

/** Loading state for the whole screen, shaped like the real thing. */
export function ClientsScreenSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading clients">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2.5">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-5 w-72 max-w-full" />
        </div>
        <Skeleton className="h-10 w-36" />
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Card key={index} className="space-y-2.5 px-5 py-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-7 w-10" />
          </Card>
        ))}
      </div>
      <Card className="mt-6">
        <div className="flex gap-1.5 border-b border-hairline p-4">
          <Skeleton className="h-8 w-14 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
          <Skeleton className="h-8 w-28 rounded-full" />
          <Skeleton className="h-8 w-32 rounded-full" />
        </div>
        <div className="divide-y divide-hairline">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="flex items-center gap-6 px-5 py-3.5">
              <div className="w-56 space-y-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-48" />
              </div>
              <Skeleton className="hidden h-4 w-28 @4xl:block" />
              <Skeleton className="h-5 w-32 rounded-full" />
              <Skeleton className="ml-auto hidden h-4 w-24 @4xl:block" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
