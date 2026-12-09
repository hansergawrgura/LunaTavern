import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  ExternalLink,
  MessageSquare,
  Palette,
  PanelLeft,
  PanelRight,
  Search,
  Sliders,
  User,
} from 'lucide-react';
import { formatRelativeTime } from '../../lib/formatters';
import { SETTINGS_REGISTRY } from '../../lib/settingsRegistry';
import { useChatStore } from '../../stores/chatStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useUiStore } from '../../stores/uiStore';
import { Modal } from '../primitives';

type CommandGroup = 'Settings' | 'Characters' | 'Recent Chats' | 'Quick Actions';

interface CommandEntry {
  id: string;
  group: CommandGroup;
  title: string;
  subtitle?: string;
  searchText: string;
  onSelect: () => void;
}

const GROUP_ORDER: CommandGroup[] = [
  'Settings',
  'Characters',
  'Recent Chats',
  'Quick Actions',
];

function GroupIcon({ group }: { group: CommandGroup }) {
  switch (group) {
    case 'Settings':
      return <Sliders className="h-4 w-4 shrink-0 text-[var(--st-accent)]" aria-hidden="true" />;
    case 'Characters':
      return <User className="h-4 w-4 shrink-0 text-[var(--st-status-info)]" aria-hidden="true" />;
    case 'Recent Chats':
      return <MessageSquare className="h-4 w-4 shrink-0 text-[var(--st-status-success)]" aria-hidden="true" />;
    case 'Quick Actions':
      return <Palette className="h-4 w-4 shrink-0 text-[var(--st-status-warning)]" aria-hidden="true" />;
  }
}

/**
 * Global `Cmd/Ctrl+K` command palette filtering across settings, characters,
 * recent chats, and quick workspace actions with full keyboard navigation.
 */
