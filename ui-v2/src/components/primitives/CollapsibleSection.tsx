import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export interface CollapsibleSectionProps {
  id: string;
  title: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

/**
 * Accessible disclosure section supporting both controlled and uncontrolled open state.
 */
export function CollapsibleSection({
  id,
  title,
  defaultOpen = false,
  open,
  onOpenChange,
  children,
}: CollapsibleSectionProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const panelId = useId();
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : uncontrolledOpen;

  const handleToggle = () => {
    const nextOpen = !isOpen;
    if (!isControlled) {
      setUncontrolledOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  return (
    <section className="rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)]">
      <button
        id={id}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={handleToggle}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-[length:var(--st-text-sm)] font-medium text-[var(--st-text-primary)] transition-colors duration-[var(--st-duration-fast)] hover:bg-[var(--st-bg-elevated)]"
      >
        <span>{title}</span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-[var(--st-text-secondary)] transition-transform duration-[var(--st-duration-fast)] ease-[var(--st-ease-out)] ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      <div
        id={panelId}
        hidden={!isOpen}
        className="border-t border-[var(--st-border-subtle)] p-3"
      >
        {isOpen ? children : null}
      </div>
    </section>
  );
}
