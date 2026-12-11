# CostLens — Self-Earning Micro-Product Suite

**Goal:** Sustainably earn **\$50+/month** with **\$0 upfront cost** and minimal ongoing maintenance.

## Strategy
Instead of building a standalone web app with zero organic traffic, **CostLens** ships directly onto **three free, high-intent developer distribution channels**:

1. **VS Code Marketplace** (free to publish, built-in editor search traffic)
2. **Open VSX Registry** (free to publish — serves Cursor, Windsurf, Antigravity, VSCodium)
3. **npm (`npx costlens-ai`) + GitHub** (zero-install CLI that funnels users to the IDE extension & Pro tier)

## Revenue Math
- **Free Tier:** Live status bar cost ticker, 5 local AI agent parsers (Claude Code, Codex CLI, Cline, Roo Code, Gemini CLI), today/7-day breakdown, cache hit rate.
- **Pro Tier (\$4.99/mo or \$19/yr via Lemon Squeezy / Polar.sh):**
  - 30-day & all-time trend charts
  - Unlimited per-project / per-client cost attribution
  - Daily & monthly budget cap alerts
  - 1-click CSV, JSON & print-ready PDF/HTML Expense Reports
- **Target:** Just **11 Pro subscribers** (or ~3 annual licenses/month) = **\$55+/month** at **\$0/month server cost**.

## Monorepo Structure
- `packages/core` — Shared local log parsers, 2026 model pricing table, cache savings calculator, Lemon Squeezy / Polar license validator, CSV/JSON/HTML exporters.
- `packages/cli` — `npx costlens-ai` terminal tool.
- `packages/vscode-extension` — VS Code / Cursor / Windsurf / Antigravity extension + Webview dashboard.
- `docs/index.html` — Static GitHub Pages landing page & pricing page.
- `LAUNCH_CHECKLIST.md` — 15-minute one-time human setup guide to go live and receive payouts.

## Commands
```bash
npm install
npm run build
npm test
npm run cli -- --demo
npm run package:vsix
```
