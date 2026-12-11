# Changelog

All notable changes to **CostLens** will be documented in this file.

## [1.0.0] - 2026-12-11
### Added
- **Core Engine (`@costlens/core`):**
  - Local log parsers for Claude Code (`~/.claude`), OpenAI Codex CLI (`~/.codex`), Cline, Roo Code, and Gemini CLI (`~/.gemini`).
  - Multi-provider token pricing engine (Anthropic, OpenAI, Google, DeepSeek, local/Ollama) with prompt cache savings calculation.
  - Project attribution, daily trend aggregation, model/agent breakdowns, and live hourly burn-rate computation.
  - Polar.sh and Lemon Squeezy license key validation with 7-day offline grace period.
  - CSV, JSON, and print-ready HTML/PDF expense report exporters.
- **CLI (`costlens-ai`):**
  - Zero-dependency standalone bundle runnable via `npx costlens-ai` with `--days`, `--watch`, `--csv`, `--html`, `--json`, and `--demo`.
- **VS Code / Cursor / Windsurf / Antigravity Extension (`costlens-vscode`):**
  - Live status bar spend ticker with hover summary and budget warning highlight.
  - Interactive Webview dashboard with daily spend chart, model share bars, per-project attribution, and Pro license activation flow.
- **Distribution & Monetization:**
  - Published to npm (`costlens-ai`), Open VSX (`phucnguyenquang.costlens-vscode`), VS Code Marketplace (`phucnguyenquang.costlens-vscode`), GitHub Releases (`v1.0.0`), and GitHub Pages (`docs/index.html`).
  - Connected live Polar.sh checkout (`$4.99/mo`) with automated `CL-` license key fulfillment.
