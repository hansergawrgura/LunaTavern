/**
 * Backend settings, generation parameters, and SmartTheme extraction store.
 */

import { create } from 'zustand';
import { fetchSettings, fetchVersion, saveSettings } from '../api/endpoints';
import { applyThemePreset, applyTypographyAndWidth } from '../lib/themeAdapter';
import type { GenerationParams, ServerVersion } from '../types/api';
import type { SmartThemeSource } from '../types/theme';
import { useToastStore } from './toastStore';
import { useUiStore } from './uiStore';

export const DEFAULT_GENERATION_PARAMS: GenerationParams = {
  temperature: 1,
  topP: 1,
  maxContext: 8192,
  maxTokens: 1024,
  streaming: true,
  authorsNote: '',
  authorsNoteDepth: 4,
};

interface SettingsStoreState {
  loaded: boolean;
  rawSettings: Record<string, unknown>;
  serverVersion: ServerVersion | null;
  mainApi: string;
  activeModel: string;
  smartTheme: SmartThemeSource | null;
  generation: GenerationParams;
  loadInitialSettings: () => Promise<void>;
  updateGenerationParam: <K extends keyof GenerationParams>(
    key: K,
    value: GenerationParams[K],
  ) => void;
  resetGenerationParam: <K extends keyof GenerationParams>(key: K) => void;
}

const SAVE_DEBOUNCE_MS = 400;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function extractSmartThemeSource(
  powerUser: Record<string, unknown>,
): SmartThemeSource | null {
  const candidate: SmartThemeSource = {
    name: typeof powerUser.theme === 'string' ? powerUser.theme : undefined,
    main_text_color:
      typeof powerUser.main_text_color === 'string'
        ? powerUser.main_text_color
        : undefined,
    italics_text_color:
      typeof powerUser.italics_text_color === 'string'
        ? powerUser.italics_text_color
        : undefined,
    underline_text_color:
      typeof powerUser.underline_text_color === 'string'
        ? powerUser.underline_text_color
        : undefined,
    quote_text_color:
      typeof powerUser.quote_text_color === 'string'
        ? powerUser.quote_text_color
        : undefined,
    blur_tint_color:
      typeof powerUser.blur_tint_color === 'string'
        ? powerUser.blur_tint_color
        : undefined,
    chat_tint_color:
      typeof powerUser.chat_tint_color === 'string'
        ? powerUser.chat_tint_color
        : undefined,
    user_mes_blur_tint_color:
      typeof powerUser.user_mes_blur_tint_color === 'string'
        ? powerUser.user_mes_blur_tint_color
        : undefined,
    bot_mes_blur_tint_color:
      typeof powerUser.bot_mes_blur_tint_color === 'string'
        ? powerUser.bot_mes_blur_tint_color
        : undefined,
    border_color:
      typeof powerUser.border_color === 'string'
        ? powerUser.border_color
        : undefined,
    blur_strength:
      typeof powerUser.blur_strength === 'number'
        ? powerUser.blur_strength
        : undefined,
    font_scale:
      typeof powerUser.font_scale === 'number'
        ? powerUser.font_scale
        : undefined,
    reduced_motion:
      typeof powerUser.reduced_motion === 'boolean'
        ? powerUser.reduced_motion
        : undefined,
  };

  const hasAnyValue = Object.values(candidate).some((v) => v !== undefined);
  return hasAnyValue ? candidate : null;
}

function resolveActiveModel(
  settings: Record<string, unknown>,
  oaiSettings: Record<string, unknown>,
): string {
  const source = asString(oaiSettings.chat_completion_source, 'openai');
  const modelKeyBySource: Record<string, string> = {
    openai: 'openai_model',
    claude: 'claude_model',
    openrouter: 'openrouter_model',
    makersuite: 'google_model',
    vertexai: 'vertexai_model',
    mistralai: 'mistralai_model',
    deepseek: 'deepseek_model',
    custom: 'custom_model',
  };

  const primaryKey = modelKeyBySource[source] ?? 'openai_model';
  const candidates = [
    oaiSettings[primaryKey],
    oaiSettings.openai_model,
    oaiSettings.model,
    settings.model,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }
  return '';
}

function mergeGenerationIntoRawSettings(
  rawSettings: Record<string, unknown>,
  generation: GenerationParams,
): Record<string, unknown> {
  const existingOai = asRecord(rawSettings.oai_settings) ?? {};
  return {
    ...rawSettings,
    temp: generation.temperature,
    top_p: generation.topP,
    max_context: generation.maxContext,
    amount_gen: generation.maxTokens,
    streaming: generation.streaming,
    authors_note: generation.authorsNote,
    authors_note_depth: generation.authorsNoteDepth,
    oai_settings: {
      ...existingOai,
      temp_openai: generation.temperature,
      top_p_openai: generation.topP,
      openai_max_context: generation.maxContext,
      openai_max_tokens: generation.maxTokens,
      stream_openai: generation.streaming,
    },
  };
}

