import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useToastStore } from '../../stores/toastStore';

export interface CodeBlockProps {
  code: string;
  language?: string;
  className?: string;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand when clipboard permission is unavailable.
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();
  let success = false;
  try {
    success = document.execCommand('copy');
  } catch {
    success = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return success;
}

/**
 * Framed code block with a sticky non-scrolling top bar and an independently
 * horizontally scrolling `<pre>` body so the copy button remains fixed and accessible.
 */
export function CodeBlock({ code, language, className = '' }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pushToast = useToastStore((state) => state.pushToast);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(code);
    if (!ok) {
      pushToast({
        message: 'Failed to copy code to clipboard',
        variant: 'error',
        durationMs: 2200,
      });
      return;
    }

    setCopied(true);
    pushToast({
      message: 'Code copied to clipboard',
      variant: 'success',
      durationMs: 1800,
    });

    if (resetTimerRef.current !== null) {
      clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = setTimeout(() => {
      setCopied(false);
      resetTimerRef.current = null;
    }, 1800);
  };

  const displayLanguage = language?.trim() || 'text';

  return (
    <div
      className={`my-3 overflow-hidden rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-app)] ${className}`.trim()}
    >
      <div className="sticky top-0 z-[var(--st-z-sticky)] flex items-center justify-between gap-2 border-b border-[var(--st-border-subtle)] bg-[var(--st-bg-elevated)] px-3 py-1.5">
        <span className="truncate font-[family-name:var(--st-font-mono)] text-[length:var(--st-text-xs)] font-medium uppercase tracking-wide text-[var(--st-text-muted)]">
          {displayLanguage}
        </span>
        <button
          type="button"
          aria-label="Copy code"
          onClick={() => void handleCopy()}
          className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-[var(--st-radius-sm)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] px-2.5 py-1 text-[length:var(--st-text-xs)] font-medium text-[var(--st-text-secondary)] transition-colors duration-[var(--st-duration-fast)] hover:border-[var(--st-border-strong)] hover:text-[var(--st-text-primary)]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--st-status-success)]" aria-hidden="true" />
              <span className="text-[var(--st-status-success)]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-[family-name:var(--st-font-mono)] text-[length:var(--st-text-sm)] leading-relaxed text-[var(--st-text-primary)]">
        <code>{code}</code>
      </pre>
    </div>
  );
}
