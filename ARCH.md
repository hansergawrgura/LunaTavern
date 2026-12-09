# ARCH.md — SillyTavern v2 UI 技术架构与 SDD 接口契约

> 本文件是 `ui-v2/` 与 `/v2` 路由的**唯一权威技术契约**。所有代码实现、导出符号名称、TypeScript 类型、CSS 变量及测试必须与本文档严格一致；如需变更契约，必须先更新本文件。

---

## 1. 技术栈与目录拓扑

- **核心框架**：React 19 + TypeScript 5.8 + Vite 6（`base: '/v2/'`, `outDir: '../public/v2'`）
- **样式引擎**：Tailwind CSS v4（`@tailwindcss/vite`）+ 三层 CSS Design Tokens（`ui-v2/src/styles/tokens.css`）
- **状态与虚拟列表**：Zustand 5 + `@tanstack/react-virtual` 3
- **图标与 Markdown**：`lucide-react` + `react-markdown` v10 + `remark-gfm` + `dompurify`
- **测试工具**：Vitest 3 + `@testing-library/react` 16 + `@testing-library/jest-dom` + `jsdom`

```text
ui-v2/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── vite-env.d.ts
    ├── test/setup.ts
    ├── styles/tokens.css
    ├── types/
    │   ├── api.ts
    │   └── theme.ts
    ├── lib/
    │   ├── themeAdapter.ts
    │   ├── formatters.ts
    │   └── settingsRegistry.ts
    ├── api/
    │   ├── client.ts
    │   ├── endpoints.ts
    │   └── streaming.ts
    ├── stores/
    │   ├── toastStore.ts
    │   ├── uiStore.ts
    │   ├── settingsStore.ts
    │   └── chatStore.ts
    ├── components/
    │   ├── primitives/
    │   │   ├── Modal.tsx
    │   │   ├── Sheet.tsx
    │   │   ├── ToastViewport.tsx
    │   │   ├── SliderField.tsx
    │   │   ├── SwitchField.tsx
    │   │   ├── SegmentedControl.tsx
    │   │   ├── CollapsibleSection.tsx
    │   │   └── index.ts
    │   ├── layout/
    │   │   ├── TopBar.tsx
    │   │   ├── NavigationRail.tsx
    │   │   ├── LeftInspector.tsx
    │   │   ├── RightWorkspace.tsx
    │   │   └── AppShell.tsx
    │   ├── command/
    │   │   └── CommandPalette.tsx
    │   └── chat/
    │       ├── CodeBlock.tsx
    │       ├── ReasoningBlock.tsx
    │       ├── StreamingMarkdown.tsx
    │       ├── MessageCard.tsx
    │       ├── ChatTimeline.tsx
    │       ├── WelcomeView.tsx
    │       └── ChatComposer.tsx
    └── __tests__/
        ├── themeAdapter.test.ts
        ├── StreamingMarkdown.test.tsx
        ├── ReasoningBlock.test.tsx
        ├── CommandPalette.test.tsx
        └── AppShell.test.tsx
```

---

## 2. Express `/v2` 路由与构建配置契约

### 2.1 `src/server-main.js`
紧跟 `app.get('/', cacheBuster.middleware, ...)`（约第 222 行）之后、`app.use(express.static(...))` 之前挂载：

```javascript
/**
 * Serves the v2 SPA entry point while inheriting login protection.
 * @param {import('express').Request} request
 * @param {import('express').Response} response
 * @param {import('express').NextFunction} next
 */
const serveV2Index = (request, response, next) => {
    if (path.extname(request.path) && path.basename(request.path) !== 'index.html') {
        return next();
    }
    if (shouldRedirectToLogin(request)) {
        const query = request.url.split('?')[1];
        const redirectUrl = query ? `/login?${query}` : '/login';
        return response.redirect(redirectUrl);
    }

    const v2IndexPath = path.join(serverDirectory, 'public', 'v2', 'index.html');
    if (!fs.existsSync(v2IndexPath)) {
        return response
            .status(503)
            .type('html')
            .send('<!doctype html><meta charset="utf-8"><title>SillyTavern v2 UI</title><body style="font-family:system-ui;background:#111318;color:#e5e7eb;padding:2rem"><h2>v2 UI build not found</h2><p>Run <code>npm run ui:build</code> or <code>npm run ui:dev</code> first.</p><p><a href="/" style="color:#60a5fa">Return to Classic UI</a></p></body>');
    }

    return response.sendFile(v2IndexPath);
};

app.get(['/v2', '/v2/*'], cacheBuster.middleware, serveV2Index);
```

