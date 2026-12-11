import { AggregatedReport, formatTokens, formatUsd } from '@costlens/core';

export interface DashboardRenderOptions {
  isPro: boolean;
  checkoutUrl: string;
  dailyBudgetUsd: number;
  monthlyBudgetUsd: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderDashboardHtml(report: AggregatedReport, opts: DashboardRenderOptions): string {
  const series = opts.isPro ? report.dailySeries.slice(-30) : report.dailySeries.slice(-7);
  const maxDaily = Math.max(...series.map((d) => d.costUsd), 0.01);

  const chartBars = series
    .map((d) => {
      const pct = Math.max(4, Math.round((d.costUsd / maxDaily) * 100));
      const label = d.date.slice(5); // MM-DD
      return `
        <div class="bar-col" title="${escapeHtml(d.date)}: ${formatUsd(d.costUsd)} (${formatTokens(d.totalTokens)} tokens)">
          <div class="bar-track">
            <div class="bar-fill" style="height:${pct}%"></div>
          </div>
          <div class="bar-label">${escapeHtml(label)}</div>
        </div>`;
    })
    .join('');

  const projectRows = (opts.isPro ? report.byProject : report.byProject.slice(0, 3))
    .map(
      (p) => `
      <tr>
        <td><strong>${escapeHtml(p.project)}</strong></td>
        <td class="muted">${escapeHtml(p.topModel)}</td>
        <td class="num">${formatTokens(p.totalTokens)}</td>
        <td class="num green">${formatUsd(p.cacheSavingsUsd)}</td>
        <td class="num"><strong>${formatUsd(p.costUsd)}</strong></td>
      </tr>`
    )
    .join('');

  const modelBars = report.byModel
    .slice(0, 6)
    .map(
      (m) => `
      <div class="model-row">
        <div class="model-head">
          <span><strong>${escapeHtml(m.model)}</strong> <span class="muted">· ${escapeHtml(m.provider)}</span></span>
          <span class="num"><strong>${formatUsd(m.costUsd)}</strong> <span class="muted">(${m.sharePercent.toFixed(1)}%)</span></span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${Math.max(2, Math.min(100, m.sharePercent))}%"></div>
        </div>
      </div>`
    )
    .join('');

  const budgetPct =
    opts.monthlyBudgetUsd > 0
      ? Math.min(100, Math.round((report.last30Days.costUsd / opts.monthlyBudgetUsd) * 100))
      : 0;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CostLens Dashboard</title>
  <style>
    :root {
      --bg: var(--vscode-editor-background, #111216);
      --fg: var(--vscode-editor-foreground, #e5e7eb);
      --muted: var(--vscode-descriptionForeground, #9ca3af);
      --card: var(--vscode-sideBar-background, rgba(255,255,255,0.03));
      --border: var(--vscode-panel-border, rgba(255,255,255,0.1));
      --accent: var(--vscode-textLink-foreground, #3b82f6);
      --green: #10b981;
      --warn: #f59e0b;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 28px 40px;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif;
      background: var(--bg);
      color: var(--fg);
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 24px;
    }
    .title-group h1 { margin: 0; font-size: 20px; letter-spacing: -0.02em; display: flex; align-items: center; gap: 8px; }
    .badge {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid var(--border);
      color: var(--muted);
    }
    .badge.pro { background: rgba(16, 185, 129, 0.15); color: var(--green); border-color: rgba(16, 185, 129, 0.4); }
    .subtitle { font-size: 12px; color: var(--muted); margin-top: 2px; }
    .actions { display: flex; gap: 8px; flex-wrap: wrap; }
    button {
      background: var(--card);
      color: var(--fg);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
    }
    button:hover { border-color: var(--accent); }
    button.primary {
      background: var(--accent);
      color: #fff;
      border-color: transparent;
    }
    .kpis {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 16px;
    }
    .kpi-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); }
    .kpi-val { font-size: 24px; font-weight: 700; margin-top: 4px; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
    .kpi-sub { font-size: 12px; color: var(--muted); margin-top: 4px; }
    .green { color: var(--green); }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 16px;
      margin-bottom: 16px;
    }
    h2 {
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted);
      margin: 0 0 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .chart {
      display: flex;
      align-items: flex-end;
      gap: 6px;
      height: 150px;
      padding-top: 8px;
    }
    .bar-col {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      height: 100%;
      min-width: 14px;
    }
    .bar-track {
      flex: 1;
      width: 100%;
      display: flex;
      align-items: flex-end;
      justify-content: center;
    }
    .bar-fill {
      width: 75%;
      max-width: 28px;
      background: var(--accent);
      border-radius: 4px 4px 0 0;
      opacity: 0.88;
      transition: opacity 0.15s;
    }
    .bar-col:hover .bar-fill { opacity: 1; }
    .bar-label {
      font-size: 10px;
      color: var(--muted);
      margin-top: 6px;
      white-space: nowrap;
      overflow: hidden;
    }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid var(--border); }
    th { font-size: 11px; color: var(--muted); font-weight: 600; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .muted { color: var(--muted); }
    .model-row { margin-bottom: 12px; }
    .model-head { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px; }
    .progress-track { height: 6px; background: rgba(128,128,128,0.18); border-radius: 999px; overflow: hidden; }
    .progress-fill { height: 100%; background: var(--accent); border-radius: 999px; }
    .pro-banner {
      margin-top: 16px;
      padding: 16px 18px;
      border-radius: 10px;
      border: 1px solid rgba(59, 130, 246, 0.35);
      background: rgba(59, 130, 246, 0.08);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }
    .empty { color: var(--muted); font-size: 13px; padding: 20px 0; text-align: center; }
  </style>
</head>
<body>
  <div class="header">
    <div class="title-group">
      <h1>CostLens <span class="badge ${opts.isPro ? 'pro' : ''}">${opts.isPro ? 'PRO' : 'FREE'}</span></h1>
      <div class="subtitle">
        100% Local &amp; Private · Agents detected: ${
          report.detectedAgents.length > 0 ? escapeHtml(report.detectedAgents.join(', ')) : 'None yet'
        }
      </div>
    </div>
    <div class="actions">
      <button onclick="send('refresh')">↻ Refresh</button>
      <button onclick="send('export', 'csv')">Export CSV ${opts.isPro ? '' : '🔒'}</button>
      <button onclick="send('export', 'html')">Expense PDF/HTML ${opts.isPro ? '' : '🔒'}</button>
      ${
        opts.isPro
          ? ''
          : `<button onclick="send('activate')">Enter Key</button>
             <button class="primary" onclick="send('upgrade')">Upgrade to Pro — $4.99/mo</button>`
      }
    </div>
  </div>

  <div class="kpis">
    <div class="card">
      <div class="kpi-label">Today</div>
      <div class="kpi-val">${formatUsd(report.today.costUsd)}</div>
      <div class="kpi-sub">${formatTokens(report.today.totalTokens)} tokens · ${report.today.eventCount} turns</div>
    </div>
    <div class="card">
      <div class="kpi-label">Last 30 Days</div>
      <div class="kpi-val">${formatUsd(report.last30Days.costUsd)}</div>
      <div class="kpi-sub">${
        opts.monthlyBudgetUsd > 0 ? `${budgetPct}% of ${formatUsd(opts.monthlyBudgetUsd)} budget` : `${formatTokens(report.last30Days.totalTokens)} tokens`
      }</div>
    </div>
    <div class="card">
      <div class="kpi-label">Cache Savings</div>
      <div class="kpi-val green">${formatUsd(report.allTime.cacheSavingsUsd)}</div>
      <div class="kpi-sub">${(report.allTime.cacheHitRate * 100).toFixed(1)}% cache hit rate</div>
    </div>
    <div class="card">
      <div class="kpi-label">Live Burn Rate</div>
      <div class="kpi-val">${formatUsd(report.hourlyBurnRateUsd)}/hr</div>
      <div class="kpi-sub">All-time: ${formatUsd(report.allTime.costUsd)}</div>
    </div>
  </div>

  <div class="grid-2">
    <div class="card">
      <h2>Daily Spend Trend <span>${opts.isPro ? 'Last 30 days' : 'Last 7 days (Pro: 30d)'}</span></h2>
      ${
        series.length > 0
          ? `<div class="chart">${chartBars}</div>`
          : `<div class="empty">No local AI usage logs found yet.<br/>Use Claude Code, Codex CLI, Cline, Roo Code, or Gemini CLI and hit Refresh.</div>`
      }
    </div>
    <div class="card">
      <h2>Spend by Model <span>All-time share</span></h2>
      ${modelBars || `<div class="empty">No model data recorded yet.</div>`}
    </div>
  </div>

  <div class="card">
    <h2>Cost Attribution by Project <span>${opts.isPro ? `${report.byProject.length} projects` : 'Top 3 (Pro: All projects)'}</span></h2>
    <table>
      <thead>
        <tr>
          <th>Project</th>
          <th>Primary Model</th>
          <th class="num">Tokens</th>
          <th class="num">Cache Saved</th>
          <th class="num">Cost (USD)</th>
        </tr>
      </thead>
      <tbody>
        ${projectRows || `<tr><td colspan="5" class="empty">No project data recorded yet.</td></tr>`}
      </tbody>
    </table>
  </div>

  ${
    opts.isPro
      ? ''
      : `<div class="pro-banner">
          <div>
            <strong>Unlock CostLens Pro ($4.99/mo or $19/yr)</strong>
            <div class="subtitle">Full 30-day &amp; all-time history, unlimited project attribution, daily/monthly budget alerts, and 1-click CSV &amp; PDF Expense Reports for client billing or employer reimbursement.</div>
          </div>
          <button class="primary" onclick="send('upgrade')">Get License Key →</button>
        </div>`
  }

  <script>
    const vscode = acquireVsCodeApi();
    function send(type, format) {
      vscode.postMessage({ type, format });
    }
  </script>
</body>
</html>`;
}
