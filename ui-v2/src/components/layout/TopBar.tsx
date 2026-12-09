import { Menu, PanelRight, Search, Sparkles } from 'lucide-react';
import { useChatStore } from '../../stores/chatStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useUiStore } from '../../stores/uiStore';

/**
 * Top application bar displaying brand identity, active character/model status,
 * panel toggles, the global command palette trigger, and a return link to Classic UI.
 */
export function TopBar() {
  const leftOpen = useUiStore((state) => state.leftOpen);
  const rightOpen = useUiStore((state) => state.rightOpen);
  const toggleLeft = useUiStore((state) => state.toggleLeft);
  const toggleRight = useUiStore((state) => state.toggleRight);
  const setCommandPaletteOpen = useUiStore((state) => state.setCommandPaletteOpen);

  const activeCharacter = useChatStore((state) => state.activeCharacter);
  const chatStatus = useChatStore((state) => state.status);
  const mainApi = useSettingsStore((state) => state.mainApi);
  const activeModel = useSettingsStore((state) => state.activeModel);

  const modelLabel = activeModel || mainApi || 'Default API';
  const characterLabel = activeCharacter?.name ?? 'Workspace';

  return (
    <header
      className="st-glass-surface sticky top-0 z-[var(--st-z-sticky)] flex min-h-[var(--st-topbar-h)] w-full items-center justify-between gap-2 border-b border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] px-2 pt-[env(safe-area-inset-top)] pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.5rem,env(safe-area-inset-left))] sm:px-3"
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          aria-expanded={leftOpen}
          aria-label="Toggle left inspector"
          onClick={toggleLeft}
          className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[var(--st-radius-md)] border transition-colors duration-[var(--st-duration-fast)] md:min-h-[36px] md:min-w-[36px] ${
            leftOpen
              ? 'border-[var(--st-accent)] bg-[var(--st-bg-elevated)] text-[var(--st-text-primary)]'
              : 'border-transparent text-[var(--st-text-secondary)] hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]'
          }`}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--st-accent)]" aria-hidden="true" />
          <span className="text-[length:var(--st-text-sm)] font-semibold tracking-tight text-[var(--st-text-primary)]">
            SillyTavern
          </span>
          <span className="rounded-[var(--st-radius-xs)] border border-[var(--st-border-strong)] bg-[var(--st-bg-elevated)] px-1.5 py-0.5 text-[length:var(--st-text-xs)] font-mono font-medium text-[var(--st-accent)]">
            v2
          </span>
        </div>

        <div
          className="hidden min-w-0 items-center gap-1.5 rounded-full border border-[var(--st-border-subtle)] bg-[var(--st-bg-canvas)] px-2.5 py-1 text-[length:var(--st-text-xs)] sm:inline-flex"
          aria-label="Active character and model status"
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              chatStatus === 'streaming'
                ? 'bg-[var(--st-status-success)] animate-pulse'
                : chatStatus === 'error'
                  ? 'bg-[var(--st-status-danger)]'
                  : 'bg-[var(--st-accent)]'
            }`}
            aria-hidden="true"
          />
          <span className="max-w-[10rem] truncate font-medium text-[var(--st-text-primary)]">
            {characterLabel}
          </span>
          <span className="text-[var(--st-text-muted)]" aria-hidden="true">
            ·
          </span>
          <span className="max-w-[11rem] truncate font-mono text-[var(--st-text-secondary)]">
            {modelLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Open command palette (Ctrl+K or Cmd+K)"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--st-radius-md)] border border-[var(--st-border-strong)] bg-[var(--st-bg-canvas)] px-3 text-[length:var(--st-text-xs)] text-[var(--st-text-secondary)] transition-colors duration-[var(--st-duration-fast)] hover:border-[var(--st-accent)] hover:text-[var(--st-text-primary)] md:min-h-[36px]"
        >
          <Search className="h-4 w-4 shrink-0 text-[var(--st-text-muted)]" aria-hidden="true" />
          <span className="hidden sm:inline">Search commands, settings...</span>
          <span className="sm:hidden">Search</span>
          <kbd className="hidden rounded-[var(--st-radius-xs)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--st-text-muted)] md:inline-block">
            ⌘K
          </kbd>
        </button>

        <a
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-canvas)] px-2.5 text-[length:var(--st-text-xs)] font-medium text-[var(--st-text-secondary)] transition-colors duration-[var(--st-duration-fast)] hover:border-[var(--st-border-strong)] hover:text-[var(--st-text-primary)] md:min-h-[36px]"
        >
          Classic UI
        </a>

        <button
          type="button"
          aria-expanded={rightOpen}
          aria-label="Toggle right workspace"
          onClick={toggleRight}
          className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[var(--st-radius-md)] border transition-colors duration-[var(--st-duration-fast)] md:min-h-[36px] md:min-w-[36px] ${
            rightOpen
              ? 'border-[var(--st-accent)] bg-[var(--st-bg-elevated)] text-[var(--st-text-primary)]'
              : 'border-transparent text-[var(--st-text-secondary)] hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]'
          }`}
        >
          <PanelRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
