# CostLens — Local-First AI Coding Spend, Token & Expense Tracker

**Know exactly what your AI coding agents cost — right in your status bar and terminal. 100% local & private.**

[![npm version](https://img.shields.io/npm/v/costlens-ai?color=10b981)](https://www.npmjs.com/package/costlens-ai)
[![Open VSX](https://img.shields.io/open-vsx/v/phucnguyenquang/costlens-vscode?color=3b82f6)](https://open-vsx.org/extension/phucnguyenquang/costlens-vscode)
[![VS Code Marketplace](https://img.shields.io/visual-studio-marketplace/v/phucnguyenquang.costlens-vscode?color=007acc)](https://marketplace.visualstudio.com/items?itemName=phucnguyenquang.costlens-vscode)
[![License: MIT](https://img.shields.io/badge/License-MIT-gray.svg)](LICENSE)

CostLens reads local usage logs directly on your machine — **no API keys, no cloud sync, no code or prompts ever leave your computer**.

Works in **VS Code, Cursor, Windsurf, Antigravity, VSCodium**, and any terminal.

---

## Quick Start

### Terminal CLI (Zero Install)
```bash
npx costlens-ai          # Full AI spend & cache savings report
npx costlens-ai --card   # Compact shareable AI Spend Card
npx costlens-ai --watch  # Live-refreshing terminal dashboard
```

### IDE Extension
- **VS Code:** [Install from Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=phucnguyenquang.costlens-vscode)
- **Cursor / Windsurf / Antigravity / VSCodium:** [Install from Open VSX Registry](https://open-vsx.org/extension/phucnguyenquang/costlens-vscode)
- **Direct `.vsix` download:** [GitHub Releases](https://github.com/phucnguyenquang/costlens/releases)

---

## Supported AI Coding Agents (8 Local Parsers)
1. **Claude Code** (`~/.claude/projects/**/*.jsonl`)
2. **OpenAI Codex CLI** (`~/.codex/sessions/**/*.jsonl`)
3. **Cline** (VS Code / Cursor / Windsurf `globalStorage`)
4. **Roo Code** (VS Code / Cursor / Windsurf `globalStorage`)
5. **Gemini CLI** (`~/.gemini/tmp/**/chats/*.json`)
6. **OpenCode** (`~/.local/share/opencode/storage/message/**/*.json`)
7. **Aider** (`.aider.chat.history.md`)
8. **Continue.dev** (`~/.continue/dev_data/**/*.jsonl`)

---

## Features

### Free Forever
- Live status bar cost ticker (`$1.42 today · $18.60/30d`)
- All 8 local AI agent parsers + 2026 model pricing table (Claude 4.5 / 4, GPT-6 / 5, Gemini 4 / 3 / 2.5, DeepSeek, Ollama)
- Prompt-cache hit rate & exact dollar savings calculator
- Live hourly burn rate & model breakdown
- Open-source `npx costlens-ai` CLI

### [CostLens Pro](https://phucnguyenquang.github.io/costlens/#pricing) (`$4.99/mo` or `$19/yr` — save 68%)
- Full 30-day & all-time interactive spend trend charts
- Unlimited per-project / per-client cost attribution
- Daily & monthly budget cap alerts
- 1-click **CSV**, **JSON**, and **Print-ready HTML/PDF Expense Reports** for employer reimbursement or client billing
- Custom model pricing overrides (`costlens.customModelPricing`)
- Activates on up to 3 machines (offline-friendly with 7-day grace cache)

---

## Privacy
CostLens is **100% local-first**. It parses only token-count metadata from local log files on your disk. The only optional outbound request is license key validation if you activate CostLens Pro.

## Development
```bash
npm install
npm run build
npm test
npm run cli -- --demo
npm run package:vsix
```
