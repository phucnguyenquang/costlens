#!/usr/bin/env node
import * as fs from 'fs';
import * as path from 'path';
import {
  aggregateUsage,
  AggregatedReport,
  exportEventsToCsv,
  exportExpenseReportHtml,
  exportReportToJson,
  formatTokens,
  formatUsd,
  scanAllLocalUsage,
  UsageEvent,
} from '@costlens/core';

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  white: '\x1b[37m',
  gray: '\x1b[90m',
};

function c(color: keyof typeof ANSI, text: string): string {
  return `${ANSI[color]}${text}${ANSI.reset}`;
}

function padRight(str: string, len: number): string {
  return str.length >= len ? str.slice(0, len - 1) + '…' : str + ' '.repeat(len - str.length);
}

function padLeft(str: string, len: number): string {
  return str.length >= len ? str : ' '.repeat(len - str.length) + str;
}

function makeDemoEvents(): UsageEvent[] {
  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;
  return [
    {
      id: 'demo-1',
      timestamp: now - 15 * 60 * 1000,
      agent: 'claude-code',
      model: 'claude-sonnet-4',
      project: 'checkout-api',
      inputTokens: 42_000,
      outputTokens: 6_800,
      cacheReadTokens: 680_000,
      cacheWriteTokens: 45_000,
    },
    {
      id: 'demo-2',
      timestamp: now - 2 * hour,
      agent: 'codex-cli',
      model: 'gpt-5',
      project: 'checkout-api',
      inputTokens: 28_000,
      outputTokens: 4_200,
      cacheReadTokens: 210_000,
      cacheWriteTokens: 0,
    },
    {
      id: 'demo-3',
      timestamp: now - 1 * day,
      agent: 'cline',
      model: 'claude-opus-4',
      project: 'mobile-app',
      inputTokens: 35_000,
      outputTokens: 5_100,
      cacheReadTokens: 420_000,
      cacheWriteTokens: 30_000,
    },
    {
      id: 'demo-4',
      timestamp: now - 3 * day,
      agent: 'gemini-cli',
      model: 'gemini-2.5-pro',
      project: 'docs-site',
      inputTokens: 90_000,
      outputTokens: 12_000,
      cacheReadTokens: 310_000,
      cacheWriteTokens: 0,
    },
  ];
}

function renderReport(report: AggregatedReport, isDemo: boolean): string {
  const lines: string[] = [];
  lines.push('');
  lines.push(
    `  ${c('bold', 'CostLens')} ${c('dim', '— Local-First AI Coding Spend Tracker')}${
      isDemo ? ` ${c('yellow', '[DEMO DATA]')}` : ''
    }`
  );
  lines.push(`  ${c('gray', '─'.repeat(62))}`);

  const cachePct = `${(report.allTime.cacheHitRate * 100).toFixed(1)}%`;
  lines.push(
    `  ${padRight('Today:', 14)} ${c('bold', padRight(formatUsd(report.today.costUsd), 12))} ` +
      `${c('gray', '│')}  ${padRight('Last 7d:', 10)} ${c('bold', padRight(formatUsd(report.last7Days.costUsd), 12))}`
  );
  lines.push(
    `  ${padRight('Last 30d:', 14)} ${c('bold', padRight(formatUsd(report.last30Days.costUsd), 12))} ` +
      `${c('gray', '│')}  ${padRight('All-Time:', 10)} ${c('bold', padRight(formatUsd(report.allTime.costUsd), 12))}`
  );
  lines.push(
    `  ${padRight('Cache Saved:', 14)} ${c('green', padRight(formatUsd(report.allTime.cacheSavingsUsd), 12))} ` +
      `${c('gray', '│')}  ${padRight('Hit Rate:', 10)} ${c('cyan', padRight(cachePct, 12))}`
  );
  lines.push(
    `  ${padRight('Burn Rate:', 14)} ${c('yellow', padRight(`${formatUsd(report.hourlyBurnRateUsd)}/hr`, 12))} ` +
      `${c('gray', '│')}  ${padRight('Tokens:', 10)} ${padRight(formatTokens(report.allTime.totalTokens), 12)}`
  );

  if (report.byProject.length === 0) {
    lines.push('');
    lines.push(`  ${c('yellow', 'No local AI coding logs detected yet.')}`);
    lines.push(
      `  ${c('dim', 'Supported: Claude Code (~/.claude), Codex (~/.codex), Cline, Roo Code, Gemini CLI (~/.gemini)')}`
    );
    lines.push(`  ${c('dim', 'Tip: Run')} ${c('cyan', 'costlens --demo')} ${c('dim', 'to preview with sample data.')}`);
  } else {
    lines.push('');
    lines.push(`  ${c('bold', 'Top Projects')}`);
    lines.push(
      `  ${c('gray', `${padRight('Project', 24)} ${padLeft('Tokens', 10)} ${padLeft('Saved', 10)} ${padLeft('Cost', 12)}`)}`
    );
    for (const p of report.byProject.slice(0, 8)) {
      lines.push(
        `  ${padRight(p.project, 24)} ${padLeft(formatTokens(p.totalTokens), 10)} ${c(
          'green',
          padLeft(formatUsd(p.cacheSavingsUsd), 10)
        )} ${c('bold', padLeft(formatUsd(p.costUsd), 12))}`
      );
    }

    lines.push('');
    lines.push(`  ${c('bold', 'Top Models')}`);
    lines.push(
      `  ${c('gray', `${padRight('Model', 24)} ${padLeft('Provider', 10)} ${padLeft('Share', 10)} ${padLeft('Cost', 12)}`)}`
    );
    for (const m of report.byModel.slice(0, 6)) {
      lines.push(
        `  ${padRight(m.model, 24)} ${padLeft(m.provider, 10)} ${padLeft(
          `${m.sharePercent.toFixed(1)}%`,
          10
        )} ${c('bold', padLeft(formatUsd(m.costUsd), 12))}`
      );
    }

    lines.push('');
    lines.push(
      `  ${c('dim', 'Agents detected:')} ${report.detectedAgents.join(', ')} (${report.allTime.eventCount} API turns)`
    );
  }

  lines.push(`  ${c('gray', '─'.repeat(62))}`);
  lines.push(
    `  ${c('dim', 'Live status bar + charts + PDF expense reports:')} ${c('cyan', 'Install "CostLens" in VS Code / Cursor')}`
  );
  lines.push('');
  return lines.join('\n');
}

