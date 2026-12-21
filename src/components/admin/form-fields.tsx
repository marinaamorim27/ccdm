import type { InputHTMLAttributes, ReactNode } from "react";

export function Field({
  label,
  id,
  hint,
  ...props
}: { label: string; id: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const hintId = hint ? `${id}-ajuda` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hintId}
        className="h-11 border border-ink/30 bg-white px-3 text-base outline-none focus:border-ink focus-visible:outline-accent"
        {...props}
      />
      {hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  return (
    <p role="alert" aria-live="assertive" data-form-error className="min-h-5 text-sm text-accent">
      {message}
    </p>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="h-11 bg-ink px-5 text-sm font-medium text-paper transition-opacity disabled:opacity-60"
    >
      {children}
    </button>
  );
}
