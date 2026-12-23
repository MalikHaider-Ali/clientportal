import { PRACTICE_NAME } from "@/lib/config";

/** The practice wordmark: a cobalt mark and the practice name in the display face. */
export function Brand({ suffix }: { suffix?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid size-7 place-items-center rounded-md bg-accent text-white"
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20V3.5Z" />
          <path d="m9.75 13.25 2 2 3-3.75" />
        </svg>
      </span>
      <span className="font-display text-[15px] font-semibold tracking-tight text-ink">
        {PRACTICE_NAME}
      </span>
      {suffix && (
        <span className="rounded border border-hairline bg-subtle px-1.5 py-0.5 text-xs font-medium text-ink-muted">
          {suffix}
        </span>
      )}
    </span>
  );
}
