/**
 * Marks a screen as part of the UI-only pass: what it shows is sample data
 * and its buttons do not save, send or upload anything. Remove each use as the
 * screen is wired to the real backend, and delete this file with the last one.
 */
export function PreviewNotice() {
  return (
    <p className="pointer-events-none fixed bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-strong bg-surface px-3 py-1 text-xs whitespace-nowrap text-ink-muted shadow-sm print:hidden">
      Design preview · sample data · nothing is saved
    </p>
  );
}
