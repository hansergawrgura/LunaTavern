# PRD.md — SillyTavern 新一代前端（v2 UI）产品需求文档

## 1. 背景与核心痛点诊断

SillyTavern 经典前端（`public/index.html`、`public/script.js`、`public/style.css`）在长期迭代中形成了 8,231 行单体 HTML 与超过 21,000 行 CSS 的巨型架构，带来了六大结构性 UI/UX 瓶颈：

1. **Design Tokens 残缺与 CSS 性能劣化**：缺失间距、圆角、字阶、语义状态色与层级规范；全库存在 196 处 `!important` 与 37 种无序 `z-index`（最高达 `999999`）；[style.css](file:///Users/fatwhale/0-workspace/refs/silly-tavern/public/style.css) 存在 16 条串行 `@import` 及全局 `* { text-shadow }` 重绘开销。
2. **顶栏导航信息架构（IA）过载与绝对定位外壳**：顶栏并排 9 个无标签、常态 `opacity: 0.3` 的图标抽屉，另有 3 个 `#movingDivs` 浮动面板隐藏在左下角 `#options` 菜单中；布局围绕 `--sheldWidth: 50vw` 使用 `position: absolute/fixed` 手算坐标，非停靠抽屉展开直接遮挡聊天内容。
3. **五套弹窗/遮罩系统割裂**：`<dialog class="popup">` 与遗留的 `#shadow_popup`、`#character_popup`、`#select_chat_popup`、`#completion_prompt_manager_popup` 并存，焦点管理与快捷键拦截碎片化。
4. **聊天画布噪点与流式渲染卡顿**：每条 `.mes` 无条件克隆约 45 个 DOM 节点和 15+ 个低透明度按钮；思考块操作图标嵌套在 `<summary>` 内与折叠冲突；代码块复制按钮随横向滚动漂移且仅响应 `pointerup`（键盘回车失效）；流式输出每帧全量执行正则 + Markdown + DOMPurify + `innerHTML` 重建，触发 5 个全局 `subtree: true` `MutationObserver`。
5. **高密度表单与局部搜索局限**：`5px` 高滑块缺乏关联 `<label>`；世界书单条展开约 25 个字段；[setting-search.js](file:///Users/fatwhale/0-workspace/refs/silly-tavern/public/scripts/setting-search.js) 仅索引 `#user-settings-block-content`，无法检索采样、API 或扩展设置。
6. **响应式 `1000px` 一刀切与无障碍短板**：缺失平板与桌面分屏双栏过渡态；`isMobile()` 依赖 Bowser UA 嗅探与 CSS 断点失步；关闭/Swipe/复选框热区仅 `15px–25px`（低于 `44×44px`），且 `viewport` 锁定了用户缩放。

---

## 2. 产品愿景与多阶段范围

在不破坏经典版（`/`）插件与社区主题生态的前提下，并行构建独立现代前端 **SillyTavern v2 UI**（挂载于 `/v2`），复用现有 Express `/api/*` 接口。

### 分阶段演进规划
- **Phase 1（本次落地，P0 基建与核心对话闭环）**：双前端 `/v2` 路由与工程脚手架、三层 Design Tokens 与 `--SmartTheme*` 桥接、三档响应式 CSS Grid 外壳、`Cmd/Ctrl+K` 全局命令与设置检索、高性能虚拟化 + 分块增量流式聊天画布、统一原生 `<dialog>` 与标准化表单原语（联调采样与外观检查器）。
- **Phase 2（角色与会话工作台）**：角色/群聊虚拟化卡片网格、多标签组合过滤、分步式角色卡编辑器、会话历史与书签分支树抽屉、Persona 快速切换。
- **Phase 3（高级参数与世界书工作台）**：API 连接与密钥管理中心、完整采样预设编辑器、世界书四分区渐进式编辑器、无闪烁细粒度拖拽 Prompt Manager。
- **Phase 4（主题生态与扩展平台）**：背景画廊与 `--SmartTheme*` 可视化主题工作室、Quick Replies 快捷栏、`/slash` 与 `{{macro}}` 智能浮动补全、类型化前端扩展插槽（Slot API）。

---

## 3. Phase 1 功能需求（Functional Requirements）

### FR-01：双端无侵入共存与鉴权继承
- 访问 `/v2` 时完整继承 Express 现有的 `cookie-session` 登录重定向守卫与 `GET /csrf-token` 校验机制。
- v2 顶栏提供直达经典版（`/`）的一键返回链接，确保用户在需要旧版扩展时无缝切换。

### FR-02：Design Tokens 与 `--SmartTheme*` 主题引擎
- 内置 4 套开箱即用的现代主题预设：
  1. `obsidian-dark`（默认深色，高可读低噪点）
  2. `alabaster-light`（现代浅色日间主题）
  3. `midnight-oled`（纯黑高对比）
  4. `tavern-glass`（适度毛玻璃与半透明层次）
- 自动读取后端 `POST /api/settings/get` 返回的 `power_user` 配色与字体缩放配置，支持一键启用 `smart-theme-sync` 桥接模式，同时兼容操作系统 `prefers-reduced-motion` 与 `prefers-contrast: more`。

### FR-03：三档 `matchMedia` 响应式 CSS Grid App Shell
- 完全废除基于 User-Agent 的 `isMobile()` 布局判断，改用 `window.matchMedia` 实时响应三档视口：
  - **Desktop（`>= 1152px`）**：CSS Grid 三栏并排（左侧检查器 + 中央聊天画布 + 右侧工作台），侧栏展开时自然推挤画布，绝不遮挡消息。
  - **Tablet / Split-Screen（`768px – 1151px`）**：紧凑左侧导航轨 + 中央画布，左右检查器/工作台以 `<dialog>` 侧滑抽屉按需滑出。
  - **Mobile（`< 768px`）**：`100dvh` 满屏单栏布局，全面适配 `env(safe-area-inset-top/bottom/left/right)`，左右面板均采用触控友好的滑出 Sheet。

### FR-04：`Cmd/Ctrl+K` 全局命令与跨面板设置检索
- 顶栏提供醒目可点击的命令胶囊，支持键盘 `Cmd/Ctrl+K` 随时唤起。
- 单一面板内支持同时模糊检索：
  - **全部已注册设置项**（覆盖生成采样、外观、阅读宽度、字号等跨域参数，选中后自动打开对应左侧 Tab 并滚动高亮目标控件）；
  - **角色列表**（选中直达对话）；
  - **最近会话**（选中直接恢复上下文）；
  - **快捷动作**（切换主题、新建对话、切换左右面板、返回经典 UI）。
- 完整支持 `ArrowUp` / `ArrowDown` / `Enter` / `Esc` 全键盘导航。

### FR-05：现代欢迎页与最近会话工作台
- 未选中角色或关闭当前会话时呈现现代化欢迎视图，展示：
  - 当前后端 API 类型、活跃模型与服务端版本号指示条；
  - 最近会话恢复卡片列表（将主卡片跳转按钮与附属操作分离为兄弟节点，彻底消除嵌套点击冲突）；
  - 常用/收藏角色快速启动网格（头像使用 `/thumbnail?type=avatar&file=...`）。

### FR-06：高性能虚拟化与分块流式聊天画布
- **虚拟滚动与 CSS Containment**：接入 `@tanstack/react-virtual` 动态高度虚拟列表，配合 `content-visibility: auto`，保证长对话平滑滚动；用户上翻历史时流式生成不强行拉回底部，而是展示悬浮「回到底部」胶囊。
- **低噪消息卡片**：精简头部元数据，常态隐藏次要按钮，在悬停/聚焦/轻点时按需展示 4 项高频操作（重新生成、编辑、复制、`⋯` 更多菜单含删除）；底部集成清晰的 `← i / n →` Swipe 切换胶囊。
- **分块增量流式 Markdown**：按段落与围栏代码块切分文本，已闭合历史块经 `React.memo` 冻结不重绘，仅尾部活跃块随 `requestAnimationFrame` 增量渲染并经 `DOMPurify` 清洗，同时保留角色扮演 `*动作*` 与 `"对白"` 语义着色。
- **无冲突思考折叠块（`ReasoningBlock`）**：思考切换 `<button aria-expanded>` 与独立复制 `<button>` 水平并列于头部容器，互不嵌套，空格键/回车键/点击行为完全隔离。
- **固定顶栏代码块（`CodeBlock`）**：语言标识与复制 `<button type="button" onClick>` 固定在滚动区域外层顶栏，长代码横向滚动时复制按钮始终可见，且完美支持键盘回车触发。

### FR-07：现代化聊天输入栏（`ChatComposer`）
- 自适应多行文本框，支持 `Enter` 发送、`Shift+Enter` 换行及中文/日文输入法 `isComposing` 防误触保护。
- 内置快捷动作菜单（Continue、Impersonate、New Chat），全部使用语义 `<button>` 与唯一 ID，彻底移除每秒 `setInterval` 轮询。
- 生成流式响应期间，发送区切换为高对比、键盘可直接聚焦触发（`Enter`/`Space`/`Esc`）的「停止生成」按钮。

### FR-08：统一原生 `<dialog>` 弹层与标准化表单原语
- 提供基于 `<dialog>.showModal()` 的 `Modal`、`Sheet` 与基于 `aria-live="polite"` 的 `ToastViewport`。
- 提供无障碍标准化表单原语：`SliderField`（水平高触控轨道 + `<label htmlFor>` + 联动数字输入框 + 一键恢复默认）、`SwitchField`、`SegmentedControl`、`CollapsibleSection`（`aria-expanded`），并在左侧检查器实时双向同步至后端 `/api/settings/save`。

---

## 4. 非功能性需求与质量指标（NFR）

- **NFR-01（零全局 DOM 观察者）**：`ui-v2/` 中禁止使用监听 `document.body` 的全局 `MutationObserver`。
- **NFR-02（零 `!important` 与规范层级）**：`ui-v2/` 样式禁用 `!important`，仅使用 `ARCH.md` 定义的 7 级 `--st-z-*` 层级 Token。
- **NFR-03（触控与缩放友好）**：移除 `user-scalable=no` 与 `maximum-scale=1.0`，移动端交互按钮最小点击热区 `>= 44×44px`。
- **NFR-04（原生语义与键盘无障碍）**：所有交互控件使用原生 `<button type="button">`、`<dialog>`、`<label htmlFor>`，焦点环 `:focus-visible` 清晰可见。
- **NFR-05（经典版零回归）**：不修改 `public/index.html`、`public/script.js`、`public/style.css` 及其余经典前端源码。
