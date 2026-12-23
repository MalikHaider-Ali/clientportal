import type { Metadata } from "next";
import { Suspense } from "react";
import {
  ClientsScreen,
  ClientsScreenSkeleton,
  type ClientRow,
} from "@/components/admin/clients-screen";
import { requireAdmin } from "@/lib/auth/dal";
import { getMockClients } from "@/lib/mock/data";
import { serviceLabel } from "@/lib/portal/checklists";
import { formatDate } from "@/lib/portal/format";

export const metadata: Metadata = { title: "Clients" };

export default function AdminClientsPage(props: PageProps<"/admin/clients">) {
  return (
    <Suspense fallback={<ClientsScreenSkeleton />}>
      <Clients searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Clients({ searchParams }: Pick<PageProps<"/admin/clients">, "searchParams">) {
  await requireAdmin();
  const { state, invite } = await searchParams;

  // UI pass: ?state=loading and ?state=empty show those states on demand.
  if (state === "loading") return <ClientsScreenSkeleton />;

  // UI pass: sample data. Phase (b) replaces this with a query on client_invites + clients.
  const clients = state === "empty" ? [] : getMockClients();

  const rows: ClientRow[] = clients.map((client) => ({
    id: client.id,
    name: client.name,
    email: client.email,
    status: client.status,
    service: client.intake ? serviceLabel(client.intake.serviceType) : null,
    documentCount: client.documents.length,
    pendingApprovals: client.approvals.filter((approval) => approval.status === "pending").length,
    lastActivity: formatDate(client.lastActivityAt),
  }));

  return <ClientsScreen rows={rows} initialInviteOpen={invite === "1"} />;
}
