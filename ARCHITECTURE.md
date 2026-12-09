# ARCHITECTURE.md — SillyTavern 架构总览

SillyTavern 采用 **单 Node.js Express 服务 + 双前端并存** 架构，在保持现有社区扩展与主题生态 100% 兼容的同时，演进新一代 SDD 前端。

## 系统拓扑

```text
Browser (/ Classic) ──▶ GET /                   ──▶ public/index.html + jQuery/ES Modules
Browser (/v2 Next) ──▶ GET /v2 & /v2/*         ──▶ public/v2/index.html (React 19 + Vite)
                        │
                        ├── GET  /csrf-token
                        ├── GET  /thumbnail?type=avatar&file=...
                        ├── POST /api/settings/*
                        ├── POST /api/characters/*
                        ├── POST /api/chats/*
                        └── POST /api/backends/chat-completions/generate (SSE)
```

## 分层职责

1. **Express 服务端 (`server.js`, `src/`)**：负责多用户/会话鉴权、CSRF 校验、文件系统持久化（角色卡 PNG、`.jsonl` 对话、设置 JSON、缩略图缓存）以及上游 LLM 代理与流式转发。
2. **经典前端 (`public/`)**：保留原有 DOM ID、全局变量与 `--SmartTheme*` 样式契约，确保历史插件与现有 Playwright 测试不受影响。
3. **新一代前端 (`ui-v2/` → `public/v2/`)**：以 [PRD.md](./PRD.md) 与 [ARCH.md](./ARCH.md) 为规范源头，通过三层 Design Tokens、CSS Grid 响应式外壳、虚拟列表 + 分块流式 Markdown 与原生 `<dialog>`/语义表单原语，彻底解决经典 UI 的性能、信息过载与无障碍瓶颈。

详细技术契约与接口定义请参阅 [ARCH.md](./ARCH.md)。