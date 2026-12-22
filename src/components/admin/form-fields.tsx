import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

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
    <p
      role="alert"
      aria-live="assertive"
      data-form-error
      className="min-h-5 text-sm text-accent-ink"
    >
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
      className="min-h-11 bg-ink px-5 py-2 text-sm font-medium text-paper transition-opacity disabled:opacity-60"
    >
      {children}
    </button>
  );
}

type FieldBase = {
  label: string;
  name: string;
  id?: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
};

const controlClass =
  "w-full border border-ink/30 bg-white px-3 text-base text-ink outline-none focus:border-ink focus-visible:outline-accent aria-[invalid=true]:border-accent-ink aria-[invalid=true]:border-2";

function describedBy(id: string, error?: string, hint?: ReactNode) {
  return (
    [error ? `${id}-erro` : null, hint ? `${id}-ajuda` : null].filter(Boolean).join(" ") ||
    undefined
  );
}

function FieldFrame({
  id,
  label,
  required,
  error,
  hint,
  children,
}: Omit<FieldBase, "name"> & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
        {required ? null : <span className="font-normal text-muted"> (opcional)</span>}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-ajuda`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-erro`} className="text-sm font-medium text-accent-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  name,
  id = name,
  error,
  hint,
  required,
  ...props
}: FieldBase & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id">) {
  return (
    <FieldFrame id={id} label={label} required={required} error={error} hint={hint}>
      <input
        id={id}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`h-11 ${controlClass}`}
        {...props}
      />
    </FieldFrame>
  );
}

export function TextArea({
  label,
  name,
  id = name,
  error,
  hint,
  required,
  ...props
}: FieldBase & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name" | "id">) {
  return (
    <FieldFrame id={id} label={label} required={required} error={error} hint={hint}>
      <textarea
        id={id}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`py-2 ${controlClass}`}
        {...props}
      />
    </FieldFrame>
  );
}

export function SelectField({
  label,
  name,
  id = name,
  error,
  hint,
  required,
  options,
  ...props
}: FieldBase & {
  options: { value: string; label: string }[];
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name" | "id">) {
  return (
    <FieldFrame id={id} label={label} required={required} error={error} hint={hint}>
      <select
        // O React repõe o formulário depois de uma ação, mas uma lista não
        // segue um novo defaultValue: muda a chave para a voltar a criar.
        key={String(props.defaultValue ?? "")}
        id={id}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`h-11 ${controlClass}`}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldFrame>
  );
}

export function CheckboxField({
  label,
  name,
  id = name,
  error,
  hint,
  ...props
}: Omit<FieldBase, "required"> &
  Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id" | "type">) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex min-h-11 items-center gap-3">
        <input
          id={id}
          name={name}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className="size-5 shrink-0 accent-ink"
          {...props}
        />
        <label htmlFor={id}>{label}</label>
      </div>
      {hint ? (
        <p id={`${id}-ajuda`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-erro`} className="text-sm font-medium text-accent-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
