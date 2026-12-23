import Link from "next/link";
import { Brand } from "@/components/brand";
import { buttonClass } from "@/components/ui/button";

// Signed-in visitors never see this page: proxy.ts sends them to their home.
export default function LandingPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-md text-center">
        <div className="mb-8 flex justify-center">
          <Brand />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Your tax documents, in one secure place
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-base text-ink-secondary">
          Tell us what you need, send us your documents, and review and sign what we
          prepare for you.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3">
          <Link href="/login" className={buttonClass("primary", "w-full max-w-xs")}>
            Client sign in
          </Link>
          <Link
            href="/admin/login"
            className="text-sm font-medium text-accent hover:text-accent-hover hover:underline"
          >
            Staff sign in
          </Link>
        </div>
        <p className="mt-10 text-sm text-ink-muted">
          New client? Use the link in your invitation email to get started.
        </p>
      </div>
    </main>
  );
}