function scheduleSettingsSave(nextRawSettings: Record<string, unknown>): void {
  if (saveTimer) {
    clearTimeout(saveTimer);
  }
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void saveSettings(nextRawSettings).catch(() => {
      useToastStore.getState().pushToast({
        message: 'Failed to sync settings to server',
        variant: 'error',
      });
    });
  }, SAVE_DEBOUNCE_MS);
}

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  loaded: false,
  rawSettings: {},
  serverVersion: null,
  mainApi: 'openai',
  activeModel: '',
  smartTheme: null,
  generation: { ...DEFAULT_GENERATION_PARAMS },

  loadInitialSettings: async () => {
    const [settingsResult, versionResult] = await Promise.allSettled([
      fetchSettings(),
      fetchVersion(),
    ]);

    const serverVersion =
      versionResult.status === 'fulfilled' ? versionResult.value : null;

    if (settingsResult.status === 'rejected') {
      set({
        loaded: true,
        serverVersion,
      });
      useToastStore.getState().pushToast({
        message: 'Unable to load server settings; using defaults',
        variant: 'warning',
      });
      return;
    }

    const payload = settingsResult.value;
    const rawSettings = asRecord(payload.settings) ?? {};
    const powerUser =
      asRecord(payload.power_user) ?? asRecord(rawSettings.power_user) ?? {};
    const oaiSettings =
      asRecord(payload.oai_settings) ?? asRecord(rawSettings.oai_settings) ?? {};

    const smartTheme = extractSmartThemeSource(powerUser);
    const generation: GenerationParams = {
      temperature: asNumber(
        oaiSettings.temp_openai ?? rawSettings.temp,
        DEFAULT_GENERATION_PARAMS.temperature,
      ),
      topP: asNumber(
        oaiSettings.top_p_openai ?? rawSettings.top_p,
        DEFAULT_GENERATION_PARAMS.topP,
      ),
      maxContext: asNumber(
        oaiSettings.openai_max_context ?? rawSettings.max_context,
        DEFAULT_GENERATION_PARAMS.maxContext,
      ),
      maxTokens: asNumber(
        oaiSettings.openai_max_tokens ?? rawSettings.amount_gen,
        DEFAULT_GENERATION_PARAMS.maxTokens,
      ),
      streaming: asBoolean(
        oaiSettings.stream_openai ?? rawSettings.streaming,
        DEFAULT_GENERATION_PARAMS.streaming,
      ),
      authorsNote: asString(
        rawSettings.authors_note,
        DEFAULT_GENERATION_PARAMS.authorsNote,
      ),
      authorsNoteDepth: asNumber(
        rawSettings.authors_note_depth,
        DEFAULT_GENERATION_PARAMS.authorsNoteDepth,
      ),
    };

    const mainApi = asString(rawSettings.main_api, 'openai');
    const activeModel = resolveActiveModel(rawSettings, oaiSettings);

    set({
      loaded: true,
      rawSettings,
      serverVersion,
      mainApi,
      activeModel,
      smartTheme,
      generation,
    });

    const uiState = useUiStore.getState();
    if (typeof smartTheme?.font_scale === 'number') {
      uiState.setFontScale(smartTheme.font_scale);
    }
    if (typeof document !== 'undefined') {
      applyThemePreset(uiState.themePreset, smartTheme);
      applyTypographyAndWidth({
        fontScale:
          typeof smartTheme?.font_scale === 'number'
            ? smartTheme.font_scale
            : uiState.fontScale,
        readingWidth: uiState.readingWidth,
        chatStyle: uiState.chatStyle,
        reducedMotion: smartTheme?.reduced_motion,
      });
    }
  },

  updateGenerationParam: (key, value) => {
    const nextGeneration: GenerationParams = {
      ...get().generation,
      [key]: value,
    };
    const nextRawSettings = mergeGenerationIntoRawSettings(
      get().rawSettings,
      nextGeneration,
    );

    set({
      generation: nextGeneration,
      rawSettings: nextRawSettings,
    });

    scheduleSettingsSave(nextRawSettings);
  },

  resetGenerationParam: (key) => {
    const defaultValue = DEFAULT_GENERATION_PARAMS[key];
    get().updateGenerationParam(key, defaultValue);
    useToastStore.getState().pushToast({
      message: `Reset ${String(key)} to default`,
      variant: 'info',
      durationMs: 2200,
    });
  },
}));

// Re-apply loaded SmartTheme overrides whenever the user switches to smart-theme-sync.
useUiStore.subscribe((state, prevState) => {
  if (
    state.themePreset === 'smart-theme-sync' &&
    prevState.themePreset !== 'smart-theme-sync' &&
    typeof document !== 'undefined'
  ) {
    applyThemePreset('smart-theme-sync', useSettingsStore.getState().smartTheme);
  }
});