> 代码风格约束：`src/server-main.js` 必须遵守根 `.eslintrc.cjs`（4 空格缩进、单引号、分号、`1tbs` 花括号、多行尾逗号）。

### 2.2 `ui-v2/vite.config.ts` & `ui-v2/vitest.config.ts` & `ui-v2/index.html`
- `vite.config.ts`：`base: '/v2/'`，`build: { outDir: '../public/v2', emptyOutDir: true }`，开发代理转发 `/api`、`/csrf-token`、`/thumbnail`、`/version`、`/login`、`/characters`、`/User Avatars`、`/backgrounds` 至 `http://127.0.0.1:8000`。
- `vitest.config.ts`：`environment: 'jsdom'`，`globals: true`，`setupFiles: ['./src/test/setup.ts']`。
- `ui-v2/index.html`：`<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">`（禁止锁定缩放）。
- `ui-v2/src/test/setup.ts`：引入 `@testing-library/jest-dom/vitest`，为 `jsdom` 补充 `HTMLDialogElement.prototype.showModal`、`HTMLDialogElement.prototype.close` 与 `window.matchMedia` 默认实现。

---

## 3. Design Tokens 契约 (`ui-v2/src/styles/tokens.css`)

必须包含 `@import "tailwindcss";` 与以下标准 CSS Custom Properties（零 `!important`、零全局 `* { text-shadow }`）：

- **布局尺寸**：`--st-topbar-h: 3.25rem`、`--st-rail-w: 3.5rem`、`--st-left-panel-w: 21rem`、`--st-right-panel-w: 20rem`、`--st-chat-max-w: 52rem`
- **圆角阶梯**：`--st-radius-xs: 0.25rem`、`--st-radius-sm: 0.375rem`、`--st-radius-md: 0.625rem`、`--st-radius-lg: 0.875rem`、`--st-radius-xl: 1.25rem`
- **字阶体系**：`--st-font-scale: 1`、`--st-font-sans`、`--st-font-mono`、`--st-text-xs`、`--st-text-sm`、`--st-text-base`、`--st-text-lg`、`--st-text-xl`
- **7 级语义 `z-index`**：`--st-z-base: 0`、`--st-z-sticky: 10`、`--st-z-panel: 20`、`--st-z-popover: 30`、`--st-z-modal: 40`、`--st-z-command: 50`、`--st-z-toast: 60`
- **动效 Token**：`--st-ease-out: cubic-bezier(0.16, 1, 0.3, 1)`、`--st-duration-fast: 120ms`、`--st-duration-normal: 200ms`
- **语义色彩 Token**：`--st-bg-app`、`--st-bg-canvas`、`--st-bg-panel`、`--st-bg-elevated`、`--st-bg-user-msg`、`--st-bg-bot-msg`、`--st-text-primary`、`--st-text-secondary`、`--st-text-muted`、`--st-text-em`、`--st-text-quote`、`--st-border-subtle`、`--st-border-strong`、`--st-accent`、`--st-accent-hover`、`--st-status-success`、`--st-status-warning`、`--st-status-danger`、`--st-status-info`、`--st-surface-blur`
- **无障碍媒体查询**：`@media (prefers-reduced-motion: reduce)` 将时长归零；`@media (prefers-contrast: more)` 强化边框对比度。
- **消息卡片辅助样式**：`.st-msg-item { content-visibility: auto; contain-intrinsic-size: auto 148px; }`、`body[data-st-reading-width="wide"]` 动态调整 `--st-chat-max-w`、`body[data-st-theme="tavern-glass"]` 启用可控 `backdrop-filter`。

---

## 4. 共享 TypeScript 类型与模块导出契约

### 4.1 `ui-v2/src/types/theme.ts`
```typescript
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
```