export function CommandPalette() {
  const commandPaletteOpen = useUiStore((state) => state.commandPaletteOpen);
  const setCommandPaletteOpen = useUiStore(
    (state) => state.setCommandPaletteOpen,
  );
  const focusSettingControl = useUiStore((state) => state.focusSettingControl);
  const setThemePreset = useUiStore((state) => state.setThemePreset);
  const toggleLeft = useUiStore((state) => state.toggleLeft);
  const toggleRight = useUiStore((state) => state.toggleRight);

  const smartTheme = useSettingsStore((state) => state.smartTheme);

  const characters = useChatStore((state) => state.characters);
  const recentChats = useChatStore((state) => state.recentChats);
  const selectCharacter = useChatStore((state) => state.selectCharacter);
  const openChatFile = useChatStore((state) => state.openChatFile);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listboxId = useId();

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setActiveIndex(0);
      // Focus on the next tick after Modal calls showModal().
      queueMicrotask(() => {
        inputRef.current?.focus();
      });
    }
  }, [commandPaletteOpen]);

  const allEntries = useMemo<CommandEntry[]>(() => {
    const settingEntries: CommandEntry[] = SETTINGS_REGISTRY.map((item) => ({
      id: `setting:${item.id}`,
      group: 'Settings',
      title: item.label,
      subtitle: item.description,
      searchText: [
        item.label,
        item.description,
        item.category,
        ...item.keywords,
      ]
        .join(' ')
        .toLowerCase(),
      onSelect: () => {
        focusSettingControl(item.tab, item.id);
      },
    }));

    const characterEntries: CommandEntry[] = characters.map((character) => ({
      id: `character:${character.avatar}`,
      group: 'Characters',
      title: character.name,
      subtitle: character.tags?.slice(0, 3).join(', ') || 'Switch character',
      searchText: [
        character.name,
        character.description ?? '',
        ...(character.tags ?? []),
      ]
        .join(' ')
        .toLowerCase(),
      onSelect: () => {
        void selectCharacter(character);
        setCommandPaletteOpen(false);
      },
    }));

    const chatEntries: CommandEntry[] = recentChats.map((chat) => {
      const cleanName = chat.file_name.replace(/\.jsonl$/i, '');
      const timeLabel = formatRelativeTime(chat.last_mes);
      return {
        id: `chat:${chat.avatar ?? chat.group ?? 'unknown'}:${chat.file_name}`,
        group: 'Recent Chats',
        title: cleanName,
        subtitle: [timeLabel, chat.mes].filter(Boolean).join(' · '),
        searchText: [cleanName, chat.mes, chat.avatar ?? '', chat.group ?? '']
          .join(' ')
          .toLowerCase(),
        onSelect: () => {
          if (chat.avatar) {
            void openChatFile(chat.avatar, chat.file_name);
          }
          setCommandPaletteOpen(false);
        },
      };
    });

    const quickActionEntries: CommandEntry[] = [
      {
        id: 'action:theme-obsidian-dark',
        group: 'Quick Actions',
        title: 'Switch theme: Obsidian Dark',
        subtitle: 'Balanced dark slate workspace',
        searchText: 'theme obsidian dark appearance color',
        onSelect: () => {
          setThemePreset('obsidian-dark', smartTheme);
          setCommandPaletteOpen(false);
        },
      },
      {
        id: 'action:theme-alabaster-light',
        group: 'Quick Actions',
        title: 'Switch theme: Alabaster Light',
        subtitle: 'Crisp daytime light theme',
        searchText: 'theme alabaster light appearance color',
        onSelect: () => {
          setThemePreset('alabaster-light', smartTheme);
          setCommandPaletteOpen(false);
        },
      },
      {
        id: 'action:theme-midnight-oled',
        group: 'Quick Actions',
        title: 'Switch theme: Midnight OLED',
        subtitle: 'True black high-contrast theme',
        searchText: 'theme midnight oled black appearance color',
        onSelect: () => {
          setThemePreset('midnight-oled', smartTheme);
          setCommandPaletteOpen(false);
        },
      },
      {
        id: 'action:theme-tavern-glass',
        group: 'Quick Actions',
        title: 'Switch theme: Tavern Glass',
        subtitle: 'Translucent backdrop-blur theme',
        searchText: 'theme tavern glass blur appearance color',
        onSelect: () => {
          setThemePreset('tavern-glass', smartTheme);
          setCommandPaletteOpen(false);
        },
      },
      {
        id: 'action:toggle-left',
        group: 'Quick Actions',
        title: 'Toggle Left Inspector',
        subtitle: 'Shortcut: Cmd/Ctrl+B',
        searchText: 'toggle left inspector panel settings generation appearance',
        onSelect: () => {
          toggleLeft();
          setCommandPaletteOpen(false);
        },
      },
      {
        id: 'action:toggle-right',
        group: 'Quick Actions',
        title: 'Toggle Right Workspace',
        subtitle: 'Shortcut: Cmd/Ctrl+/',
        searchText: 'toggle right workspace panel characters chats',
        onSelect: () => {
          toggleRight();
          setCommandPaletteOpen(false);
        },
      },
      {
        id: 'action:classic-ui',
        group: 'Quick Actions',
        title: 'Open Classic UI (/)',
        subtitle: 'Switch back to legacy SillyTavern interface',
        searchText: 'classic ui legacy return /',
        onSelect: () => {
          setCommandPaletteOpen(false);
          if (typeof window !== 'undefined') {
            window.location.assign('/');
          }
        },
      },
    ];

    return [
      ...settingEntries,
      ...characterEntries,
      ...chatEntries,
      ...quickActionEntries,
    ];
  }, [
    characters,
    recentChats,
    smartTheme,
    focusSettingControl,
    selectCharacter,
    openChatFile,
    setThemePreset,
    toggleLeft,
    toggleRight,
    setCommandPaletteOpen,
  ]);

  const filteredEntries = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) {
      return allEntries;
    }
    return allEntries.filter((entry) =>
      tokens.every((token) => entry.searchText.includes(token)),
    );
  }, [allEntries, query]);

  const clampedActiveIndex =
    filteredEntries.length === 0
      ? -1
      : Math.min(activeIndex, filteredEntries.length - 1);

  useEffect(() => {
    if (clampedActiveIndex < 0) {
      return;
    }
    const activeButton = optionRefs.current[clampedActiveIndex];
    if (activeButton && typeof activeButton.scrollIntoView === 'function') {
      activeButton.scrollIntoView({ block: 'nearest' });
    }
  }, [clampedActiveIndex]);

  const groupedEntries = useMemo(() => {
    const groups = new Map<
      CommandGroup,
      Array<{ entry: CommandEntry; flatIndex: number }>
    >();
    filteredEntries.forEach((entry, flatIndex) => {
      const list = groups.get(entry.group);
      if (list) {
        list.push({ entry, flatIndex });
      } else {
        groups.set(entry.group, [{ entry, flatIndex }]);
      }
    });
    return GROUP_ORDER.filter((group) => groups.has(group)).map((group) => ({
      group,
      items: groups.get(group) ?? [],
    }));
  }, [filteredEntries]);

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (filteredEntries.length === 0) {
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredEntries.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + filteredEntries.length) % filteredEntries.length,
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = filteredEntries[clampedActiveIndex];
      chosen?.onSelect();
    }
  };

  const renderActionTrailIcon = (entry: CommandEntry) => {
    if (entry.id === 'action:toggle-left') {
      return <PanelLeft className="h-3.5 w-3.5 shrink-0 text-[var(--st-text-muted)]" aria-hidden="true" />;
    }
    if (entry.id === 'action:toggle-right') {
      return <PanelRight className="h-3.5 w-3.5 shrink-0 text-[var(--st-text-muted)]" aria-hidden="true" />;
    }
    if (entry.id === 'action:classic-ui') {
      return <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--st-text-muted)]" aria-hidden="true" />;
    }
    return null;
  };

  optionRefs.current = [];

  const activeEntryId =
    clampedActiveIndex >= 0
      ? `cmd-option-${filteredEntries[clampedActiveIndex]?.id}`
      : undefined;

  return (
    <Modal
      open={commandPaletteOpen}
      onClose={() => setCommandPaletteOpen(false)}
      title="Command Palette"
      description="Jump to settings, characters, recent chats, or quick actions."
      size="lg"
    >
      <div className="space-y-3">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--st-text-muted)]"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            aria-label="Search commands, settings, characters, and chats"
            aria-controls={listboxId}
            aria-activedescendant={activeEntryId}
            placeholder="Type a setting, character name, chat, or action..."
            className="min-h-[44px] w-full rounded-[var(--st-radius-md)] border border-[var(--st-border-strong)] bg-[var(--st-bg-canvas)] py-2 pr-3 pl-9 text-[length:var(--st-text-sm)] text-[var(--st-text-primary)] placeholder:text-[var(--st-text-muted)]"
          />
        </div>

        <div
          id={listboxId}
          role="listbox"
          aria-label="Command palette results"
          className="max-h-[min(24rem,55dvh)] space-y-3 overflow-y-auto pr-1"
        >
          {filteredEntries.length === 0 ? (
            <p className="py-8 text-center text-[length:var(--st-text-sm)] text-[var(--st-text-muted)]">
              No matching commands, settings, characters, or chats.
            </p>
          ) : (
            groupedEntries.map(({ group, items }) => (
              <div key={group} className="space-y-1">
                <div className="px-2 text-[length:var(--st-text-xs)] font-semibold uppercase tracking-wide text-[var(--st-text-muted)]">
                  {group}
                </div>
                {items.map(({ entry, flatIndex }) => {
                  const isActive = flatIndex === clampedActiveIndex;
                  return (
                    <button
                      key={entry.id}
                      id={`cmd-option-${entry.id}`}
                      ref={(el) => {
                        optionRefs.current[flatIndex] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(flatIndex)}
                      onClick={() => entry.onSelect()}
                      className={`flex min-h-[44px] w-full items-center gap-3 rounded-[var(--st-radius-md)] border px-3 py-2 text-left transition-colors duration-[var(--st-duration-fast)] ${
                        isActive
                          ? 'border-[var(--st-accent)] bg-[var(--st-bg-panel)] text-[var(--st-text-primary)]'
                          : 'border-transparent text-[var(--st-text-secondary)] hover:bg-[var(--st-bg-panel)] hover:text-[var(--st-text-primary)]'
                      }`}
                    >
                      <GroupIcon group={entry.group} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[length:var(--st-text-sm)] font-medium text-[var(--st-text-primary)]">
                          {entry.title}
                        </div>
                        {entry.subtitle ? (
                          <div className="truncate text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
                            {entry.subtitle}
                          </div>
                        ) : null}
                      </div>
                      {renderActionTrailIcon(entry)}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
