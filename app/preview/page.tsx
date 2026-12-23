import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/layout";

export const metadata: Metadata = { title: "Design preview" };

// An index of every screen in the UI-only pass, with a link to each state.
// Delete this page, lib/mock/ and components/preview-notice.tsx once the
// screens are wired to the real backend.

const PRIYA = "/admin/clients/3b1f0a52-7c4e-4d8a-9f21-5e6a7b8c9d01";
const ALEX = "/admin/clients/9c2e7d14-0b3a-4f6e-8a5d-1f2e3d4c5b6a";

type Screen = {
  number: number;
  name: string;
  summary: string;
  views: { label: string; href: string }[];
};

const STAFF: Screen[] = [
  {
    number: 1,
    name: "Staff sign in",
    summary: "Working sign-in for the practice's staff.",
    views: [{ label: "Sign-in page", href: "/admin/login" }],
  },
  {
    number: 13,
    name: "Dashboard",
    summary: "Key counts, clients by onboarding status, and 30 days of invitations and approvals.",
    views: [
      { label: "Overview", href: "/admin" },
      { label: "No clients yet", href: "/admin?state=empty" },
      { label: "Loading", href: "/admin?state=loading" },
    ],
  },
  {
    number: 2,
    name: "Client list",
    summary: "Everyone invited, with status badges, search and status filters.",
    views: [
      { label: "Nine sample clients", href: "/admin/clients" },
      { label: "No clients yet", href: "/admin/clients?state=empty" },
      { label: "Loading", href: "/admin/clients?state=loading" },
    ],
  },
  {
    number: 3,
    name: "Invite client",
    summary: "A dialog with one field: the client's email address.",
    views: [{ label: "Client list with the dialog open", href: "/admin/clients?invite=1" }],
  },
  {
    number: 4,
    name: "Client detail",
    summary: "Documents by Drive folder, approvals, the information form's answers and the audit trail.",
    views: [
      { label: "Documents received, one approval pending", href: PRIYA },
      { label: "Two pending, one rejected, one signed", href: ALEX },
      { label: "Form submitted, no documents", href: "/admin/clients/5d8a1c3e-2f4b-4a7c-b6d9-0e1f2a3b4c5d" },
      { label: "Invited, no account yet", href: "/admin/clients/c80d2b4f-6a1e-4b3c-9d5e-8f7a6b5c4d3e" },
      { label: "Invitation expired", href: "/admin/clients/2f9b4d6a-8c1e-4a3b-b5d7-9e0f1a2b3c4d" },
      { label: "Loading", href: `${PRIYA}?state=loading` },
    ],
  },
  {
    number: 5,
    name: "Document and send for approval",
    summary: "Preview, file details, and the request: send it, or see where it stands.",
    views: [
      { label: "Ready to send", href: `${PRIYA}/documents/pr_fbar_draft` },
      { label: "Waiting for the client", href: `${PRIYA}/documents/pr_1040_draft` },
      { label: "Approved and signed", href: `${PRIYA}/documents/pr_engagement` },
      { label: "Rejected, send again", href: `${ALEX}/documents/al_assets_v1` },
      { label: "The signed copy", href: `${PRIYA}/documents/pr_engagement_signed` },
    ],
  },
];

