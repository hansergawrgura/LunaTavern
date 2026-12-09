export type ThemePresetId =
  | 'obsidian-dark'
  | 'alabaster-light'
  | 'midnight-oled'
  | 'tavern-glass'
  | 'smart-theme-sync';

export type ChatStyleMode = 'cards' | 'document' | 'compact';
export type ReadingWidthMode = 'comfortable' | 'wide';

export interface SmartThemeSource {
  name?: string;
  main_text_color?: string;
  italics_text_color?: string;
  underline_text_color?: string;
  quote_text_color?: string;
  blur_tint_color?: string;
  chat_tint_color?: string;
  user_mes_blur_tint_color?: string;
  bot_mes_blur_tint_color?: string;
  border_color?: string;
  blur_strength?: number;
  font_scale?: number;
  reduced_motion?: boolean;
}

export interface ThemePresetMeta {
  id: ThemePresetId;
  label: string;
  description: string;
  colorScheme: 'dark' | 'light';
  tokens: Record<string, string>;
}
