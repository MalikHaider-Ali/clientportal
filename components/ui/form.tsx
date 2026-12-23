import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

// Form controls that share one look with TextField: label above, optional
// hint, the control, then the error. Errors are tied to the control for
// screen readers.

const control =
  "block w-full rounded-md border bg-surface px-3 text-sm text-ink placeholder:text-ink-muted " +
  "disabled:bg-subtle disabled:text-ink-muted";

function borderFor(error?: string) {
  return error ? "border-rejected" : "border-strong";
}

type FieldShellProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** Adds "(optional)" after the label. Required is the default and is not marked. */
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
};

export function FieldShell({ id, label, hint, error, optional, className = "", children }: FieldShellProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
        {optional && <span className="font-normal text-ink-muted"> (optional)</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink-muted">
          {hint}
        </p>
      )}
      <div className="mt-1.5">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-rejected">
          {error}
        </p>
      )}
    </div>
  );
}

function describedBy(id: string, hint?: string, error?: string) {
  return [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
}

type CommonProps = Omit<FieldShellProps, "children">;

export function TextareaField({
  id,
  label,
  hint,
  error,
  optional,
  className,
  rows = 4,
  ...props
}: CommonProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id" | "className">) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} optional={optional} className={className}>
      <textarea
        id={id}
        name={props.name ?? id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`${control} ${borderFor(error)} py-2 leading-relaxed`}
        {...props}
      />
    </FieldShell>
  );
}

export function SelectField({
  id,
  label,
  hint,
  error,
  optional,
  className,
  children,
  ...props
}: CommonProps & Omit<SelectHTMLAttributes<HTMLSelectElement>, "id" | "className">) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} optional={optional} className={className}>
      <select
        id={id}
        name={props.name ?? id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`${control} ${borderFor(error)} h-10 pr-8`}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  );
}

/** A bare select for dense rows, where a visible label would repeat a column heading. */
export function CompactSelect({
  label,
  className = "",
  children,
  ...props
}: { label: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select aria-label={label} className={`${control} border-strong h-9 pr-8 ${className}`} {...props}>
      {children}
    </select>
  );
}

export function Checkbox({
  id,
  children,
  error,
  className = "",
  ...props
}: { id: string; children: React.ReactNode; error?: string } & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "type"
>) {
  return (
    <div className={className}>
      <div className="flex items-start gap-2.5">
        <input
          id={id}
          name={props.name ?? id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-4 shrink-0 rounded border-strong accent-(--accent-primary)"
          {...props}
        />
        <label htmlFor={id} className="text-sm leading-snug text-ink-secondary">
          {children}
        </label>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-rejected">
          {error}
        </p>
      )}
    </div>
  );
}
