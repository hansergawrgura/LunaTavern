import { useEffect, useId, useRef, useState } from 'react';
import { SETTINGS_REGISTRY } from '../../lib/settingsRegistry';
import {
  DEFAULT_GENERATION_PARAMS,
  useSettingsStore,
} from '../../stores/settingsStore';
import { useUiStore } from '../../stores/uiStore';
import type {
  ChatStyleMode,
  ReadingWidthMode,
  ThemePresetId,
} from '../../types/theme';
import {
  CollapsibleSection,
  SegmentedControl,
  SliderField,
  SwitchField,
} from '../primitives';

const REGISTRY_BY_ID = Object.fromEntries(
  SETTINGS_REGISTRY.map((item) => [item.id, item]),
);

const THEME_OPTIONS: Array<{ value: ThemePresetId; label: string }> = [
  { value: 'obsidian-dark', label: 'Obsidian Dark' },
  { value: 'alabaster-light', label: 'Alabaster Light' },
  { value: 'midnight-oled', label: 'Midnight OLED' },
  { value: 'tavern-glass', label: 'Tavern Glass' },
  { value: 'smart-theme-sync', label: 'SmartTheme Sync' },
];

const CHAT_STYLE_OPTIONS: Array<{ value: ChatStyleMode; label: string }> = [
  { value: 'cards', label: 'Cards' },
  { value: 'document', label: 'Document' },
  { value: 'compact', label: 'Compact' },
];

const READING_WIDTH_OPTIONS: Array<{ value: ReadingWidthMode; label: string }> = [
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'wide', label: 'Wide' },
];

const SAMPLING_IDS = new Set([
  'setting-temperature',
  'setting-top-p',
  'setting-max-context',
  'setting-max-tokens',
  'setting-streaming',
]);

const AUTHORS_NOTE_IDS = new Set([
  'setting-authors-note',
  'setting-authors-note-depth',
]);

const THEME_IDS = new Set(['setting-theme-preset']);
const TYPOGRAPHY_IDS = new Set([
  'setting-chat-style',
  'setting-reading-width',
  'setting-font-scale',
]);

function escapeSelectorValue(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/([^\w-])/g, '\\$1');
}

/**
 * Left inspector panel containing Generation sampling controls and Appearance/Theme settings.
 */
