"use client";

export type RadioCardOption = { value: string; label: string; help: string };

/** Opções exclusivas com uma frase de ajuda em cada uma. */
export function RadioCards({
  name,
  legend,
  options,
  defaultValue,
  disabled,
  error,
  onChange,
}: {
  name: string;
  legend: string;
  options: RadioCardOption[];
  defaultValue?: string;
  disabled?: boolean;
  error?: string;
  onChange?: (value: string) => void;
}) {
  const errorId = `${name}-erro`;
  return (
    <fieldset
      disabled={disabled}
      aria-describedby={error ? errorId : undefined}
      className="flex flex-col gap-2"
    >
      <legend className="mb-1.5 font-medium">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const id = `${name}-${option.value}`;
          return (
            <label
              key={option.value}
              htmlFor={id}
              className="flex min-h-11 cursor-pointer gap-3 border border-ink/30 bg-white p-3 has-[:checked]:border-2 has-[:checked]:border-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
            >
              <input
                id={id}
                type="radio"
                name={name}
                value={option.value}
                defaultChecked={defaultValue === option.value}
                onChange={() => onChange?.(option.value)}
                aria-describedby={`${id}-ajuda`}
                className="mt-1 size-5 shrink-0 accent-ink"
              />
              <span className="flex flex-col">
                <span className="font-medium">{option.label}</span>
                <span id={`${id}-ajuda`} className="text-sm text-muted">
                  {option.help}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p id={errorId} className="text-sm font-medium text-accent-ink">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
