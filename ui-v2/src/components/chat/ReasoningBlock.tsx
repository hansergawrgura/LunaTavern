import { useEffect, useId, useRef, useState } from 'react';
import { Brain, Check, ChevronDown, Copy } from 'lucide-react';
import { useToastStore } from '../../stores/toastStore';

export interface ReasoningBlockProps {
  reasoning: string;
  durationMs?: number;
  isStreaming?: boolean;
  defaultExpanded?: boolean;
}

function formatDurationLabel(durationMs?: number): string | null {
  if (durationMs === undefined || !Number.isFinite(durationMs) || durationMs <= 0) {
    return null;
  }
  if (durationMs < 1000) {
    return `${Math.round(durationMs)}ms`;
  }
  return `${(durationMs / 1000).toFixed(1)}s`;
}

async function copyReasoningText(text: string): Promise<boolean> {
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
 * Accessible reasoning/thinking accordion with sibling toggle and copy buttons
 * so keyboard and pointer copy actions never trigger expand/collapse.
 */
export function ReasoningBlock({
  reasoning,
  durationMs,
  isStreaming = false,
  defaultExpanded = false,
}: ReasoningBlockProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [copied, setCopied] = useState(false);
  const contentId = useId();
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pushToast = useToastStore((state) => state.pushToast);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  if (!reasoning && !isStreaming) {
    return null;
  }

  const durationLabel = formatDurationLabel(durationMs);

  const handleToggle = () => {
    setExpanded((prev) => !prev);
  };

  const handleCopy = async () => {
    const ok = await copyReasoningText(reasoning);
    if (!ok) {
      pushToast({
        message: 'Failed to copy reasoning',
        variant: 'error',
        durationMs: 2200,
      });
      return;
    }

    setCopied(true);
    pushToast({
      message: 'Reasoning copied to clipboard',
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

  return (
    <div className="mb-3 overflow-hidden rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-app)]">
      <div className="flex items-center justify-between gap-2 bg-[var(--st-bg-panel)] px-2 py-1">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={handleToggle}
          className="flex min-h-[36px] min-w-0 flex-1 items-center gap-2 rounded-[var(--st-radius-sm)] px-2 py-1 text-left text-[length:var(--st-text-xs)] font-medium text-[var(--st-text-secondary)] transition-colors duration-[var(--st-duration-fast)] hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]"
        >
          <Brain
            className={`h-3.5 w-3.5 shrink-0 ${
              isStreaming
                ? 'animate-pulse text-[var(--st-accent)]'
                : 'text-[var(--st-text-muted)]'
            }`}
            aria-hidden="true"
          />
          <span className="truncate">
            {isStreaming ? 'Thinking...' : 'Thought process'}
          </span>
          {durationLabel ? (
            <span className="shrink-0 rounded-[var(--st-radius-xs)] bg-[var(--st-bg-elevated)] px-1.5 py-0.5 font-[family-name:var(--st-font-mono)] text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
              {durationLabel}
            </span>
          ) : null}
          <ChevronDown
            className={`ml-auto h-3.5 w-3.5 shrink-0 text-[var(--st-text-muted)] transition-transform duration-[var(--st-duration-fast)] ease-[var(--st-ease-out)] ${
              expanded ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          aria-label="Copy reasoning"
          onClick={() => void handleCopy()}
          className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center gap-1 rounded-[var(--st-radius-sm)] px-2 py-1 text-[length:var(--st-text-xs)] text-[var(--st-text-muted)] transition-colors duration-[var(--st-duration-fast)] hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--st-status-success)]" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only text-[var(--st-status-success)]">
                Copied
              </span>
            </>
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      <div
        id={contentId}
        hidden={!expanded}
        className="border-t border-[var(--st-border-subtle)] px-3 py-2.5 text-[length:var(--st-text-sm)] leading-relaxed text-[var(--st-text-secondary)]"
      >
        {expanded ? (
          <div className="whitespace-pre-wrap break-words font-[family-name:var(--st-font-sans)]">
            {reasoning}
          </div>
        ) : null}
      </div>
    </div>
  );
}
