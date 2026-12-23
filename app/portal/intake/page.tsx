import type { Metadata } from "next";
import { Suspense } from "react";
import { IntakeForm } from "@/components/portal/intake-form";
import { Notice, PageHeader, SectionSkeleton, Skeleton } from "@/components/ui/layout";
import { requireClient } from "@/lib/auth/dal";
import { getMockPortalClient } from "@/lib/mock/data";
import { formatDate } from "@/lib/portal/format";

export const metadata: Metadata = { title: "Your information" };

type Props = PageProps<"/portal/intake">;

export default function IntakePage({ searchParams }: Props) {
  return (
    <>
      <PageHeader
        title="Your information"
        description="Tell us what you need and a little about yourself, so we know what to prepare and which documents to ask for."
      />
      <div className="mt-6">
        <Suspense fallback={<IntakeSkeleton />}>
          <Intake searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Intake({ searchParams }: Pick<Props, "searchParams">) {
  const client = await requireClient();
  const { state } = await searchParams;
  if (state === "loading") return <IntakeSkeleton />;

  // UI pass: ?state=empty shows the form as a new client first sees it.
  // Otherwise it shows the sample client's submitted answers, open for changes.
  if (state === "empty") {
    return <IntakeForm initial={{ fullName: client.name }} />;
  }

  const intake = getMockPortalClient().intake;
  return (
    <div className="space-y-6">
      {intake && (
        <Notice tone="success" title={`Submitted on ${formatDate(intake.submittedAt)}`}>
          You can still change your answers. We&apos;re told whenever you do.
        </Notice>
      )}
      <IntakeForm initial={intake} submitted={Boolean(intake)} />
    </div>
  );
}

function IntakeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your information" className="grid items-start gap-6 *:min-w-0 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Skeleton className="h-56 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-lg" />
      </div>
      <SectionSkeleton rows={4} />
    </div>
  );
}
