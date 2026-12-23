import { AlertIcon } from "@/components/ui/icons";

/** An inline error message for a failed action. Announced when it appears. */
export function ErrorAlert({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-md border border-rejected-border bg-rejected-bg px-3 py-2.5 text-sm text-rejected"
    >
      <AlertIcon className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
