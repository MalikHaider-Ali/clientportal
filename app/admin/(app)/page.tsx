import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StatusChart, TrendChart } from "@/components/admin/overview-charts";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { UsersIcon } from "@/components/ui/icons";
import { EmptyState, PageHeader, Section, Skeleton } from "@/components/ui/layout";
import { requireAdmin } from "@/lib/auth/dal";
import { getMockClients, MOCK_TODAY } from "@/lib/mock/data";
import { plural } from "@/lib/portal/format";
import { buildOverview } from "@/lib/portal/overview";

export const metadata: Metadata = { title: "Dashboard" };

type Props = PageProps<"/admin">;

export default function AdminDashboardPage({ searchParams }: Props) {
  return (
    <>
      <PageHeader title="Dashboard" description="Where every client stands, and what has moved in the last 30 days." />
      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OverviewContent({ searchParams }: Pick<Props, "searchParams">) {
  await requireAdmin();
  const { state } = await searchParams;
  if (state === "loading") return <OverviewSkeleton />;

  // UI pass: the same sample clients as the client list, so the two pages agree.
  // Phase (b) feeds buildOverview from the database.
  const overview = buildOverview(state === "empty" ? [] : getMockClients(), MOCK_TODAY);

  const stats = [
    { label: "Total clients", value: overview.totalClients, detail: `${overview.withAccount} with an account` },
    { label: "Pending approvals", value: overview.pendingApprovals, detail: "Sent, waiting for the client" },
    {
      label: "Awaiting signature",
      value: overview.awaitingSignature,
      detail: `Of ${plural(overview.pendingApprovals, "pending approval")}`,
    },
  ];

  return (
    <>
      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label} className="px-5 py-4">
            <dt className="text-sm text-ink-muted">{stat.label}</dt>
            <dd className="font-mono-tabular mt-1 text-2xl font-medium text-ink">{stat.value}</dd>
            <dd className="mt-1 text-xs text-ink-muted">{stat.detail}</dd>
          </Card>
        ))}
      </dl>

      {overview.totalClients === 0 ? (
        <Card className="mt-6">
          <EmptyState
            icon={<UsersIcon width={20} height={20} />}
            title="No clients yet"
            action={
              <Link href="/admin/clients?invite=1" className={buttonClass()}>
                Invite your first client
              </Link>
            }
          >
            Charts of onboarding progress and approvals appear once you&apos;ve invited someone.
          </EmptyState>
        </Card>
      ) : (
        <div className="mt-6 grid items-start gap-6 *:min-w-0 @4xl:grid-cols-2">
          <Section title="Clients by onboarding status" description="Number of clients at each stage today.">
            <StatusChart data={overview.statuses} />
          </Section>
          <Section
            title="Invitations and approvals"
            description={`Five-day totals, ${overview.trendRange}.`}
          >
            <TrendChart data={overview.trend} />
          </Section>
        </div>
      )}
    </>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Card key={index} className="space-y-2.5 px-5 py-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-7 w-10" />
            <Skeleton className="h-3 w-40" />
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-6 @4xl:grid-cols-2">
        <Skeleton className="h-90 w-full rounded-lg" />
        <Skeleton className="h-90 w-full rounded-lg" />
      </div>
    </div>
  );
}
