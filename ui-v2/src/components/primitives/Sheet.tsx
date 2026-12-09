import { useEffect, useId, useRef, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import { X } from 'lucide-react';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  side: 'left' | 'right' | 'bottom';
  title: string;
  children: ReactNode;
}

const SIDE_CLASSES: Record<SheetProps['side'], string> = {
  left: 'fixed inset-y-0 left-0 right-auto m-0 h-[100dvh] max-h-[100dvh] w-[min(22rem,92vw)] rounded-none rounded-r-[var(--st-radius-lg)] border-l-0',
  right: 'fixed inset-y-0 right-0 left-auto m-0 h-[100dvh] max-h-[100dvh] w-[min(22rem,92vw)] rounded-none rounded-l-[var(--st-radius-lg)] border-r-0',
  bottom: 'fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-full max-h-[85dvh] rounded-none rounded-t-[var(--st-radius-xl)] border-b-0',
};

/**
 * Accessible slide-over or bottom drawer built on native `<dialog>.showModal()`.
 */
export function Sheet({ open, onClose, side, title, children }: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onClose();
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={`st-dialog z-[var(--st-z-modal)] ${SIDE_CLASSES[side]}`}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      {open ? (
        <div
          className="flex h-full max-h-full flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-[var(--st-border-subtle)] px-4 py-3">
            <h2
              id={titleId}
              className="truncate text-[length:var(--st-text-base)] font-semibold text-[var(--st-text-primary)]"
            >
              {title}
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--st-radius-md)] text-[var(--st-text-secondary)] transition-colors duration-[var(--st-duration-fast)] hover:bg-[var(--st-bg-panel)] hover:text-[var(--st-text-primary)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {children}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
