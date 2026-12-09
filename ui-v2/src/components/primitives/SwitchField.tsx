import { useId } from 'react';

export interface SwitchFieldProps {
  id: string;
  label: string;
  checked: boolean;
  description?: string;
  highlighted?: boolean;
  onChange: (checked: boolean) => void;
}

/**
 * Accessible binary toggle switch using native `<button type="button" role="switch">`.
 */
export function SwitchField({
  id,
  label,
  checked,
  description,
  highlighted = false,
  onChange,
}: SwitchFieldProps) {
  const descriptionId = useId();

  return (
    <div
      data-setting-id={id}
      className={`flex min-h-[44px] items-center justify-between gap-3 rounded-[var(--st-radius-md)] border p-3 transition-shadow duration-[var(--st-duration-fast)] ${
        highlighted
          ? 'border-[var(--st-accent)] ring-2 ring-[var(--st-accent)] bg-[var(--st-bg-elevated)]'
          : 'border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)]'
      }`}
    >
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className="block cursor-pointer text-[length:var(--st-text-sm)] font-medium text-[var(--st-text-primary)]"
        >
          {label}
        </label>
        {description ? (
          <p
            id={descriptionId}
            className="mt-0.5 text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]"
          >
            {description}
          </p>
        ) : null}
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? descriptionId : undefined}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-[var(--st-duration-fast)] ease-[var(--st-ease-out)] ${
          checked
            ? 'border-[var(--st-accent)] bg-[var(--st-accent)]'
            : 'border-[var(--st-border-strong)] bg-[var(--st-bg-canvas)]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-[var(--st-duration-fast)] ease-[var(--st-ease-out)] ${
            checked ? 'translate-x-6' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}
