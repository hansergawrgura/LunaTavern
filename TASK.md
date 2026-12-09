# TASK.md — SillyTavern v2 UI SDD 任务追踪清单

> **SDD 规则**：每项任务必须严格依据 [PRD.md](./PRD.md)、[ARCH.md](./ARCH.md) 与 [AGENTS.md](./AGENTS.md) 实现，并由 Hydrogen 子代理（`sdd-developer`）按依赖波次完成；验证通过后更新复选框。

---

## Phase 1：基建、Design Tokens、App Shell、核心聊天画布与原语

### T0 — SDD 规范与工程文档建立
- [x] **T0.1** 编写项目级 [AGENTS.md](./AGENTS.md)（7 段标准结构）
- [x] **T0.2** 编写产品需求文档 [PRD.md](./PRD.md)（`FR-01..08`, `NFR-01..05`）
- [x] **T0.3** 编写权威架构契约 [ARCH.md](./ARCH.md) 与 [ARCHITECTURE.md](./ARCHITECTURE.md)
- [x] **T0.4** 编写任务清单 [TASK.md](./TASK.md) 与变更日志 [CHANGELOG.md](./CHANGELOG.md)

### T1 — Express `/v2` 路由挂载与 `ui-v2` 工程脚手架（Wave 1）
- **Spec 引用**：`PRD.md §3 FR-01`、`ARCH.md §2`
- **涉及文件**：`src/server-main.js`, `package.json`, `.gitignore`, `.eslintrc.cjs`, `ui-v2/{package.json,tsconfig.json,vite.config.ts,vitest.config.ts,index.html,src/vite-env.d.ts,src/test/setup.ts}`
- [x] **T1.1** 在 `src/server-main.js` 挂载 `/v2` 与 `/v2/*` SPA 入口（继承 `shouldRedirectToLogin` 与 `cacheBuster`）并符合根 ESLint 规范
- [x] **T1.2** 配置根 `package.json` 快捷脚本、`.gitignore` 与 `.eslintrc.cjs` 忽略规则
- [x] **T1.3** 创建 `ui-v2` Vite + React 19 + TypeScript + Tailwind v4 + Vitest 脚手架与 JSDOM `<dialog>`/`matchMedia` polyfill

### T2 — 三层 Design Tokens、主题桥接与流式格式化引擎（Wave 1）
- **Spec 引用**：`PRD.md §3 FR-02`、`ARCH.md §3, §4.1, §4.3`
- **涉及文件**：`ui-v2/src/styles/tokens.css`, `ui-v2/src/types/theme.ts`, `ui-v2/src/lib/{themeAdapter.ts,formatters.ts,settingsRegistry.ts}`
- [x] **T2.1** 实现 `tokens.css` 三层 Design Tokens（Spacing / Radius / 字阶 / 7 级 z-index / 语义色 / 动效 / 无障碍查询 / `.st-msg-item` `content-visibility: auto`）
- [x] **T2.2** 实现 `themeAdapter.ts`（4 套现代主题预设 + `power_user` SmartTheme 自动映射）
- [x] **T2.3** 实现 `formatters.ts`（分块流式段落切分 `splitStreamingMarkdownBlocks`、角色扮演高亮与 Token 估算）与 `settingsRegistry.ts`

### T3 — 类型化后端 API 客户端与 Zustand 状态仓（Wave 1）
- **Spec 引用**：`PRD.md §3 FR-01, FR-05..08`、`ARCH.md §4.2, §4.4, §4.5`
- **涉及文件**：`ui-v2/src/types/api.ts`, `ui-v2/src/api/{client.ts,endpoints.ts,streaming.ts}`, `ui-v2/src/stores/{toastStore.ts,uiStore.ts,settingsStore.ts,chatStore.ts}`
- [x] **T3.1** 实现 CSRF 握手客户端与核心 `/api/*` 类型化接口封装
- [x] **T3.2** 实现 SSE 流式生成与 `AbortController` 中断解析器
- [x] **T3.3** 实现 `toastStore`、`uiStore`（`matchMedia` 三档断点）、`settingsStore` 与 `chatStore`

