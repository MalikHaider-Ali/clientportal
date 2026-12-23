import {
  ArrowUpCircleIcon,
  CheckCircleIcon,
  CircleIcon,
  ClockIcon,
  XCircleIcon,
} from "@/components/ui/icons";

/**
 * Status tones, all drawn from the design-system tokens.
 *
 * - approved: "Approved", "Documents received", "Signed"
 * - pending:  "Invited", "Link opened", "Form in progress", "Pending approval"
 * - rejected: "Rejected", "Expired"
 * - info:     a reached milestone that is not the end, e.g. "Form submitted"
 *             (the cobalt accent-soft / accent-border pair)
 * - neutral:  a plain fact with no judgement, e.g. "Uploaded"
 *
 * Every badge pairs its color with an icon and a text label, so status never
 * depends on color alone. lib/portal/status.ts maps each status to a tone.
 */
export type StatusTone = "approved" | "pending" | "rejected" | "info" | "neutral";

const tones: Record<StatusTone, { className: string; Icon: typeof CircleIcon }> = {
  approved: {
    className: "border-approved-border bg-approved-bg text-approved",
    Icon: CheckCircleIcon,
  },
  pending: {
    className: "border-pending-border bg-pending-bg text-pending",
    Icon: ClockIcon,
  },
  rejected: {
    className: "border-rejected-border bg-rejected-bg text-rejected",
    Icon: XCircleIcon,
  },
  info: {
    className: "border-accent-border bg-accent-soft text-accent",
    Icon: ArrowUpCircleIcon,
  },
  neutral: {
    className: "border-hairline bg-subtle text-ink-secondary",
    Icon: CircleIcon,
  },
};

export function StatusBadge({ tone, children }: { tone: StatusTone; children: React.ReactNode }) {
  const { className, Icon } = tones[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${className}`}
    >
      <Icon width={14} height={14} />
      {children}
    </span>
  );
}