### 4.2 `ui-v2/src/types/api.ts`
```typescript
export interface ServerVersion {
  pkgVersion: string;
  gitBranch?: string;
  gitRevision?: string;
}

export interface CharacterSummary {
  name: string;
  avatar: string;
  description?: string;
  personality?: string;
  scenario?: string;
  first_mes?: string;
  mes_example?: string;
  creator_notes?: string;
  tags?: string[];
  fav?: boolean | string;
  chat?: string;
  create_date?: string;
  date_last_chat?: number;
}

export interface RecentChatSummary {
  file_name: string;
  mes: string;
  last_mes: string;
  chat_items: number;
  avatar?: string;
  group?: string;
}

export interface ChatSwipeInfo {
  send_date?: string;
  gen_started?: string;
  gen_finished?: string;
  extra?: ChatMessageExtra;
}

export interface ChatMessageExtra {
  api?: string;
  model?: string;
  reasoning?: string;
  reasoning_duration?: number;
  token_count?: number;
  [key: string]: unknown;
}

export interface ChatMessage {
  name: string;
  is_user: boolean;
  is_system?: boolean;
  send_date?: string;
  mes: string;
  swipes?: string[];
  swipe_id?: number;
  swipe_info?: ChatSwipeInfo[];
  extra?: ChatMessageExtra;
  gen_started?: string;
  gen_finished?: string;
}

export interface ChatMetadataHeader {
  user_name?: string;
  character_name?: string;
  create_date?: string;
  chat_metadata?: Record<string, unknown>;
}

export interface GenerationParams {
  temperature: number;
  topP: number;
  maxContext: number;
  maxTokens: number;
  streaming: boolean;
  authorsNote: string;
  authorsNoteDepth: number;
}

export interface SettingsPayload {
  settings: Record<string, unknown>;
  power_user?: Record<string, unknown>;
  oai_settings?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface SettingRegistryItem {
  id: string;
  label: string;
  description: string;
  category: 'generation' | 'appearance';
  tab: 'generation' | 'appearance';
  keywords: string[];
  controlType: 'slider' | 'switch' | 'segmented' | 'textarea';
}
```

### 4.3 `ui-v2/src/lib/` 导出契约
- `themeAdapter.ts`：
  - `THEME_PRESETS: Record<Exclude<ThemePresetId, 'smart-theme-sync'>, ThemePresetMeta>`
  - `extractSmartThemeTokens(source?: SmartThemeSource | null): Record<string, string>`
  - `applyThemePreset(preset: ThemePresetId, smartTheme?: SmartThemeSource | null, root?: HTMLElement): void`
  - `applyTypographyAndWidth(options: { fontScale: number; readingWidth: ReadingWidthMode; chatStyle: ChatStyleMode; reducedMotion?: boolean }, root?: HTMLElement): void`
- `formatters.ts`：
  - `export interface MarkdownSegment { id: string; content: string; frozen: boolean; }`
  - `splitStreamingMarkdownBlocks(text: string, isStreaming: boolean): MarkdownSegment[]`（按围栏代码块的成对开闭与空行切分；当 `isStreaming` 为 `true` 时，除最后一块外其余已闭合块均标为 `frozen: true`）
  - `decorateRoleplayInline(text: string): string`（或 React 渲染辅助，确保 `*action*` 与 `"dialogue"` 高亮且安全）
  - `formatRelativeTime(dateInput?: string | number): string`
  - `estimateTokenCount(text: string): number`
- `settingsRegistry.ts`：
  - `export const SETTINGS_REGISTRY: readonly SettingRegistryItem[]`（包含 `setting-temperature`, `setting-top-p`, `setting-max-context`, `setting-max-tokens`, `setting-streaming`, `setting-authors-note`, `setting-authors-note-depth`, `setting-theme-preset`, `setting-chat-style`, `setting-reading-width`, `setting-font-scale`）

### 4.4 `ui-v2/src/api/` 导出契约
- `client.ts`：
  - `export class ApiError extends Error { readonly status: number; readonly body: string; ... }`
  - `ensureCsrfToken(forceRefresh?: boolean): Promise<string>`（请求 `GET /csrf-token`，返回 `.token`）
  - `apiFetch<T>(url: string, init?: RequestInit & { skipJson?: boolean }): Promise<T>`（注入 `X-CSRF-Token`，`403` 时自动刷新一次 token 重试）
  - `resetCsrfTokenForTests(): void`
