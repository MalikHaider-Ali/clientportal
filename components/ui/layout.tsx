import Link from "next/link";
import { Card } from "@/components/ui/card";
import {
  CheckCircleIcon,
  ChevronRightIcon,
  ClockIcon,
  InfoIcon,
  XCircleIcon,
} from "@/components/ui/icons";

/** Page title, an optional line under it, and optional actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** Extra content under the description, e.g. a status row. */
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-ink-secondary">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
        {items.map((item, index) => (
          <li key={item.label} className="flex min-w-0 items-center gap-1.5">
            {index > 0 && <ChevronRightIcon width={14} height={14} className="shrink-0" />}
            {item.href ? (
              <Link href={item.href} className="rounded hover:text-accent hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="truncate text-ink-secondary">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** A titled card: heading row, optional action on the right, then the content. */
export function Section({
  title,
  description,
  action,
  children,
  className = "",
  flush = false,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Content runs edge to edge (lists, tables) instead of being padded. */
  flush?: boolean;
}) {
  return (
    <Card className={className}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-hairline px-5 py-3.5">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-ink-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className={flush ? "" : "px-5 py-4"}>{children}</div>
    </Card>
  );
}

/** What a list shows when it has nothing in it: what's missing and what to do next. */
export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      {icon && (
        <div className="mb-3 grid size-10 place-items-center rounded-full bg-subtle text-ink-muted">
          {icon}
        </div>
      )}
      <p className="text-sm font-medium text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-ink-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Label / value rows for a record's details. */
export function DetailList({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="divide-y divide-hairline text-sm">
      {items.map((item) => (
        <div key={item.label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-5 py-3">
          <dt className="text-ink-muted">{item.label}</dt>
          <dd className="min-w-0 break-words text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const noticeTones = {
  info: { box: "border-accent-border bg-accent-soft", accent: "text-accent", Icon: InfoIcon },
  success: { box: "border-approved-border bg-approved-bg", accent: "text-approved", Icon: CheckCircleIcon },
  pending: { box: "border-pending-border bg-pending-bg", accent: "text-pending", Icon: ClockIcon },
  rejected: { box: "border-rejected-border bg-rejected-bg", accent: "text-rejected", Icon: XCircleIcon },
} as const;

/**
 * An inline message in one of the status tones. The title and icon take the
 * tone's color; body text stays in ink so longer messages remain easy to read.
 */
export function Notice({
  tone = "info",
  title,
  children,
}: {
  tone?: keyof typeof noticeTones;
  title?: string;
  children?: React.ReactNode;
}) {
  const { box, accent, Icon } = noticeTones[tone];
  return (
    <div role="status" className={`flex items-start gap-2.5 rounded-md border px-3.5 py-3 text-sm ${box}`}>
      <Icon className={`mt-0.5 shrink-0 ${accent}`} />
      <div className="min-w-0 text-ink-secondary">
        {title && <p className={`font-medium ${accent}`}>{title}</p>}
        {children && <div className={title ? "mt-0.5" : ""}>{children}</div>}
      </div>
    </div>
  );
}

/** A grey block standing in for content that is loading. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded bg-subtle ${className}`} />;
}

/** Loading placeholder shaped like a Section with a few rows. */
export function SectionSkeleton({ rows = 3, className = "" }: { rows?: number; className?: string }) {
  return (
    <Card className={className} aria-hidden="true">
      <div className="border-b border-hairline px-5 py-3.5">
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="divide-y divide-hairline">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-3 px-5 py-3.5">
            <Skeleton className="size-8 shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-2/5" />
              <Skeleton className="h-3 w-1/4" />
            </div>
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
        ))}
      </div>
    </Card>
  );
}
