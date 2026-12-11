# CostLens — AI Coding Spend, Token & Expense Tracker

**Know exactly what your AI coding agents cost — right in your status bar. 100% local & private.**

CostLens reads local usage logs from **Claude Code**, **OpenAI Codex CLI**, **Cline**, **Roo Code**, and **Gemini CLI** directly on your machine — no API keys, no cloud sync, no code or prompts ever leave your computer.

Works in **VS Code, Cursor, Windsurf, Antigravity, and VSCodium**.

## Features

### Free Forever
- **Live Status Bar Spend Ticker** — See today's and 30-day AI spend at a glance (`$1.42 today · $18.60/30d`).
- **Multi-Agent Support** — Automatically detects Claude Code (`~/.claude`), Codex CLI (`~/.codex`), Cline, Roo Code, and Gemini CLI (`~/.gemini`).
- **Prompt Cache Efficiency** — See your exact cache hit rate and how much money prompt caching saved you.
- **Live Burn Rate & Model Breakdown** — Know which models drive your spend.

### CostLens Pro ($4.99/mo or $19/yr)
- **Full 30-Day & All-Time Analytics** — Interactive daily spend trend charts inside your editor.
- **Unlimited Per-Project Cost Attribution** — Track spend per repository or client project.
- **Budget Caps & Burn-Rate Alerts** — Get notified before a runaway agent session burns your budget.
- **1-Click Expense & Billing Reports** — Export itemized **CSV**, **JSON**, or **Print-ready HTML/PDF Expense Statements** for employer reimbursement or client invoicing.

## Prefer the Terminal?
Run CostLens without installing anything:
```bash
npx costlens-ai
```

## Privacy
CostLens is **100% local-first**. It reads only token-count metadata from local log files on your disk. The only optional network request is license key validation if you activate CostLens Pro.
