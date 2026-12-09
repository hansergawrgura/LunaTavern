export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: Array<SegmentedOption<T>>;
  highlighted?: boolean;
  onChange: (value: T) => void;
}

/**
 * Accessible segmented button group backed by native `<fieldset>` and `aria-pressed` buttons.
 */
export function SegmentedControl<T extends string>({
  id,
  label,
  value,
  options,
  highlighted = false,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <fieldset
      id={id}
      data-setting-id={id}
      className={`rounded-[var(--st-radius-md)] border p-3 transition-shadow duration-[var(--st-duration-fast)] ${
        highlighted
          ? 'border-[var(--st-accent)] ring-2 ring-[var(--st-accent)] bg-[var(--st-bg-elevated)]'
          : 'border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)]'
      }`}
    >
      <legend className="px-1 text-[length:var(--st-text-sm)] font-medium text-[var(--st-text-primary)]">
        {label}
      </legend>
      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(option.value)}
              className={`min-h-[44px] flex-1 rounded-[var(--st-radius-sm)] px-3 py-2 text-center text-[length:var(--st-text-xs)] font-medium transition-colors duration-[var(--st-duration-fast)] ${
                isSelected
                  ? 'bg-[var(--st-accent)] text-white shadow-sm'
                  : 'bg-[var(--st-bg-canvas)] text-[var(--st-text-secondary)] hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