function renderShareCard(report: AggregatedReport, isDemo: boolean): string {
  const topModel = report.byModel[0]?.model ?? 'N/A';
  const topProject = report.byProject[0]?.project ?? 'N/A';
  const agents = report.detectedAgents.length > 0 ? report.detectedAgents.join(', ') : 'none yet';
  const hitRate = `${(report.allTime.cacheHitRate * 100).toFixed(1)}%`;

  const w = 56;
  const line = (label: string, val: string) => {
    const valWidth = w - 25;
    const clipped = val.length > valWidth ? val.slice(0, valWidth - 1) + '…' : val;
    const inner = `  ${padRight(label, 19)} ${padLeft(clipped, valWidth)}  `;
    return `  │${inner}│`;
  };

  return [
    '',
    `  ╭${'─'.repeat(w - 2)}╮`,
    `  │${padRight(`  CostLens AI Spend Card${isDemo ? ' [DEMO]' : ''}`, w - 2)}│`,
    `  ├${'─'.repeat(w - 2)}┤`,
    line('30-Day AI Spend', formatUsd(report.last30Days.costUsd)),
    line('Today', formatUsd(report.today.costUsd)),
    line('Cache Saved', `${formatUsd(report.allTime.cacheSavingsUsd)} (${hitRate})`),
    line('Total Tokens', formatTokens(report.allTime.totalTokens)),
    line('Top Model', topModel),
    line('Top Project', topProject),
    line('Agents', agents),
    `  ├${'─'.repeat(w - 2)}┤`,
    `  │${padRight('  Run yours: npx costlens-ai --card', w - 2)}│`,
    `  ╰${'─'.repeat(w - 2)}╯`,
    '',
  ].join('\n');
}

function parseArgs(argv: string[]) {
  const args = {
    json: false,
    demo: false,
    watch: false,
    card: false,
    help: false,
    days: 0,
    csvPath: '',
    htmlPath: '',
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--demo') args.demo = true;
    else if (a === '--watch' || a === '-w') args.watch = true;
    else if (a === '--card') args.card = true;
    else if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--days' && argv[i + 1]) args.days = Number(argv[++i]) || 0;
    else if (a === '--csv' && argv[i + 1]) args.csvPath = argv[++i];
    else if (a === '--html' && argv[i + 1]) args.htmlPath = argv[++i];
  }
  return args;
}

function printHelp(): void {
  console.log(`
CostLens CLI — Local-first AI Coding Spend & Token Tracker

Usage:
  npx costlens-ai [options]

Options:
  --days <n>       Only scan logs from the last N days
  --card           Print a compact shareable AI Spend Card
  --json           Output full aggregated report as JSON
  --csv <file>     Export itemized usage events to CSV
  --html <file>    Export print-ready HTML/PDF expense report
  --watch, -w      Live-refresh terminal dashboard every 5 seconds
  --demo           Preview dashboard with sample multi-agent data
  --help, -h       Show this help message
`);
}

function runOnce(args: ReturnType<typeof parseArgs>): void {
  const sinceMs = args.days > 0 ? Date.now() - args.days * 24 * 60 * 60 * 1000 : 0;
  const events = args.demo ? makeDemoEvents() : scanAllLocalUsage({ sinceMs });
  const report = aggregateUsage(events);

  if (args.csvPath) {
    const out = path.resolve(args.csvPath);
    fs.writeFileSync(out, exportEventsToCsv(events), 'utf8');
    console.log(`Exported CSV (${events.length} events) -> ${out}`);
  }

  if (args.htmlPath) {
    const out = path.resolve(args.htmlPath);
    fs.writeFileSync(out, exportExpenseReportHtml(report), 'utf8');
    console.log(`Exported Expense Report HTML -> ${out}`);
  }

  if (args.json) {
    console.log(exportReportToJson(report));
    return;
  }

  if (args.card) {
    console.log(renderShareCard(report, args.demo));
    return;
  }

  if (!args.csvPath && !args.htmlPath) {
    console.log(renderReport(report, args.demo));
  }
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  if (args.watch) {
    const tick = () => {
      process.stdout.write('\x1Bc');
      runOnce(args);
      console.log(c('gray', `  Watching live... updated ${new Date().toLocaleTimeString()} (Ctrl+C to exit)`));
    };
    tick();
    setInterval(tick, 5000);
    return;
  }

  runOnce(args);
}

main();