const CLIENT: Screen[] = [
  {
    number: 6,
    name: "Onboarding link",
    summary: "What a client sees when they open the link from the invitation email. No sign-in needed.",
    views: [
      { label: "Valid link", href: "/onboard/demo" },
      { label: "Expired link", href: "/onboard/expired" },
      { label: "Link already used", href: "/onboard/used" },
      { label: "Invalid link", href: "/onboard/not-a-real-link" },
    ],
  },
  {
    number: 7,
    name: "Account setup",
    summary: "First visit: choose a name and password. No sign-in needed.",
    views: [{ label: "Create your account", href: "/onboard/demo/setup" }],
  },
  {
    number: 8,
    name: "Client sign in",
    summary: "Working sign-in for clients.",
    views: [{ label: "Sign-in page", href: "/login" }],
  },
  {
    number: 9,
    name: "Information form",
    summary: "Service type, a few details, and the document checklist for the chosen service.",
    views: [
      { label: "Blank, as a new client sees it", href: "/portal/intake?state=empty" },
      { label: "Submitted answers, open for changes", href: "/portal/intake" },
    ],
  },
  {
    number: 10,
    name: "Document upload",
    summary: "Drag and drop or phone camera, tagging by type and tax year, and the checklist.",
    views: [
      { label: "Files waiting to upload", href: "/portal/documents" },
      { label: "Nothing uploaded yet", href: "/portal/documents?state=empty" },
      { label: "Loading", href: "/portal/documents?state=loading" },
    ],
  },
  {
    number: 11,
    name: "Portal home",
    summary: "Progress, approvals waiting, documents and approval history.",
    views: [
      { label: "Two approvals waiting", href: "/portal" },
      { label: "Brand-new account", href: "/portal?state=empty" },
      { label: "Loading", href: "/portal?state=loading" },
    ],
  },
  {
    number: 12,
    name: "Document approval and e-signature",
    summary: "Approve in one click, sign by drawing or typing, or reject with a reason.",
    views: [
      { label: "Needs a signature (draw or type)", href: "/portal/approvals/ap_al_8854" },
      { label: "Needs approval only", href: "/portal/approvals/ap_al_fee" },
      { label: "Already signed", href: "/portal/approvals/ap_al_engagement" },
      { label: "Already rejected", href: "/portal/approvals/ap_al_assets" },
    ],
  },
];

export default function PreviewIndexPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <Brand />
      <h1 className="mt-8 text-2xl font-semibold tracking-tight text-ink">Design preview</h1>
      <p className="mt-1.5 max-w-2xl text-ink-secondary">
        Every screen in the portal, with a link to each of its states. The two sign-in pages are real; everything
        else shows sample data, and its buttons don&apos;t save, send or upload anything.
      </p>

      <div className="mt-6">
        <Notice title="One sign-in at a time">
          Staff screens need the staff account and client screens need the client account (both are created by{" "}
          <span className="font-mono-tabular">npm run db:seed</span>; the emails and passwords are the{" "}
          <span className="font-mono-tabular">SEED_*</span> values in <span className="font-mono-tabular">.env</span>).
          A browser holds one session, so sign out before switching sides. Screens 6 and 7 need no sign-in.
        </Notice>
      </div>

      <ScreenGroup title="Staff" hint="Sign in at /admin/login" screens={STAFF} />
      <ScreenGroup title="Client" hint="Sign in at /login" screens={CLIENT} />
    </main>
  );
}

function ScreenGroup({ title, hint, screens }: { title: string; hint: string; screens: Screen[] }) {
  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight text-ink">{title}</h2>
        <p className="text-sm text-ink-muted">{hint}</p>
      </div>
      <Card className="mt-3 divide-y divide-hairline">
        {screens.map((screen) => (
          <div key={screen.number} className="grid gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                <span className="font-mono-tabular mr-2 text-ink-muted">{String(screen.number).padStart(2, "0")}</span>
                {screen.name}
              </h3>
              <p className="mt-1 text-sm text-ink-muted">{screen.summary}</p>
            </div>
            <ul className="space-y-1.5">
              {screen.views.map((view) => (
                <li key={view.href}>
                  <Link
                    href={view.href}
                    prefetch={false}
                    className="group flex items-baseline justify-between gap-3 rounded text-sm"
                  >
                    <span className="font-medium text-accent group-hover:text-accent-hover group-hover:underline">
                      {view.label}
                    </span>
                    <span className="font-mono-tabular hidden min-w-0 truncate text-xs text-ink-muted md:inline">
                      {view.href.length > 44 ? `${view.href.slice(0, 20)}…${view.href.slice(-22)}` : view.href}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Card>
    </section>
  );
}
