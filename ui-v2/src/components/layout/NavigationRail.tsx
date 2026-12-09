import { Palette, Search, Sliders, Users } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';

/**
 * Compact vertical navigation rail displayed on desktop and tablet viewports.
 */
export function NavigationRail() {
  const leftOpen = useUiStore((state) => state.leftOpen);
  const leftTab = useUiStore((state) => state.leftTab);
  const rightOpen = useUiStore((state) => state.rightOpen);
  const commandPaletteOpen = useUiStore((state) => state.commandPaletteOpen);
  const openLeftTab = useUiStore((state) => state.openLeftTab);
  const toggleLeft = useUiStore((state) => state.toggleLeft);
  const toggleRight = useUiStore((state) => state.toggleRight);
  const setCommandPaletteOpen = useUiStore((state) => state.setCommandPaletteOpen);

  const isGenerationActive = leftOpen && leftTab === 'generation';
  const isAppearanceActive = leftOpen && leftTab === 'appearance';

  const handleGenerationClick = () => {
    if (isGenerationActive) {
      toggleLeft();
    } else {
      openLeftTab('generation');
    }
  };

  const handleAppearanceClick = () => {
    if (isAppearanceActive) {
      toggleLeft();
    } else {
      openLeftTab('appearance');
    }
  };

  const railButtonClass = (active: boolean) =>
    `inline-flex h-11 w-11 items-center justify-center rounded-[var(--st-radius-md)] border transition-colors duration-[var(--st-duration-fast)] ${
      active
        ? 'border-[var(--st-accent)] bg-[var(--st-bg-elevated)] text-[var(--st-accent)]'
        : 'border-transparent text-[var(--st-text-secondary)] hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]'
    }`;

  return (
    <nav
      aria-label="Primary workspace navigation"
      className="flex w-[var(--st-rail-w)] shrink-0 flex-col items-center gap-2 border-r border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] py-3"
    >
      <button
        type="button"
        aria-pressed={isGenerationActive}
        aria-label="Generation settings"
        title="Generation settings"
        onClick={handleGenerationClick}
        className={railButtonClass(isGenerationActive)}
      >
        <Sliders className="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-pressed={isAppearanceActive}
        aria-label="Appearance and theme"
        title="Appearance and theme"
        onClick={handleAppearanceClick}
        className={railButtonClass(isAppearanceActive)}
      >
        <Palette className="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-pressed={rightOpen}
        aria-label="Characters and chats"
        title="Characters and chats"
        onClick={toggleRight}
        className={railButtonClass(rightOpen)}
      >
        <Users className="h-5 w-5" aria-hidden="true" />
      </button>

      <div className="mt-auto">
        <button
          type="button"
          aria-pressed={commandPaletteOpen}
          aria-label="Command palette"
          title="Command palette (Cmd/Ctrl+K)"
          onClick={() => setCommandPaletteOpen(!commandPaletteOpen)}
          className={railButtonClass(commandPaletteOpen)}
        >
          <Search className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
