import { priceUsageEvent } from './pricing';
import { AggregatedReport, UsageEvent } from './types';

function csvEscape(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportEventsToCsv(events: UsageEvent[]): string {
  const priced = events.map((e) => priceUsageEvent(e));
  const header = [
    'timestamp_iso',
    'date',
    'project',
    'agent',
    'model',
    'input_tokens',
    'output_tokens',
    'cache_read_tokens',
    'cache_write_tokens',
    'cost_usd',
    'cache_savings_usd',
    'session_id',
  ].join(',');

  const rows = priced.map((e) => {
    const iso = new Date(e.timestamp).toISOString();
    return [
      iso,
      iso.slice(0, 10),
      e.project,
      e.agent,
      e.model,
      e.inputTokens,
      e.outputTokens,
      e.cacheReadTokens,
      e.cacheWriteTokens,
      e.costUsd.toFixed(6),
      e.cacheSavingsUsd.toFixed(6),
      e.sessionId ?? '',
    ]
      .map(csvEscape)
      .join(',');
  });

  return [header, ...rows].join('\n');
}

export function exportReportToJson(report: AggregatedReport): string {
  return JSON.stringify(report, null, 2);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatUsd(amount: number): string {
  if (amount >= 100) return `$${amount.toFixed(2)}`;
  if (amount >= 1) return `$${amount.toFixed(2)}`;
  if (amount >= 0.01) return `$${amount.toFixed(3)}`;
  return `$${amount.toFixed(4)}`;
}

export function formatTokens(count: number): string {
  if (count >= 1_000_000_000) return `${(count / 1_000_000_000).toFixed(2)}B`;
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(2)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(count);
}

export interface ExpenseReportOptions {
  preparedBy?: string;
  organization?: string;
  periodLabel?: string;
}

export function exportExpenseReportHtml(
  report: AggregatedReport,
  options: ExpenseReportOptions = {}
): string {
  const generatedDate = new Date(report.generatedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const periodLabel = options.periodLabel || 'Last 30 Days / All Recorded Usage';
  const preparedBy = options.preparedBy || 'Developer';
  const organization = options.organization || '';

  const projectRows = report.byProject
    .map(
      (p) => `
      <tr>
        <td><strong>${escapeHtml(p.project)}</strong></td>
        <td>${escapeHtml(p.topModel)}</td>
        <td class="num">${formatTokens(p.totalTokens)}</td>
        <td class="num">${p.eventCount.toLocaleString()}</td>
        <td class="num green">${formatUsd(p.cacheSavingsUsd)}</td>
        <td class="num"><strong>${formatUsd(p.costUsd)}</strong></td>
      </tr>`
    )
    .join('');

  const modelRows = report.byModel
    .map(
      (m) => `
      <tr>
        <td>${escapeHtml(m.model)}</td>
        <td>${escapeHtml(m.provider)}</td>
        <td class="num">${formatTokens(m.totalTokens)}</td>
        <td class="num">${m.sharePercent.toFixed(1)}%</td>
        <td class="num"><strong>${formatUsd(m.costUsd)}</strong></td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI Coding Expense Report — CostLens</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
      color: #111827;
      background: #f9fafb;
      margin: 0;
      padding: 40px 24px;
      line-height: 1.5;
    }
    .sheet {
      max-width: 860px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 40px;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px solid #e5e7eb;
      padding-bottom: 24px;
      margin-bottom: 28px;
    }
    h1 { margin: 0 0 4px; font-size: 24px; letter-spacing: -0.02em; }
    .muted { color: #6b7280; font-size: 13px; }
    .meta { text-align: right; font-size: 13px; color: #374151; }
    .kpis {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      margin-bottom: 32px;
    }
    .kpi {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 10px;
      padding: 16px;
    }
    .kpi-label { font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi-val { font-size: 22px; font-weight: 700; margin-top: 4px; letter-spacing: -0.02em; }
    .green { color: #059669; }
    h2 { font-size: 15px; text-transform: uppercase; letter-spacing: 0.05em; color: #4b5563; margin: 28px 0 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #f3f4f6; }
    th { font-weight: 600; color: #6b7280; background: #f9fafb; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    footer {
      margin-top: 36px;
      padding-top: 16px;
      border-top: 1px solid #e5e7eb;
      font-size: 12px;
      color: #9ca3af;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { border: none; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <header>
      <div>
        <h1>AI Coding Usage &amp; Expense Report</h1>
        <div class="muted">${escapeHtml(periodLabel)}</div>
      </div>
      <div class="meta">
        <div><strong>Prepared by:</strong> ${escapeHtml(preparedBy)}</div>
        ${organization ? `<div><strong>Organization:</strong> ${escapeHtml(organization)}</div>` : ''}
        <div><strong>Generated:</strong> ${escapeHtml(generatedDate)}</div>
      </div>
    </header>

    <div class="kpis">
      <div class="kpi">
        <div class="kpi-label">Last 30 Days</div>
        <div class="kpi-val">${formatUsd(report.last30Days.costUsd)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">All-Time Total</div>
        <div class="kpi-val">${formatUsd(report.allTime.costUsd)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Cache Savings</div>
        <div class="kpi-val green">${formatUsd(report.allTime.cacheSavingsUsd)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Total Tokens</div>
        <div class="kpi-val">${formatTokens(report.allTime.totalTokens)}</div>
      </div>
    </div>

    <h2>Cost Attribution by Project</h2>
    <table>
      <thead>
        <tr>
          <th>Project</th>
          <th>Primary Model</th>
          <th class="num">Tokens</th>
          <th class="num">Requests</th>
          <th class="num">Cache Saved</th>
          <th class="num">Cost (USD)</th>
        </tr>
      </thead>
      <tbody>
        ${projectRows || '<tr><td colspan="6" class="muted">No project data recorded.</td></tr>'}
      </tbody>
    </table>

    <h2>Breakdown by Model</h2>
    <table>
      <thead>
        <tr>
          <th>Model</th>
          <th>Provider</th>
          <th class="num">Tokens</th>
          <th class="num">Share</th>
          <th class="num">Cost (USD)</th>
        </tr>
      </thead>
      <tbody>
        ${modelRows || '<tr><td colspan="5" class="muted">No model data recorded.</td></tr>'}
      </tbody>
    </table>

    <footer>
      <span>Generated locally by CostLens (100% private — no code or prompts uploaded)</span>
      <span>Costs estimated from published API token rates</span>
    </footer>
  </div>
</body>
</html>`;
}
