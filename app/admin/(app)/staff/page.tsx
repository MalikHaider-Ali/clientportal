import type { Metadata } from "next";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { BriefcaseIcon } from "@/components/ui/icons";
import { EmptyState, PageHeader, SectionSkeleton } from "@/components/ui/layout";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Staff" };

// Holds the sidebar link's place. The staff list and assignments replace it next.
export default function StaffPage() {
  return (
    <>
      <PageHeader title="Staff" description="Who works here, and which clients each person looks after." />
      <div className="mt-6">
        <Suspense fallback={<SectionSkeleton />}>
          <Placeholder />
        </Suspense>
      </div>
    </>
  );
}

async function Placeholder() {
  await requireAdmin();
  return (
    <Card>
      <EmptyState icon={<BriefcaseIcon width={20} height={20} />} title="Coming in the next step">
        The staff list and client assignments will appear here.
      </EmptyState>
    </Card>
  );
}
