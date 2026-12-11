# CostLens Roadmap

North Star: **\$50+/month recurring revenue** (11+ monthly Pro subscribers or equivalent annual/team licenses) at **\$0/month server cost**.

---

## Completed — v1.0.0 (2026-12-11)
- [x] `@costlens/core`: Local log parsers for Claude Code, OpenAI Codex CLI, Cline, Roo Code, Gemini CLI
- [x] 2026 multi-provider model pricing table + prompt cache savings calculator
- [x] Polar.sh & Lemon Squeezy license key validator with 7-day offline grace
- [x] CSV, JSON, and print-ready HTML/PDF Expense Report exporters
- [x] Standalone `costlens-ai` CLI (`npx costlens-ai`) published to npm
- [x] VS Code / Cursor / Windsurf / Antigravity extension published to **VS Code Marketplace** & **Open VSX**
- [x] Live Polar.sh store (`$4.99/mo`, automatic `CL-` license keys) wired into extension & GitHub Pages

---

## Completed — v1.1.0 (2026-12-11)
- [x] **Annual Plan (`$19/yr`, Save 68%)** on Polar.sh + live button on landing page
- [x] **3 More Local Agent Parsers (now 8 total):** OpenCode, Aider, Continue.dev
- [x] **Updated 2026 Model Pricing:** Claude 4.5, GPT-6, Gemini 3/4 + `costlens.customModelPricing` overrides
- [x] **Shareable "AI Spend Card" (`npx costlens-ai --card`)** viral terminal card

## Next — v1.2.0 (Conversion & Distribution)
- [ ] **Team Pack (`$29/yr` for 5 seats)** on Polar.sh
- [ ] **In-Editor Screenshot / GIF Assets:** Add polished dashboard screenshots to Marketplace README (`packages/vscode-extension/README.md`) and `docs/index.html` to boost install conversion rate
- [ ] **Marketplace SEO Optimization:** Refine keywords, display title, and FAQ in `packages/vscode-extension/README.md` based on top VS Code search queries
- [ ] **Community Launch Posts (Drafts Ready):**
  - [ ] Show HN (`Show HN: CostLens – 100% local AI coding spend & expense tracker`)
  - [ ] `r/ClaudeAI`, `r/cursor`, `r/LocalLLaMA`, `r/vscode`
- [ ] **GitHub Action CI:** Automated `npm test` + VSIX build check on every push

## v1.3.0 (B2B / Agency Expansion)
- [ ] **Custom Hourly / Markup Billing Rules (Pro):** Let agencies export client invoices with custom AI cost pass-through rates
- [ ] **Custom Model Pricing Overrides:** Allow users to set custom enterprise/discounted token rates in VS Code settings
- [ ] **Weekly Spend Digest Notification:** Optional Monday morning summary in VS Code showing last week's spend & cache savings
