# AGENTS.md — CostLens Self-Earn Operating Manual

This file defines the mission, architecture, live distribution channels, release workflow, and rules for AI agents working on this repository.

## 1. Mission & North Star
- **Goal:** Sustainably self-earn **\$50+/month** (or above) to cover the owner's digital & AI subscription fees.
- **Hard Constraints:**
  - **\$0/month infrastructure cost** (100% local-first client code, static GitHub Pages, Merchant of Record takes % only on sales).
  - **Minimal human involvement** — agents handle engineering, testing, packaging, docs, and growth drafts; human handles only personal logins, 2FA, CAPTCHAs, and payout KYC.
  - **100% Privacy-First** — never upload user code, prompts, or local log contents. The only optional outbound call is license key validation against Polar.sh / Lemon Squeezy.

## 2. Live Production Channels (Public IDs Only — Never Commit Secrets)
- **GitHub Repo:** `https://github.com/phucnguyenquang/costlens`
- **Landing & Pricing Site (GitHub Pages `/docs`):** `https://phucnguyenquang.github.io/costlens/`
- **VS Code Marketplace:** `https://marketplace.visualstudio.com/items?itemName=phucnguyenquang.costlens-vscode` (Publisher ID: `phucnguyenquang`)
- **Open VSX Registry (Cursor / Windsurf / Antigravity / VSCodium):** `https://open-vsx.org/extension/phucnguyenquang/costlens-vscode`
- **npm CLI (`npx costlens-ai`):** `https://www.npmjs.com/package/costlens-ai`
- **Polar.sh Store (Merchant of Record):**
  - Organization: `CostLens` (`costlens`)
  - Organization ID: `4f4fb652-9866-49a4-9226-5b97ea28fe75`
  - Pro Monthly Product: `CostLens Pro` (`$4.99/mo`, License Keys benefit `CL-`, 3 activations)
  - Live Monthly Checkout: `https://buy.polar.sh/polar_cl_3MAnvB8PxnQV5tXfWQSRtWLZdxc2I3dtrj4kK3a16Gk`
  - Pro Annual Product: `CostLens Pro (Annual)` (`$19/yr`, save 68%, same `CL-` License Keys benefit)
  - Live Annual Checkout: `https://buy.polar.sh/polar_cl_hcsy8MAacd28FHCUqogeqoEPUEtCxsGT5IfbW0HUecm`

## 3. Repository Structure
```
Self-Earn/
├── AGENTS.md                 # This file — agent instructions & operating rules
├── ROADMAP.md                # Prioritized feature & growth backlog
├── REVENUE_LOG.md            # Monthly installs, MRR, and growth experiment tracker
├── CHANGELOG.md              # Release history
├── LAUNCH_CHECKLIST.md       # Reference checklist for account/payout setup
├── docs/index.html           # GitHub Pages landing & pricing site
└── packages/
    ├── core/                 # @costlens/core — parsers, pricing table, aggregator, license validator, exporters + tests
    ├── cli/                  # costlens-ai — standalone esbuild-bundled CLI (zero runtime deps)
    └── vscode-extension/     # costlens-vscode — VS Code / Cursor / Windsurf extension + Webview dashboard
```

## 4. Development & Verification Commands
```bash
npm run build                 # Build @costlens/core, bundle CLI, bundle VS Code extension
npm test                      # Run @costlens/core unit tests (node --test)
npm run typecheck --workspace=costlens-vscode
npm run cli -- --demo         # Verify CLI output with sample data
npm run package:vsix          # Package packages/vscode-extension/costlens-vscode-<ver>.vsix
```

## 5. Release Checklist (For Every Version Bump)
1. Update `version` in `packages/core/package.json`, `packages/cli/package.json`, and `packages/vscode-extension/package.json`.
2. Update `CHANGELOG.md` and `ROADMAP.md`.
3. Run `npm run build && npm test && npm run typecheck --workspace=costlens-vscode && npm run package:vsix`.
4. Commit and push to `origin main` (auto-deploys GitHub Pages from `/docs`).
5. Create GitHub Release (`gh release create vX.Y.Z packages/vscode-extension/costlens-vscode-X.Y.Z.vsix`).
6. Publish updates to:
   - **npm:** `npm publish --workspace=costlens-ai --access public`
   - **Open VSX:** `npx ovsx publish packages/vscode-extension/costlens-vscode-X.Y.Z.vsix` (using env `OVSX_PAT` — never commit token!)
   - **VS Code Marketplace:** Upload `.vsix` via publisher dashboard (or `vsce publish`).

## 6. Guardrails for Agents
- **Never commit** API keys, PATs, `OVSX_PAT`, `.env`, or customer data.
- **Keep bundles tiny:** `packages/cli` and `packages/vscode-extension` must stay bundled via `esbuild` with zero external runtime dependencies.
- **Always add unit tests** in `packages/core/src/__tests__/` whenever adding a new AI agent log parser or pricing rule.
- **Track progress:** Update `REVENUE_LOG.md` and `ROADMAP.md` after every release or growth check-in.
