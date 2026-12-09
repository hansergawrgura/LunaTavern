import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  ArrowUp,
  MessageSquarePlus,
  Play,
  Plus,
  Square,
  UserCheck,
} from 'lucide-react';
import { estimateTokenCount } from '../../lib/formatters';
import { useChatStore } from '../../stores/chatStore';

const MAX_TEXTAREA_HEIGHT_PX = 200;

/**
 * Floating chat composer island with IME-safe submission, auto-growing textarea,
 * quick-action tools popover, live token counter, and keyboard-focusable Stop button.
 */
export function ChatComposer() {
  const activeCharacter = useChatStore((state) => state.activeCharacter);
  const messages = useChatStore((state) => state.messages);
  const status = useChatStore((state) => state.status);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const continueGeneration = useChatStore((state) => state.continueGeneration);
  const impersonateUser = useChatStore((state) => state.impersonateUser);
  const startNewChat = useChatStore((state) => state.startNewChat);
  const stopStreaming = useChatStore((state) => state.stopStreaming);

  const [draft, setDraft] = useState('');
  const [toolsOpen, setToolsOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const popoverContainerRef = useRef<HTMLDivElement>(null);

  const isStreaming = status === 'streaming';
  const hasCharacter = activeCharacter !== null;
  const canSend = hasCharacter && !isStreaming && draft.trim().length > 0;

  const tokenCount = useMemo(() => estimateTokenCount(draft), [draft]);

  // Adjust textarea height organically as draft grows or clears.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }
    textarea.style.height = 'auto';
    const nextHeight = Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT_PX);
    textarea.style.height = `${nextHeight}px`;
  }, [draft]);

  // Dismiss tools popover on outside pointer interaction or Escape.
  useEffect(() => {
    if (!toolsOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (
        popoverContainerRef.current &&
        !popoverContainerRef.current.contains(event.target as Node)
      ) {
        setToolsOpen(false);
      }
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setToolsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [toolsOpen]);

  const handleSend = () => {
    if (!canSend) {
      return;
    }
    const contentToSend = draft;
    setDraft('');
    void sendMessage(contentToSend);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Never submit while an IME composition session is active.
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
      return;
    }

    if (event.key === 'Escape' && isStreaming) {
      event.preventDefault();
      stopStreaming();
    }
  };

  const handleContinue = () => {
    setToolsOpen(false);
    void continueGeneration();
  };

  const handleImpersonate = () => {
    setToolsOpen(false);
    void impersonateUser();
  };

  const handleNewChat = () => {
    setToolsOpen(false);
    void startNewChat();
  };

  return (
    <div
      id="st-chat-composer"
      className="mx-auto mb-[max(0.75rem,env(safe-area-inset-bottom))] w-full max-w-[var(--st-chat-max-w)] shrink-0 px-3 pt-2 sm:px-6"
    >
      <div className="rounded-[var(--st-radius-xl)] border border-[var(--st-border-strong)] bg-[var(--st-bg-panel)] p-2 shadow-lg">
        <label htmlFor="st-composer-input" className="sr-only">
          Message input
        </label>
        <textarea
          ref={textareaRef}
          id="st-composer-input"
          rows={1}
          value={draft}
          disabled={!hasCharacter}
          placeholder={
            activeCharacter
              ? `Message ${activeCharacter.name}...`
              : 'Select a character to start chatting...'
          }
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          className="max-h-[200px] min-h-[44px] w-full resize-none bg-transparent px-3 py-2 text-[length:var(--st-text-base)] leading-relaxed text-[var(--st-text-primary)] placeholder:text-[var(--st-text-muted)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />

        <div className="mt-1 flex items-center justify-between gap-2 px-1">
          <div ref={popoverContainerRef} className="relative flex items-center">
            <button
              id="st-composer-tools-trigger"
              type="button"
              aria-label="Chat actions"
              aria-expanded={toolsOpen}
              aria-controls="st-composer-tools-menu"
              aria-haspopup="menu"
              disabled={!hasCharacter}
              onClick={() => setToolsOpen((prev) => !prev)}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-[var(--st-border-subtle)] bg-[var(--st-bg-elevated)] text-[var(--st-text-secondary)] transition-colors duration-[var(--st-duration-fast)] hover:border-[var(--st-border-strong)] hover:text-[var(--st-text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus
                className={`h-4 w-4 transition-transform duration-[var(--st-duration-fast)] ${
                  toolsOpen ? 'rotate-45' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {toolsOpen ? (
              <div
                id="st-composer-tools-menu"
                role="menu"
                className="absolute bottom-full left-0 z-[var(--st-z-popover)] mb-2 w-52 rounded-[var(--st-radius-md)] border border-[var(--st-border-strong)] bg-[var(--st-bg-elevated)] p-1.5 shadow-xl"
              >
                <button
                  id="st-action-continue"
                  type="button"
                  role="menuitem"
                  disabled={!hasCharacter || messages.length === 0 || isStreaming}
                  onClick={handleContinue}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-[var(--st-radius-sm)] px-3 py-1.5 text-left text-[length:var(--st-text-sm)] text-[var(--st-text-primary)] transition-colors hover:bg-[var(--st-bg-panel)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Play className="h-4 w-4 shrink-0 text-[var(--st-text-secondary)]" aria-hidden="true" />
                  <span>Continue</span>
                </button>
                <button
                  id="st-action-impersonate"
                  type="button"
                  role="menuitem"
                  disabled={!hasCharacter || isStreaming}
                  onClick={handleImpersonate}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-[var(--st-radius-sm)] px-3 py-1.5 text-left text-[length:var(--st-text-sm)] text-[var(--st-text-primary)] transition-colors hover:bg-[var(--st-bg-panel)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <UserCheck className="h-4 w-4 shrink-0 text-[var(--st-text-secondary)]" aria-hidden="true" />
                  <span>Impersonate</span>
                </button>
                <button
                  id="st-action-new-chat"
                  type="button"
                  role="menuitem"
                  disabled={!hasCharacter || isStreaming}
                  onClick={handleNewChat}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-[var(--st-radius-sm)] px-3 py-1.5 text-left text-[length:var(--st-text-sm)] text-[var(--st-text-primary)] transition-colors hover:bg-[var(--st-bg-panel)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <MessageSquarePlus className="h-4 w-4 shrink-0 text-[var(--st-text-secondary)]" aria-hidden="true" />
                  <span>New Chat</span>
                </button>
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className="font-[family-name:var(--st-font-mono)] text-[length:var(--st-text-xs)] tabular-nums text-[var(--st-text-muted)]"
              aria-live="polite"
            >
              {tokenCount} tok
            </span>

            {isStreaming ? (
              <button
                id="st-composer-stop"
                type="button"
                aria-label="Stop generation"
                onClick={stopStreaming}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--st-status-danger)] px-3.5 py-1.5 text-[length:var(--st-text-sm)] font-medium text-white transition-opacity duration-[var(--st-duration-fast)] hover:opacity-90"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                id="st-composer-send"
                type="button"
                aria-label="Send message"
                disabled={!canSend}
                onClick={handleSend}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full bg-[var(--st-accent)] px-3 py-1.5 text-white transition-colors duration-[var(--st-duration-fast)] hover:bg-[var(--st-accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
