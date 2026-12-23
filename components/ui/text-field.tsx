import type { InputHTMLAttributes } from "react";

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  /** Used for the input id, and as the `name` unless one is given. */
  id: string;
  label: string;
  hint?: string;
  /** Validation message. Announced to screen readers and tied to the input. */
  error?: string;
};

export function TextField({ id, label, hint, error, className = "", ...props }: TextFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="mt-1 text-sm text-ink-muted">
          {hint}
        </p>
      )}
      <input
        id={id}
        name={props.name ?? id}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        className={
          "mt-1.5 block h-10 w-full rounded-md border bg-surface px-3 text-sm text-ink " +
          "placeholder:text-ink-muted disabled:bg-subtle disabled:text-ink-muted " +
          (error ? "border-rejected" : "border-strong")
        }
        {...props}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-rejected">
          {error}
        </p>
      )}
    </div>
  );
}
