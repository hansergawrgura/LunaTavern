import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useToastStore, type ToastVariant } from '../../stores/toastStore';

const VARIANT_STYLES: Record<
  ToastVariant,
  { border: string; iconColor: string; Icon: typeof Info }
> = {
  info: {
    border: 'border-[var(--st-status-info)]',
    iconColor: 'text-[var(--st-status-info)]',
    Icon: Info,
  },
  success: {
    border: 'border-[var(--st-status-success)]',
    iconColor: 'text-[var(--st-status-success)]',
    Icon: CheckCircle2,
  },
  warning: {
    border: 'border-[var(--st-status-warning)]',
    iconColor: 'text-[var(--st-status-warning)]',
    Icon: AlertTriangle,
  },
  error: {
    border: 'border-[var(--st-status-danger)]',
    iconColor: 'text-[var(--st-status-danger)]',
    Icon: AlertCircle,
  },
};

/**
 * Accessible live-region toast stack subscribed to `useToastStore`.
 */
export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts);
  const dismissToast = useToastStore((state) => state.dismissToast);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed right-4 bottom-4 z-[var(--st-z-toast)] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 pb-[env(safe-area-inset-bottom)] pr-[env(safe-area-inset-right)]"
    >
      {toasts.map((toast) => {
        const { border, iconColor, Icon } = VARIANT_STYLES[toast.variant];
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-[var(--st-radius-md)] border border-[var(--st-border-strong)] border-l-4 ${border} bg-[var(--st-bg-elevated)] px-3.5 py-2.5 text-[var(--st-text-primary)] shadow-lg`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
            <p className="min-w-0 flex-1 text-[length:var(--st-text-sm)]">
              {toast.message}
            </p>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="inline-flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-[var(--st-radius-sm)] text-[var(--st-text-secondary)] transition-colors duration-[var(--st-duration-fast)] hover:bg-[var(--st-bg-panel)] hover:text-[var(--st-text-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