### T4 — 统一原生 `<dialog>` 弹层与无障碍表单原语（Wave 1）
- **Spec 引用**：`PRD.md §3 FR-08, NFR-03..04`、`ARCH.md §4.6`
- **涉及文件**：`ui-v2/src/components/primitives/{Modal.tsx,Sheet.tsx,ToastViewport.tsx,SliderField.tsx,SwitchField.tsx,SegmentedControl.tsx,CollapsibleSection.tsx,index.ts}`
- [x] **T4.1** 实现基于原生 `<dialog>` 的 `Modal`、`Sheet` 与 `aria-live` `ToastViewport`
- [x] **T4.2** 实现 `SliderField`、`SwitchField`、`SegmentedControl` 与 `CollapsibleSection`

### T5 — 响应式 CSS Grid App Shell、检查器与 `Cmd/Ctrl+K` 全局命令面板（Wave 2）
- **Spec 引用**：`PRD.md §3 FR-03, FR-04`、`ARCH.md §4.5, §4.6`
- **涉及文件**：`ui-v2/src/components/layout/{TopBar.tsx,NavigationRail.tsx,LeftInspector.tsx,RightWorkspace.tsx,AppShell.tsx}`, `ui-v2/src/components/command/CommandPalette.tsx`
- [ ] **T5.1** 实现 `AppShell`（桌面三栏推挤 / 平板双栏 Sheet / 移动 Safe-Area 全屏）与全局快捷键
- [ ] **T5.2** 实现 `LeftInspector`（生成参数 + 外观主题）与 `RightWorkspace`（角色搜索 + 会话历史）
- [ ] **T5.3** 实现 `CommandPalette` 跨面板模糊检索与跳转高亮目标控件

### T6 — 虚拟化流式聊天画布、欢迎页与现代输入栏（Wave 2）
- **Spec 引用**：`PRD.md §3 FR-05..07`、`ARCH.md §4.3, §4.5`
- **涉及文件**：`ui-v2/src/components/chat/{CodeBlock.tsx,ReasoningBlock.tsx,StreamingMarkdown.tsx,MessageCard.tsx,ChatTimeline.tsx,WelcomeView.tsx,ChatComposer.tsx}`
- [ ] **T6.1** 实现固定顶栏 `CodeBlock`、兄弟按钮 `ReasoningBlock` 与分块记忆化 `StreamingMarkdown`
- [ ] **T6.2** 实现降噪 `MessageCard`（按需 4 键操作栏 + `← i / n →` Swipe 胶囊）与 `@tanstack/react-virtual` `ChatTimeline`
- [ ] **T6.3** 实现无嵌套按键冲突的 `WelcomeView` 与防误触 `ChatComposer`

### T7 — 主入口装配、单元测试与构建验证（Wave 3）
- **Spec 引用**：`PRD.md §4 NFR-01..05`、`ARCH.md §1, §2`
- **涉及文件**：`ui-v2/src/{App.tsx,main.tsx}`, `ui-v2/src/__tests__/{themeAdapter.test.ts,StreamingMarkdown.test.tsx,ReasoningBlock.test.tsx,CommandPalette.test.tsx,AppShell.test.tsx}`
- [ ] **T7.1** 装配 `App.tsx` 与 `main.tsx`
- [ ] **T7.2** 编写并运行 5 套 Vitest 单元/组件测试、TypeScript 类型检查、Vite 生产构建及 `src/server-main.js` 定向 ESLint 验证

---

## Phase 2–4（后续规划）
- [ ] **Phase 2**：角色/群聊虚拟卡片网格、多标签筛选、分步式角色卡编辑器、对话分支抽屉
- [ ] **Phase 3**：API 连接与密钥中心、四分区世界书编辑器、细粒度无闪烁 Prompt Manager
- [ ] **Phase 4**：背景与主题工作室、Quick Replies 快捷栏、`/slash` 与 `{{macro}}` 补全、扩展 Slot API
