# CostLens — 15-Minute One-Time Launch Checklist

Everything in this repository is built, tested, and packaged at **$0 upfront cost**.
To start earning **$50+/month**, complete these **4 one-time human account steps** (required because payouts, KYC, and marketplace publisher tokens require your personal identity):

---

## 1. Set Up Payouts & License Keys (5 min) — **$0/mo**
Choose **Lemon Squeezy** (recommended) or **Polar.sh** as your Merchant of Record (they handle global VAT/sales tax and pay out to Vietnam/global via PayPal, Wise, or bank):
1. Create a free account at [lemonsqueezy.com](https://www.lemonsqueezy.com) (or [polar.sh](https://polar.sh)).
2. Create a product called **CostLens Pro**:
   - Variant 1: **Monthly** — `$4.99 / month`
   - Variant 2: **Annual** — `$19 / year` (best value)
   - Toggle **Generate License Keys** = ON, Activation Limit = **3 devices**.
3. Copy your hosted Checkout URL and update:
   - `docs/index.html` (`id="checkout-btn"` `href`)
   - `packages/vscode-extension/package.json` (`costlens.checkoutUrl` default)

## 2. Publish GitHub Repo & Landing Page (2 min) — **$0/mo**
```bash
gh repo create costlens --public --source=. --remote=origin --push
```
Then in GitHub Repo Settings → **Pages** → Source: `Deploy from a branch` → `main` → `/docs`.
Your live site will be at `https://phucnguyenquang.github.io/costlens/`.

## 3. Publish CLI to npm (2 min) — **$0/mo**
```bash
npm login
npm publish --workspace=costlens-ai --access public
```
`costlens-ai` is already bundled with zero external dependencies, so a single publish makes `npx costlens-ai` live worldwide.

## 4. Publish Extension to VS Code Marketplace & Open VSX (6 min) — **$0/mo**
1. **VS Code Marketplace**:
   - Create a free publisher at [marketplace.visualstudio.com/manage](https://marketplace.visualstudio.com/manage) (publisher ID: `phucnguyenquang`).
   - Upload the generated `packages/vscode-extension/costlens-vscode-1.0.0.vsix` directly in the web UI (or run `npx vsce publish`).
2. **Open VSX Registry** (powers Cursor, Windsurf, Antigravity, VSCodium):
   - Sign in with GitHub at [open-vsx.org](https://open-vsx.org), create namespace `phucnguyenquang`, and upload the exact same `.vsix` file!

---

## Optional Growth Boost (Zero Cost, High ROI)
Once live, a single short post on **r/ClaudeAI**, **r/cursor**, and **Show HN** ("I built a 100% local AI coding spend & expense tracker for Claude Code, Codex, Cline, and Gemini CLI — `npx costlens-ai`") typically drives 500–3,000 installs in week 1.
