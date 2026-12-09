/**
 * UI layout, responsive viewport breakpoint, and appearance state store.
 */

import { create } from 'zustand';
import { applyThemePreset, applyTypographyAndWidth } from '../lib/themeAdapter';
import type {
  ChatStyleMode,
  ReadingWidthMode,
  SmartThemeSource,
  ThemePresetId,
} from '../types/theme';

export type ViewportTier = 'desktop' | 'tablet' | 'mobile';
export type LeftInspectorTab = 'generation' | 'appearance';
export type RightWorkspaceTab = 'characters' | 'chats';

interface UiStoreState {
  viewport: ViewportTier;
  leftOpen: boolean;
  rightOpen: boolean;
  leftTab: LeftInspectorTab;
  rightTab: RightWorkspaceTab;
  commandPaletteOpen: boolean;
  highlightedControlId: string | null;
  themePreset: ThemePresetId;
  chatStyle: ChatStyleMode;
  readingWidth: ReadingWidthMode;
  fontScale: number;
  setViewport: (viewport: ViewportTier) => void;
  toggleLeft: () => void;
  toggleRight: () => void;
  openLeftTab: (tab: LeftInspectorTab) => void;
  openRightTab: (tab: RightWorkspaceTab) => void;
  setLeftOpen: (open: boolean) => void;
  setRightOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  focusSettingControl: (tab: LeftInspectorTab, controlId: string) => void;
  clearHighlightedControl: () => void;
  setThemePreset: (
    preset: ThemePresetId,
    smartTheme?: SmartThemeSource | null,
  ) => void;
  setChatStyle: (chatStyle: ChatStyleMode) => void;
  setReadingWidth: (readingWidth: ReadingWidthMode) => void;
  setFontScale: (fontScale: number) => void;
  initViewportListener: () => () => void;
}

const DESKTOP_QUERY = '(min-width: 1152px)';
const TABLET_QUERY = '(min-width: 768px)';

function resolveViewportTier(): ViewportTier {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'desktop';
  }
  if (window.matchMedia(DESKTOP_QUERY).matches) {
    return 'desktop';
  }
  if (window.matchMedia(TABLET_QUERY).matches) {
    return 'tablet';
  }
  return 'mobile';
}

function clampFontScale(scale: number): number {
  if (!Number.isFinite(scale)) {
    return 1;
  }
  return Math.min(1.5, Math.max(0.75, Math.round(scale * 100) / 100));
}

export const useUiStore = create<UiStoreState>((set, get) => ({
  viewport: 'desktop',
  leftOpen: false,
  rightOpen: true,
  leftTab: 'generation',
  rightTab: 'characters',
  commandPaletteOpen: false,
  highlightedControlId: null,
  themePreset: 'obsidian-dark',
  chatStyle: 'cards',
  readingWidth: 'comfortable',
  fontScale: 1,

  setViewport: (viewport) => {
    set((state) => {
      if (state.viewport === viewport) {
        return state;
      }
      // Keep non-desktop drawers closed on breakpoint transitions so chat is never occluded.
      if (viewport === 'desktop') {
        return { viewport };
      }
      return {
        viewport,
        leftOpen: false,
        rightOpen: false,
      };
    });
  },

  toggleLeft: () => set((state) => ({ leftOpen: !state.leftOpen })),

  toggleRight: () => set((state) => ({ rightOpen: !state.rightOpen })),

  openLeftTab: (tab) =>
    set({
      leftOpen: true,
      leftTab: tab,
    }),

  openRightTab: (tab) =>
    set({
      rightOpen: true,
      rightTab: tab,
    }),

  setLeftOpen: (open) => set({ leftOpen: open }),

  setRightOpen: (open) => set({ rightOpen: open }),

  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

  focusSettingControl: (tab, controlId) =>
    set({
      leftOpen: true,
      leftTab: tab,
      highlightedControlId: controlId,
      commandPaletteOpen: false,
    }),

  clearHighlightedControl: () => set({ highlightedControlId: null }),

  setThemePreset: (preset, smartTheme) => {
    set({ themePreset: preset });
    if (typeof document !== 'undefined') {
      applyThemePreset(preset, smartTheme ?? null);
    }
  },

  setChatStyle: (chatStyle) => {
    set({ chatStyle });
    if (typeof document !== 'undefined') {
      const { fontScale, readingWidth } = get();
      applyTypographyAndWidth({ fontScale, readingWidth, chatStyle });
    }
  },

  setReadingWidth: (readingWidth) => {
    set({ readingWidth });
    if (typeof document !== 'undefined') {
      const { fontScale, chatStyle } = get();
      applyTypographyAndWidth({ fontScale, readingWidth, chatStyle });
    }
  },

  setFontScale: (fontScale) => {
    const nextScale = clampFontScale(fontScale);
    set({ fontScale: nextScale });
    if (typeof document !== 'undefined') {
      const { readingWidth, chatStyle } = get();
      applyTypographyAndWidth({
        fontScale: nextScale,
        readingWidth,
        chatStyle,
      });
    }
  },

  initViewportListener: () => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return () => {};
    }

    const desktopMql = window.matchMedia(DESKTOP_QUERY);
    const tabletMql = window.matchMedia(TABLET_QUERY);

    const initialTier = resolveViewportTier();
    set({
      viewport: initialTier,
      leftOpen: false,
      rightOpen: initialTier === 'desktop',
    });

    const handleChange = () => {
      get().setViewport(resolveViewportTier());
    };

    const addListener = (mql: MediaQueryList) => {
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', handleChange);
        return () => mql.removeEventListener('change', handleChange);
      }
      // Fallback for legacy MediaQueryList implementations.
      mql.addListener(handleChange);
      return () => mql.removeListener(handleChange);
    };

    const removeDesktop = addListener(desktopMql);
    const removeTablet = addListener(tabletMql);

    return () => {
      removeDesktop();
      removeTablet();
    };
  },
}));
