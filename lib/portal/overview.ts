import { formatDate } from "@/lib/portal/format";
import { ONBOARDING_ORDER, ONBOARDING_STATUS } from "@/lib/portal/status";
import type { ClientRecord } from "@/lib/portal/types";

const DAY = 24 * 60 * 60 * 1000;
const TREND_DAYS = 30;
/** Days per bar. A small practice has 0 or 1 events most days, so daily bars would say little. */
const BUCKET_DAYS = 5;

export type StatusCount = { label: string; count: number };
export type TrendBucket = { start: string; range: string; invites: number; approved: number };

export type Overview = {
  totalClients: number;
  withAccount: number;
  pendingApprovals: number;
  awaitingSignature: number;
  statuses: StatusCount[];
  trend: TrendBucket[];
  trendRange: string;
};

/** Everything the staff dashboard shows, for the 30 days ending on `today` (YYYY-MM-DD, UTC). */
export function buildOverview(clients: ClientRecord[], today: string): Overview {
  const approvals = clients.flatMap((client) => client.approvals);
  const pending = approvals.filter((approval) => approval.status === "pending");

  const end = Date.parse(`${today}T00:00:00Z`) + DAY;
  const start = end - TREND_DAYS * DAY;
  const day = (time: number) => formatDate(new Date(time).toISOString());
  const shortDay = (time: number) => day(time).replace(/ \d{4}$/, "");

  const trend: TrendBucket[] = Array.from({ length: TREND_DAYS / BUCKET_DAYS }, (_, index) => {
    const from = start + index * BUCKET_DAYS * DAY;
    return {
      start: shortDay(from),
      range: `${shortDay(from)} to ${shortDay(from + (BUCKET_DAYS - 1) * DAY)}`,
      invites: 0,
      approved: 0,
    };
  });

  function tally(iso: string | undefined, series: "invites" | "approved") {
    if (!iso) return;
    const bucket = trend[Math.floor((Date.parse(iso) - start) / (BUCKET_DAYS * DAY))];
    if (bucket) bucket[series] += 1;
  }
  for (const client of clients) tally(client.invitedAt, "invites");
  for (const approval of approvals) {
    if (approval.status === "approved") tally(approval.decidedAt, "approved");
  }

  return {
    totalClients: clients.length,
    withAccount: clients.filter((client) => client.accountCreatedAt).length,
    pendingApprovals: pending.length,
    awaitingSignature: pending.filter((approval) => approval.requiresSignature).length,
    statuses: ONBOARDING_ORDER.map((status) => ({
      label: ONBOARDING_STATUS[status].label,
      count: clients.filter((client) => client.status === status).length,
    })),
    trend,
    trendRange: `${day(start)} to ${day(end - DAY)}`,
  };
}
