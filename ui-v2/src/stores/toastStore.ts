/**
 * Global toast notification store subscribed to by ToastViewport.
 */

import { create } from 'zustand';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  durationMs?: number;
}

export interface PushToastInput {
  id?: string;
  message: string;
  variant?: ToastVariant;
  durationMs?: number;
}

interface ToastStoreState {
  toasts: ToastItem[];
  pushToast: (input: PushToastInput) => string;
  dismissToast: (id: string) => void;
}

const DEFAULT_TOAST_DURATION_MS = 4000;
const MAX_VISIBLE_TOASTS = 5;
const dismissTimers = new Map<string, ReturnType<typeof setTimeout>>();

let toastCounter = 0;

function createToastId(): string {
  toastCounter += 1;
  return `st-toast-${Date.now()}-${toastCounter}`;
}

export const useToastStore = create<ToastStoreState>((set, get) => ({
  toasts: [],

  pushToast: (input) => {
    const id = input.id ?? createToastId();
    const durationMs = input.durationMs ?? DEFAULT_TOAST_DURATION_MS;
    const item: ToastItem = {
      id,
      message: input.message,
      variant: input.variant ?? 'info',
      durationMs,
    };

    const existingTimer = dismissTimers.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      dismissTimers.delete(id);
    }

    set((state) => {
      const filtered = state.toasts.filter((toast) => toast.id !== id);
      const next = [...filtered, item];
      if (next.length > MAX_VISIBLE_TOASTS) {
        const dropped = next.slice(0, next.length - MAX_VISIBLE_TOASTS);
        for (const old of dropped) {
          const timer = dismissTimers.get(old.id);
          if (timer) {
            clearTimeout(timer);
            dismissTimers.delete(old.id);
          }
        }
        return { toasts: next.slice(next.length - MAX_VISIBLE_TOASTS) };
      }
      return { toasts: next };
    });

    if (durationMs > 0) {
      const timer = setTimeout(() => {
        dismissTimers.delete(id);
        get().dismissToast(id);
      }, durationMs);
      dismissTimers.set(id, timer);
    }

    return id;
  },

  dismissToast: (id) => {
    const timer = dismissTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      dismissTimers.delete(id);
    }
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    }));
  },
}));
