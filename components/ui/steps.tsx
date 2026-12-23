import { CheckIcon } from "@/components/ui/icons";

export type StepState = "done" | "current" | "todo";

export type Step = {
  label: string;
  /** A line under the label: a date, a count, what happens here. */
  detail?: React.ReactNode;
  state: StepState;
};

function Marker({ state, number }: { state: StepState; number: number }) {
  if (state === "done") {
    return (
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-surface">
        <CheckIcon width={13} height={13} strokeWidth={2.5} />
      </span>
    );
  }
  return (
    <span
      className={
        "font-mono-tabular grid size-6 shrink-0 place-items-center rounded-full border text-xs font-medium " +
        (state === "current"
          ? "border-accent bg-accent-soft text-accent"
          : "border-strong bg-surface text-ink-muted")
      }
    >
      {number}
    </span>
  );
}

function stateLabel(state: StepState) {
  return state === "done" ? "Completed: " : state === "current" ? "Current step: " : "Not started: ";
}

/** Steps top to bottom, joined by a line. For timelines and progress in a side column. */
export function StepList({ steps }: { steps: Step[] }) {
  return (
    <ol>
      {steps.map((step, index) => (
        <li key={step.label} className="relative flex gap-3 pb-5 last:pb-0">
          {index < steps.length - 1 && (
            <span
              aria-hidden="true"
              className={`absolute top-6 bottom-0 left-3 w-px -translate-x-1/2 ${step.state === "done" ? "bg-accent" : "bg-hairline"}`}
            />
          )}
          <Marker state={step.state} number={index + 1} />
          <div className="min-w-0 pt-0.5">
            <p className={`text-sm ${step.state === "todo" ? "text-ink-muted" : "font-medium text-ink"}`}>
              <span className="sr-only">{stateLabel(step.state)}</span>
              {step.label}
            </p>
            {step.detail && <div className="mt-0.5 text-xs text-ink-muted">{step.detail}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * Steps left to right. On small screens, or always when `compact`, it becomes
 * a segmented bar with "Step 2 of 3" and the current label.
 */
export function StepBar({ steps, compact = false }: { steps: Step[]; compact?: boolean }) {
  const currentIndex = Math.max(0, steps.findIndex((step) => step.state === "current"));

  return (
    <>
      <div className={`w-full ${compact ? "" : "sm:hidden"}`}>
        <div aria-hidden="true" className="flex gap-1.5">
          {steps.map((step) => (
            <span
              key={step.label}
              className={`h-1 flex-1 rounded-full ${step.state === "todo" ? "bg-subtle" : "bg-accent"}`}
            />
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          Step {currentIndex + 1} of {steps.length}
          <span className="font-medium text-ink"> · {steps[currentIndex]?.label}</span>
        </p>
      </div>
      <ol className={compact ? "hidden" : "hidden items-center gap-3 sm:flex"}>
        {steps.map((step, index) => (
          <li key={step.label} className="flex items-center gap-3" aria-current={step.state === "current" ? "step" : undefined}>
            {index > 0 && (
              <span aria-hidden="true" className={`h-px w-8 ${steps[index - 1].state === "done" ? "bg-accent" : "bg-strong"}`} />
            )}
            <Marker state={step.state} number={index + 1} />
            <span className={`text-sm whitespace-nowrap ${step.state === "todo" ? "text-ink-muted" : "font-medium text-ink"}`}>
              <span className="sr-only">{stateLabel(step.state)}</span>
              {step.label}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