- `endpoints.ts`：
  - `fetchVersion(): Promise<ServerVersion>` (`GET /version`)
  - `fetchSettings(): Promise<SettingsPayload>` (`POST /api/settings/get`)
  - `saveSettings(settings: Record<string, unknown>): Promise<void>` (`POST /api/settings/save`)
  - `fetchCharacters(): Promise<CharacterSummary[]>` (`POST /api/characters/all`)
  - `getAvatarThumbnailUrl(avatar: string): string` (`/thumbnail?type=avatar&file=${encodeURIComponent(avatar)}`)
  - `fetchRecentChats(max?: number): Promise<RecentChatSummary[]>` (`POST /api/chats/recent`)
  - `fetchCharacterChatList(avatarUrl: string): Promise<Array<{ file_name: string; mes?: string; last_mes?: string; chat_items?: number }>>` (`POST /api/characters/chats`)
  - `fetchCharacterChat(avatarUrl: string, fileName: string): Promise<{ header: ChatMetadataHeader | null; messages: ChatMessage[] }>` (`POST /api/chats/get`)
  - `saveCharacterChat(avatarUrl: string, fileName: string, header: ChatMetadataHeader | null, messages: ChatMessage[]): Promise<void>` (`POST /api/chats/save`)
- `streaming.ts`：
  - `export interface StreamChunkUpdate { text: string; reasoning: string; done: boolean; }`
  - `streamChatCompletion(params: { messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>; generation: GenerationParams; model?: string; chatCompletionSource?: string; signal: AbortSignal; onChunk: (update: StreamChunkUpdate) => void; }): Promise<StreamChunkUpdate>`（POST `/api/backends/chat-completions/generate`）

### 4.5 `ui-v2/src/stores/` 导出契约
- `toastStore.ts`：`ToastVariant` (`'info' | 'success' | 'warning' | 'error'`), `ToastItem`, `useToastStore`
- `uiStore.ts`：`ViewportTier` (`'desktop' | 'tablet' | 'mobile'`), `LeftInspectorTab` (`'generation' | 'appearance'`), `RightWorkspaceTab` (`'characters' | 'chats'`), `useUiStore`（包含 `viewport`, `leftOpen`, `rightOpen`, `leftTab`, `rightTab`, `commandPaletteOpen`, `highlightedControlId`, `themePreset`, `chatStyle`, `readingWidth`, `fontScale`, `setViewport`, `toggleLeft`, `toggleRight`, `openLeftTab`, `openRightTab`, `setLeftOpen`, `setRightOpen`, `setCommandPaletteOpen`, `focusSettingControl`, `clearHighlightedControl`, `setThemePreset`, `setChatStyle`, `setReadingWidth`, `setFontScale`, `initViewportListener`）
- `settingsStore.ts`：`DEFAULT_GENERATION_PARAMS`, `useSettingsStore`（包含 `loaded`, `rawSettings`, `serverVersion`, `mainApi`, `activeModel`, `smartTheme`, `generation`, `loadInitialSettings`, `updateGenerationParam`, `resetGenerationParam`）
- `chatStore.ts`：`ChatStatus` (`'idle' | 'loading' | 'streaming' | 'error'`), `useChatStore`（包含 `characters`, `recentChats`, `characterChats`, `activeCharacter`, `activeChatFile`, `chatHeader`, `messages`, `status`, `errorMessage`, `loadWorkspaceData`, `selectCharacter`, `openChatFile`, `startNewChat`, `sendMessage`, `continueGeneration`, `impersonateUser`, `regenerateMessage`, `switchSwipe`, `editMessage`, `deleteMessage`, `stopStreaming`, `closeActiveChat`）

### 4.6 `ui-v2/src/components/primitives/index.ts` 导出契约
- `Modal`: `{ open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; size?: 'sm' | 'md' | 'lg'; className?: string }`
- `Sheet`: `{ open: boolean; onClose: () => void; side: 'left' | 'right' | 'bottom'; title: string; children: ReactNode }`
- `ToastViewport`: 无必填 prop，订阅 `useToastStore`
- `SliderField`: `{ id: string; label: string; value: number; min: number; max: number; step: number; defaultValue?: number; description?: string; unit?: string; highlighted?: boolean; onChange: (val: number) => void; onReset?: () => void }`
- `SwitchField`: `{ id: string; label: string; checked: boolean; description?: string; highlighted?: boolean; onChange: (checked: boolean) => void }`
- `SegmentedControl<T extends string>`: `{ id: string; label: string; value: T; options: Array<{ value: T; label: string }>; highlighted?: boolean; onChange: (value: T) => void }`
- `CollapsibleSection`: `{ id: string; title: string; defaultOpen?: boolean; open?: boolean; onOpenChange?: (open: boolean) => void; children: ReactNode }`
