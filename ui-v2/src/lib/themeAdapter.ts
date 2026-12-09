import type {
  ChatStyleMode,
  ReadingWidthMode,
  SmartThemeSource,
  ThemePresetId,
  ThemePresetMeta,
} from '../types/theme';

/**
 * Built-in theme presets matching the three-tier Design Tokens contract.
 */
export const THEME_PRESETS: Record<
  Exclude<ThemePresetId, 'smart-theme-sync'>,
  ThemePresetMeta
> = {
  'obsidian-dark': {
    id: 'obsidian-dark',
    label: 'Obsidian Dark',
    description: 'Balanced dark slate workspace optimized for long reading.',
    colorScheme: 'dark',
    tokens: {
      '--st-bg-app': '#0c0e13',
      '--st-bg-canvas': '#12151c',
      '--st-bg-panel': '#171b24',
      '--st-bg-elevated': '#1f2532',
      '--st-bg-user-msg': '#1c2436',
      '--st-bg-bot-msg': '#171b24',
      '--st-text-primary': '#eef1f7',
      '--st-text-secondary': '#b4bece',
      '--st-text-muted': '#7c879b',
      '--st-text-em': '#c9d4e8',
      '--st-text-quote': '#e2b872',
      '--st-border-subtle': 'rgba(255, 255, 255, 0.08)',
      '--st-border-strong': 'rgba(255, 255, 255, 0.18)',
      '--st-accent': '#638cff',
      '--st-accent-hover': '#7ca0ff',
      '--st-status-success': '#34d399',
      '--st-status-warning': '#fbbf24',
      '--st-status-danger': '#f87171',
      '--st-status-info': '#60a5fa',
      '--st-surface-blur': '0px',
    },
  },
  'alabaster-light': {
    id: 'alabaster-light',
    label: 'Alabaster Light',
    description: 'Crisp daytime light surface with soft paper contrast.',
    colorScheme: 'light',
    tokens: {
      '--st-bg-app': '#f3f5f8',
      '--st-bg-canvas': '#fafbfd',
      '--st-bg-panel': '#ffffff',
      '--st-bg-elevated': '#ffffff',
      '--st-bg-user-msg': '#e8effc',
      '--st-bg-bot-msg': '#f4f6fa',
      '--st-text-primary': '#111827',
      '--st-text-secondary': '#374151',
      '--st-text-muted': '#6b7280',
      '--st-text-em': '#334155',
      '--st-text-quote': '#9a5b13',
      '--st-border-subtle': 'rgba(15, 23, 42, 0.09)',
      '--st-border-strong': 'rgba(15, 23, 42, 0.2)',
      '--st-accent': '#2563eb',
      '--st-accent-hover': '#1d4ed8',
      '--st-status-success': '#059669',
      '--st-status-warning': '#d97706',
      '--st-status-danger': '#dc2626',
      '--st-status-info': '#2563eb',
      '--st-surface-blur': '0px',
    },
  },
  'midnight-oled': {
    id: 'midnight-oled',
    label: 'Midnight OLED',
    description: 'True black canvas with high-contrast borders for OLED screens.',
    colorScheme: 'dark',
    tokens: {
      '--st-bg-app': '#000000',
      '--st-bg-canvas': '#050608',
      '--st-bg-panel': '#0a0c10',
      '--st-bg-elevated': '#12161f',
      '--st-bg-user-msg': '#111827',
      '--st-bg-bot-msg': '#0b0e14',
      '--st-text-primary': '#f8fafc',
      '--st-text-secondary': '#cbd5e1',
      '--st-text-muted': '#94a3b8',
      '--st-text-em': '#dbeafe',
      '--st-text-quote': '#fcd34d',
      '--st-border-subtle': 'rgba(255, 255, 255, 0.14)',
      '--st-border-strong': 'rgba(255, 255, 255, 0.28)',
      '--st-accent': '#7c9bff',
      '--st-accent-hover': '#9cb3ff',
      '--st-status-success': '#4ade80',
      '--st-status-warning': '#facc15',
      '--st-status-danger': '#f87171',
      '--st-status-info': '#38bdf8',
      '--st-surface-blur': '0px',
    },
  },
  'tavern-glass': {
    id: 'tavern-glass',
    label: 'Tavern Glass',
    description: 'Translucent layered surfaces with subtle backdrop blur.',
    colorScheme: 'dark',
    tokens: {
      '--st-bg-app': '#0d1018',
      '--st-bg-canvas': 'rgba(18, 22, 34, 0.84)',
      '--st-bg-panel': 'rgba(24, 29, 44, 0.74)',
      '--st-bg-elevated': 'rgba(32, 39, 58, 0.86)',
      '--st-bg-user-msg': 'rgba(42, 58, 92, 0.56)',
      '--st-bg-bot-msg': 'rgba(25, 31, 46, 0.68)',
      '--st-text-primary': '#f1f5f9',
      '--st-text-secondary': '#cbd5e1',
      '--st-text-muted': '#8b99b0',
      '--st-text-em': '#d6e2f5',
      '--st-text-quote': '#f0c57b',
      '--st-border-subtle': 'rgba(255, 255, 255, 0.11)',
      '--st-border-strong': 'rgba(255, 255, 255, 0.22)',
      '--st-accent': '#7aa2ff',
      '--st-accent-hover': '#96b6ff',
      '--st-status-success': '#34d399',
      '--st-status-warning': '#fbbf24',
      '--st-status-danger': '#f87171',
      '--st-status-info': '#60a5fa',
      '--st-surface-blur': '14px',
    },
  },
};

function readNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Maps legacy SillyTavern `power_user` SmartTheme fields to v2 CSS Design Tokens.
 */
export function extractSmartThemeTokens(
  source?: SmartThemeSource | null,
): Record<string, string> {
  if (!source) {
    return {};
  }

  const tokens: Record<string, string> = {};

  const mainText = readNonEmptyString(source.main_text_color);
  if (mainText) {
    tokens['--st-text-primary'] = mainText;
  }

  const italicsText = readNonEmptyString(source.italics_text_color);
  if (italicsText) {
    tokens['--st-text-em'] = italicsText;
  }

  const quoteText = readNonEmptyString(source.quote_text_color);
  if (quoteText) {
    tokens['--st-text-quote'] = quoteText;
  }

  const underlineText = readNonEmptyString(source.underline_text_color);
  if (underlineText) {
    tokens['--st-accent'] = underlineText;
    tokens['--st-accent-hover'] = underlineText;
  }

  const blurTint = readNonEmptyString(source.blur_tint_color);
  if (blurTint) {
    tokens['--st-bg-panel'] = blurTint;
    tokens['--st-bg-elevated'] = blurTint;
  }

  const chatTint = readNonEmptyString(source.chat_tint_color);
  if (chatTint) {
    tokens['--st-bg-canvas'] = chatTint;
  }

  const userTint = readNonEmptyString(source.user_mes_blur_tint_color);
  if (userTint) {
    tokens['--st-bg-user-msg'] = userTint;
  }

  const botTint = readNonEmptyString(source.bot_mes_blur_tint_color);
  if (botTint) {
    tokens['--st-bg-bot-msg'] = botTint;
  }

  const borderColor = readNonEmptyString(source.border_color);
  if (borderColor) {
    tokens['--st-border-subtle'] = borderColor;
    tokens['--st-border-strong'] = borderColor;
  }

  if (typeof source.blur_strength === 'number' && Number.isFinite(source.blur_strength)) {
    const clampedBlur = Math.max(0, Math.min(48, source.blur_strength));
    tokens['--st-surface-blur'] = `${clampedBlur}px`;
  }

  if (typeof source.font_scale === 'number' && Number.isFinite(source.font_scale)) {
    const clampedScale = Math.max(0.75, Math.min(1.5, source.font_scale));
    tokens['--st-font-scale'] = String(clampedScale);
  }

  return tokens;
}

function getTargetElements(root?: HTMLElement): HTMLElement[] {
  if (root) {
    if (typeof document !== 'undefined' && root === document.documentElement && document.body) {
      return [root, document.body];
    }
    return [root];
  }

  if (typeof document === 'undefined') {
    return [];
  }

  const targets: HTMLElement[] = [document.documentElement];
  if (document.body) {
    targets.push(document.body);
  }
  return targets;
}

/**
 * Applies a built-in preset or `smart-theme-sync` overrides to the target DOM root.
 */
export function applyThemePreset(
  preset: ThemePresetId,
  smartTheme?: SmartThemeSource | null,
  root?: HTMLElement,
): void {
  const targets = getTargetElements(root);
  if (targets.length === 0) {
    return;
  }

  const primaryRoot = targets[0];
  const basePreset =
    preset === 'smart-theme-sync'
      ? THEME_PRESETS['obsidian-dark']
      : THEME_PRESETS[preset];

  const mergedTokens: Record<string, string> =
    preset === 'smart-theme-sync'
      ? { ...basePreset.tokens, ...extractSmartThemeTokens(smartTheme) }
      : { ...basePreset.tokens };

  for (const [token, value] of Object.entries(mergedTokens)) {
    primaryRoot.style.setProperty(token, value);
  }

  primaryRoot.style.colorScheme = basePreset.colorScheme;

  for (const el of targets) {
    el.dataset.stTheme = preset;
  }
}

/**
 * Applies typography scale, reading width, chat style, and reduced-motion attributes.
 */
export function applyTypographyAndWidth(
  options: {
    fontScale: number;
    readingWidth: ReadingWidthMode;
    chatStyle: ChatStyleMode;
    reducedMotion?: boolean;
  },
  root?: HTMLElement,
): void {
  const targets = getTargetElements(root);
  if (targets.length === 0) {
    return;
  }

  const primaryRoot = targets[0];
  const safeScale = Number.isFinite(options.fontScale)
    ? Math.max(0.75, Math.min(1.5, options.fontScale))
    : 1;

  primaryRoot.style.setProperty('--st-font-scale', String(safeScale));

  for (const el of targets) {
    el.dataset.stReadingWidth = options.readingWidth;
    el.dataset.stChatStyle = options.chatStyle;
    if (options.reducedMotion) {
      el.dataset.stReducedMotion = 'true';
    } else {
      delete el.dataset.stReducedMotion;
    }
  }
}
