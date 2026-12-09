import { useId, type ChangeEvent } from 'react';
import { RotateCcw } from 'lucide-react';

export interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  defaultValue?: number;
  description?: string;
  unit?: string;
  highlighted?: boolean;
  onChange: (val: number) => void;
  onReset?: () => void;
}

/**
 * Accessible horizontal slider paired with a linked numeric input and optional reset control.
 */
export function SliderField({
  id,
  label,
  value,
  min,
  max,
  step,
  defaultValue,
  description,
  unit,
  highlighted = false,
  onChange,
  onReset,
}: SliderFieldProps) {
  const descriptionId = useId();
  const canReset = defaultValue !== undefined && value !== defaultValue;

  const handleRangeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.target.value);
    if (Number.isFinite(next)) {
      onChange(next);
    }
  };

  const handleNumberChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    if (raw === '') {
      return;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    onChange(clamped);
  };

  const handleReset = () => {
    if (onReset) {
      onReset();
    } else if (defaultValue !== undefined) {
      onChange(defaultValue);
    }
  };

  return (
    <div
      data-setting-id={id}
      className={`rounded-[var(--st-radius-md)] border p-3 transition-shadow duration-[var(--st-duration-fast)] ${
        highlighted
          ? 'border-[var(--st-accent)] ring-2 ring-[var(--st-accent)] bg-[var(--st-bg-elevated)]'
          : 'border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-[length:var(--st-text-sm)] font-medium text-[var(--st-text-primary)]"
        >
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            aria-label={`${label} numeric value`}
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={handleNumberChange}
            className="w-20 rounded-[var(--st-radius-xs)] border border-[var(--st-border-strong)] bg-[var(--st-bg-canvas)] px-2 py-1 text-right text-[length:var(--st-text-xs)] font-mono text-[var(--st-text-primary)]"
          />
          {unit ? (
            <span className="text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
              {unit}
            </span>
          ) : null}
          {canReset ? (
            <button
              type="button"
              onClick={handleReset}
              aria-label={`Reset ${label} to default`}
              title={`Reset to ${defaultValue}`}
              className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-[var(--st-radius-xs)] text-[var(--st-text-secondary)] transition-colors duration-[var(--st-duration-fast)] hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {description ? (
        <p
          id={descriptionId}
          className="mt-1 text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]"
        >
          {description}
        </p>
      ) : null}

      <div className="mt-2 flex min-h-[44px] items-center">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-describedby={description ? descriptionId : undefined}
          onChange={handleRangeChange}
          className="h-2.5 w-full cursor-pointer accent-[var(--st-accent)]"
        />
      </div>
    </div>
  );
}
