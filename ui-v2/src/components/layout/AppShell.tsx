import { useEffect, type ReactNode } from 'react';
import { useChatStore } from '../../stores/chatStore';
import { useUiStore } from '../../stores/uiStore';
import { CommandPalette } from '../command/CommandPalette';
import { Sheet } from '../primitives';
import { LeftInspector } from './LeftInspector';
import { NavigationRail } from './NavigationRail';
import { RightWorkspace } from './RightWorkspace';
import { TopBar } from './TopBar';

export interface AppShellProps {
  children?: ReactNode;
}

/**
 * Three-tier responsive CSS Grid application shell driven by `useUiStore.viewport`.
 * Docked sidebars push the center stage on desktop, while tablet and mobile use native `<dialog>` sheets.
 */
export function AppShell({ children }: AppShellProps) {
  const viewport = useUiStore((state) => state.viewport);
  const leftOpen = useUiStore((state) => state.leftOpen);
  const rightOpen = useUiStore((state) => state.rightOpen);
  const setLeftOpen = useUiStore((state) => state.setLeftOpen);
  const setRightOpen = useUiStore((state) => state.setRightOpen);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const uiState = useUiStore.getState();
      const chatState = useChatStore.getState();
      const isMod = event.metaKey || event.ctrlKey;

      if (isMod && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        uiState.setCommandPaletteOpen(!uiState.commandPaletteOpen);
        return;
      }

      if (isMod && !event.altKey && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        uiState.toggleLeft();
        return;
      }

      if (
        isMod &&
        !event.altKey &&
        (event.key === '/' || event.code === 'Slash')
      ) {
        event.preventDefault();
        uiState.toggleRight();
        return;
      }

      if (event.key === 'Escape') {
        const hasOpenDialog =
          typeof document !== 'undefined' &&
          document.querySelector('dialog[open]') !== null;

        if (
          !hasOpenDialog &&
          !uiState.commandPaletteOpen &&
          chatState.status === 'streaming'
        ) {
          event.preventDefault();
          chatState.stopStreaming();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const desktopColumns = [
    leftOpen ? 'var(--st-left-panel-w)' : null,
    'minmax(0, 1fr)',
    rightOpen ? 'var(--st-right-panel-w)' : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      data-viewport={viewport}
      className={`flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--st-bg-app)] text-[var(--st-text-primary)] ${
        viewport === 'mobile'
          ? 'pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]'
          : ''
      }`}
    >
      <a
        href="#st-chat-composer"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[var(--st-z-toast)] focus:rounded-[var(--st-radius-md)] focus:bg-[var(--st-accent)] focus:px-4 focus:py-2 focus:text-[length:var(--st-text-sm)] focus:font-medium focus:text-white"
      >
        Skip to chat input
      </a>

      <TopBar />

      {viewport === 'desktop' ? (
        <div className="grid min-h-0 flex-1 grid-cols-[auto_1fr]">
          <NavigationRail />

          <div
            className="grid min-h-0 min-w-0"
            style={{ gridTemplateColumns: desktopColumns }}
          >
            {leftOpen ? (
              <aside
                aria-label="Settings inspector"
                className="st-glass-surface min-h-0 overflow-hidden border-r border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)]"
              >
                <LeftInspector />
              </aside>
            ) : null}

            <main
              id="st-main-stage"
              className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[var(--st-bg-canvas)]"
            >
              {children}
            </main>

            {rightOpen ? (
              <aside
                aria-label="Workspace panel"
                className="st-glass-surface min-h-0 overflow-hidden border-l border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)]"
              >
                <RightWorkspace />
              </aside>
            ) : null}
          </div>
        </div>
      ) : null}

      {viewport === 'tablet' ? (
        <>
          <div className="grid min-h-0 flex-1 grid-cols-[auto_1fr]">
            <NavigationRail />

            <main
              id="st-main-stage"
              className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[var(--st-bg-canvas)]"
            >
              {children}
            </main>
          </div>

          <Sheet
            open={leftOpen}
            onClose={() => setLeftOpen(false)}
            side="left"
            title="Inspector"
          >
            <LeftInspector />
          </Sheet>

          <Sheet
            open={rightOpen}
            onClose={() => setRightOpen(false)}
            side="right"
            title="Workspace"
          >
            <RightWorkspace />
          </Sheet>
        </>
      ) : null}

      {viewport === 'mobile' ? (
        <>
          <main
            id="st-main-stage"
            className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--st-bg-canvas)]"
          >
            {children}
          </main>

          <Sheet
            open={leftOpen}
            onClose={() => setLeftOpen(false)}
            side="bottom"
            title="Inspector"
          >
            <LeftInspector />
          </Sheet>

          <Sheet
            open={rightOpen}
            onClose={() => setRightOpen(false)}
            side="right"
            title="Workspace"
          >
            <RightWorkspace />
          </Sheet>
        </>
      ) : null}

      <CommandPalette />
    </div>
  );
}