export function LeftInspector() {
  const leftTab = useUiStore((state) => state.leftTab);
  const openLeftTab = useUiStore((state) => state.openLeftTab);
  const highlightedControlId = useUiStore((state) => state.highlightedControlId);
  const clearHighlightedControl = useUiStore(
    (state) => state.clearHighlightedControl,
  );
  const themePreset = useUiStore((state) => state.themePreset);
  const chatStyle = useUiStore((state) => state.chatStyle);
  const readingWidth = useUiStore((state) => state.readingWidth);
  const fontScale = useUiStore((state) => state.fontScale);
  const setThemePreset = useUiStore((state) => state.setThemePreset);
  const setChatStyle = useUiStore((state) => state.setChatStyle);
  const setReadingWidth = useUiStore((state) => state.setReadingWidth);
  const setFontScale = useUiStore((state) => state.setFontScale);

  const generation = useSettingsStore((state) => state.generation);
  const smartTheme = useSettingsStore((state) => state.smartTheme);
  const updateGenerationParam = useSettingsStore(
    (state) => state.updateGenerationParam,
  );
  const resetGenerationParam = useSettingsStore(
    (state) => state.resetGenerationParam,
  );

  const [samplingOpen, setSamplingOpen] = useState(true);
  const [authorsNoteOpen, setAuthorsNoteOpen] = useState(true);
  const [themeOpen, setThemeOpen] = useState(true);
  const [typographyOpen, setTypographyOpen] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const generationTabId = useId();
  const appearanceTabId = useId();
  const generationPanelId = useId();
  const appearancePanelId = useId();

  // Ensure the collapsible section containing a highlighted setting is open.
  useEffect(() => {
    if (!highlightedControlId) {
      return;
    }
    if (SAMPLING_IDS.has(highlightedControlId)) {
      setSamplingOpen(true);
    } else if (AUTHORS_NOTE_IDS.has(highlightedControlId)) {
      setAuthorsNoteOpen(true);
    } else if (THEME_IDS.has(highlightedControlId)) {
      setThemeOpen(true);
    } else if (TYPOGRAPHY_IDS.has(highlightedControlId)) {
      setTypographyOpen(true);
    }
  }, [highlightedControlId]);

  // Smoothly scroll the highlighted setting into view and auto-clear after ~2.2s.
  useEffect(() => {
    if (!highlightedControlId) {
      return;
    }

    const escaped = escapeSelectorValue(highlightedControlId);
    const root = containerRef.current ?? document;
    const target =
      root.querySelector<HTMLElement>(`[data-setting-id="${escaped}"]`) ??
      root.querySelector<HTMLElement>(`#${escaped}`);

    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const timer = window.setTimeout(() => {
      clearHighlightedControl();
    }, 2200);

    return () => {
      window.clearTimeout(timer);
    };
  }, [highlightedControlId, leftTab, clearHighlightedControl]);

  const isHighlighted = (id: string) => highlightedControlId === id;

  return (
    <div ref={containerRef} className="flex h-full min-h-0 flex-col">
      <div
        role="tablist"
        aria-label="Inspector sections"
        className="grid grid-cols-2 gap-1 border-b border-[var(--st-border-subtle)] p-2"
      >
        <button
          id={generationTabId}
          type="button"
          role="tab"
          aria-selected={leftTab === 'generation'}
          aria-controls={generationPanelId}
          onClick={() => openLeftTab('generation')}
          className={`min-h-[44px] rounded-[var(--st-radius-sm)] px-3 py-2 text-[length:var(--st-text-sm)] font-medium transition-colors duration-[var(--st-duration-fast)] ${
            leftTab === 'generation'
              ? 'bg-[var(--st-accent)] text-white'
              : 'text-[var(--st-text-secondary)] hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]'
          }`}
        >
          Generation
        </button>
        <button
          id={appearanceTabId}
          type="button"
          role="tab"
          aria-selected={leftTab === 'appearance'}
          aria-controls={appearancePanelId}
          onClick={() => openLeftTab('appearance')}
          className={`min-h-[44px] rounded-[var(--st-radius-sm)] px-3 py-2 text-[length:var(--st-text-sm)] font-medium transition-colors duration-[var(--st-duration-fast)] ${
            leftTab === 'appearance'
              ? 'bg-[var(--st-accent)] text-white'
              : 'text-[var(--st-text-secondary)] hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]'
          }`}
        >
          Appearance
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {leftTab === 'generation' ? (
          <div
            id={generationPanelId}
            role="tabpanel"
            aria-labelledby={generationTabId}
            className="space-y-3"
          >
            <CollapsibleSection
              id="section-sampling"
              title="Sampling & Context"
              open={samplingOpen}
              onOpenChange={setSamplingOpen}
            >
              <div className="space-y-3">
                <SliderField
                  id="setting-temperature"
                  label={REGISTRY_BY_ID['setting-temperature']?.label ?? 'Temperature'}
                  description={REGISTRY_BY_ID['setting-temperature']?.description}
                  value={generation.temperature}
                  min={0}
                  max={2}
                  step={0.05}
                  defaultValue={DEFAULT_GENERATION_PARAMS.temperature}
                  highlighted={isHighlighted('setting-temperature')}
                  onChange={(value) => updateGenerationParam('temperature', value)}
                  onReset={() => resetGenerationParam('temperature')}
                />

                <SliderField
                  id="setting-top-p"
                  label={REGISTRY_BY_ID['setting-top-p']?.label ?? 'Top-P (Nucleus Sampling)'}
                  description={REGISTRY_BY_ID['setting-top-p']?.description}
                  value={generation.topP}
                  min={0}
                  max={1}
                  step={0.05}
                  defaultValue={DEFAULT_GENERATION_PARAMS.topP}
                  highlighted={isHighlighted('setting-top-p')}
                  onChange={(value) => updateGenerationParam('topP', value)}
                  onReset={() => resetGenerationParam('topP')}
                />

                <SliderField
                  id="setting-max-context"
                  label={REGISTRY_BY_ID['setting-max-context']?.label ?? 'Context Window (Tokens)'}
                  description={REGISTRY_BY_ID['setting-max-context']?.description}
                  value={generation.maxContext}
                  min={512}
                  max={131072}
                  step={256}
                  unit="tok"
                  defaultValue={DEFAULT_GENERATION_PARAMS.maxContext}
                  highlighted={isHighlighted('setting-max-context')}
                  onChange={(value) => updateGenerationParam('maxContext', value)}
                  onReset={() => resetGenerationParam('maxContext')}
                />

                <SliderField
                  id="setting-max-tokens"
                  label={REGISTRY_BY_ID['setting-max-tokens']?.label ?? 'Max Response Length'}
                  description={REGISTRY_BY_ID['setting-max-tokens']?.description}
                  value={generation.maxTokens}
                  min={64}
                  max={16384}
                  step={64}
                  unit="tok"
                  defaultValue={DEFAULT_GENERATION_PARAMS.maxTokens}
                  highlighted={isHighlighted('setting-max-tokens')}
                  onChange={(value) => updateGenerationParam('maxTokens', value)}
                  onReset={() => resetGenerationParam('maxTokens')}
                />

                <SwitchField
                  id="setting-streaming"
                  label={REGISTRY_BY_ID['setting-streaming']?.label ?? 'Stream Responses'}
                  description={REGISTRY_BY_ID['setting-streaming']?.description}
                  checked={generation.streaming}
                  highlighted={isHighlighted('setting-streaming')}
                  onChange={(checked) => updateGenerationParam('streaming', checked)}
                />
              </div>
            </CollapsibleSection>

            <CollapsibleSection
              id="section-authors-note"
              title="Author's Note"
              open={authorsNoteOpen}
              onOpenChange={setAuthorsNoteOpen}
            >
              <div className="space-y-3">
                <div
                  data-setting-id="setting-authors-note"
                  className={`rounded-[var(--st-radius-md)] border p-3 transition-shadow duration-[var(--st-duration-fast)] ${
                    isHighlighted('setting-authors-note')
                      ? 'border-[var(--st-accent)] bg-[var(--st-bg-elevated)] ring-2 ring-[var(--st-accent)]'
                      : 'border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)]'
                  }`}
                >
                  <label
                    htmlFor="setting-authors-note"
                    className="block text-[length:var(--st-text-sm)] font-medium text-[var(--st-text-primary)]"
                  >
                    {REGISTRY_BY_ID['setting-authors-note']?.label ?? "Author's Note"}
                  </label>
                  {REGISTRY_BY_ID['setting-authors-note']?.description ? (
                    <p className="mt-1 text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
                      {REGISTRY_BY_ID['setting-authors-note'].description}
                    </p>
                  ) : null}
                  <textarea
                    id="setting-authors-note"
                    rows={4}
                    value={generation.authorsNote}
                    onChange={(event) =>
                      updateGenerationParam('authorsNote', event.target.value)
                    }
                    placeholder="Add steering instructions injected near recent messages..."
                    className="mt-2 w-full resize-y rounded-[var(--st-radius-sm)] border border-[var(--st-border-strong)] bg-[var(--st-bg-canvas)] px-2.5 py-2 text-[length:var(--st-text-sm)] text-[var(--st-text-primary)] placeholder:text-[var(--st-text-muted)]"
                  />
                </div>

                <SliderField
                  id="setting-authors-note-depth"
                  label={REGISTRY_BY_ID['setting-authors-note-depth']?.label ?? "Author's Note Depth"}
                  description={REGISTRY_BY_ID['setting-authors-note-depth']?.description}
                  value={generation.authorsNoteDepth}
                  min={0}
                  max={24}
                  step={1}
                  unit="msgs"
                  defaultValue={DEFAULT_GENERATION_PARAMS.authorsNoteDepth}
                  highlighted={isHighlighted('setting-authors-note-depth')}
                  onChange={(value) =>
                    updateGenerationParam('authorsNoteDepth', value)
                  }
                  onReset={() => resetGenerationParam('authorsNoteDepth')}
                />
              </div>
            </CollapsibleSection>
          </div>
        ) : (
          <div
            id={appearancePanelId}
            role="tabpanel"
            aria-labelledby={appearanceTabId}
            className="space-y-3"
          >
            <CollapsibleSection
              id="section-theme"
              title="Theme & Surface"
              open={themeOpen}
              onOpenChange={setThemeOpen}
            >
              <SegmentedControl<ThemePresetId>
                id="setting-theme-preset"
                label={REGISTRY_BY_ID['setting-theme-preset']?.label ?? 'Theme Preset'}
                value={themePreset}
                options={THEME_OPTIONS}
                highlighted={isHighlighted('setting-theme-preset')}
                onChange={(preset) => setThemePreset(preset, smartTheme)}
              />
            </CollapsibleSection>

            <CollapsibleSection
              id="section-typography"
              title="Typography & Layout"
              open={typographyOpen}
              onOpenChange={setTypographyOpen}
            >
              <div className="space-y-3">
                <SegmentedControl<ChatStyleMode>
                  id="setting-chat-style"
                  label={REGISTRY_BY_ID['setting-chat-style']?.label ?? 'Chat Message Style'}
                  value={chatStyle}
                  options={CHAT_STYLE_OPTIONS}
                  highlighted={isHighlighted('setting-chat-style')}
                  onChange={setChatStyle}
                />

                <SegmentedControl<ReadingWidthMode>
                  id="setting-reading-width"
                  label={REGISTRY_BY_ID['setting-reading-width']?.label ?? 'Reading Width'}
                  value={readingWidth}
                  options={READING_WIDTH_OPTIONS}
                  highlighted={isHighlighted('setting-reading-width')}
                  onChange={setReadingWidth}
                />

                <SliderField
                  id="setting-font-scale"
                  label={REGISTRY_BY_ID['setting-font-scale']?.label ?? 'Font Scale'}
                  description={REGISTRY_BY_ID['setting-font-scale']?.description}
                  value={fontScale}
                  min={0.75}
                  max={1.5}
                  step={0.05}
                  unit="×"
                  defaultValue={1}
                  highlighted={isHighlighted('setting-font-scale')}
                  onChange={setFontScale}
                  onReset={() => setFontScale(1)}
                />
              </div>
            </CollapsibleSection>
          </div>
        )}
      </div>
    </div>
  );
}
