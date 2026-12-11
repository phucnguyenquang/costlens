import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import {
  activateLemonSqueezyKey,
  aggregateUsage,
  AggregatedReport,
  CustomPricingOverrides,
  exportEventsToCsv,
  exportExpenseReportHtml,
  exportReportToJson,
  formatTokens,
  formatUsd,
  isProActive,
  LicenseState,
  needsRevalidation,
  revalidateLemonSqueezyKey,
  scanAllLocalUsage,
  UsageEvent,
  validatePolarKey,
} from '@costlens/core';
import { renderDashboardHtml } from './dashboard';

const LICENSE_STORAGE_KEY = 'costlens.licenseState.v1';

let statusBarItem: vscode.StatusBarItem | undefined;
let dashboardPanel: vscode.WebviewPanel | undefined;
let refreshTimer: NodeJS.Timeout | undefined;
let latestEvents: UsageEvent[] = [];
let latestReport: AggregatedReport | undefined;
let alertedDailyBudget = false;
let alertedMonthlyBudget = false;

function getLicenseState(context: vscode.ExtensionContext): LicenseState {
  return (
    context.globalState.get<LicenseState>(LICENSE_STORAGE_KEY) ?? {
      tier: 'free',
      status: 'unlicensed',
    }
  );
}

async function saveLicenseState(context: vscode.ExtensionContext, state: LicenseState): Promise<void> {
  await context.globalState.update(LICENSE_STORAGE_KEY, state);
}

function getConfig() {
  const cfg = vscode.workspace.getConfiguration('costlens');
  return {
    refreshIntervalSeconds: Math.max(10, cfg.get<number>('refreshIntervalSeconds', 30)),
    dailyBudgetUsd: Math.max(0, cfg.get<number>('dailyBudgetUsd', 0)),
    monthlyBudgetUsd: Math.max(0, cfg.get<number>('monthlyBudgetUsd', 50)),
    checkoutUrl: cfg.get<string>('checkoutUrl', 'https://buy.polar.sh/polar_cl_3MAnvB8PxnQV5tXfWQSRtWLZdxc2I3dtrj4kK3a16Gk'),
    licenseProvider: cfg.get<'lemonsqueezy' | 'polar'>('licenseProvider', 'polar'),
    polarOrganizationId: cfg.get<string>('polarOrganizationId', '4f4fb652-9866-49a4-9226-5b97ea28fe75'),
    customModelPricing: cfg.get<CustomPricingOverrides>('customModelPricing', {}),
  };
}

function updateStatusBar(report: AggregatedReport, isPro: boolean): void {
  if (!statusBarItem) return;

  const cfg = getConfig();
  const todayStr = formatUsd(report.today.costUsd);
  const monthStr = formatUsd(report.last30Days.costUsd);

  statusBarItem.text = `$(pulse) ${todayStr} today · ${monthStr}/30d`;

  const md = new vscode.MarkdownString();
  md.isTrusted = true;
  md.appendMarkdown(`**CostLens** ${isPro ? '*(Pro)*' : '*(Free)*'}\n\n`);
  md.appendMarkdown(`- **Today:** ${todayStr} (${formatTokens(report.today.totalTokens)} tokens)\n`);
  md.appendMarkdown(`- **Last 7 days:** ${formatUsd(report.last7Days.costUsd)}\n`);
  md.appendMarkdown(`- **Last 30 days:** ${monthStr}\n`);
  md.appendMarkdown(
    `- **Cache Saved:** ${formatUsd(report.allTime.cacheSavingsUsd)} (${(
      report.allTime.cacheHitRate * 100
    ).toFixed(1)}% hit rate)\n`
  );
  md.appendMarkdown(`- **Burn Rate:** ${formatUsd(report.hourlyBurnRateUsd)}/hr\n\n`);
  md.appendMarkdown(`*Click to open full AI Spend Dashboard*`);
  statusBarItem.tooltip = md;

  const overDaily = cfg.dailyBudgetUsd > 0 && report.today.costUsd >= cfg.dailyBudgetUsd;
  const overMonthly = cfg.monthlyBudgetUsd > 0 && report.last30Days.costUsd >= cfg.monthlyBudgetUsd;

  if (overDaily || overMonthly) {
    statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
  } else {
    statusBarItem.backgroundColor = undefined;
  }

  // Pro budget alerts (once per session per threshold)
  if (isPro) {
    if (overDaily && !alertedDailyBudget) {
      alertedDailyBudget = true;
      vscode.window.showWarningMessage(
        `CostLens Budget Alert: Today's AI spend (${todayStr}) exceeded your daily cap of ${formatUsd(
          cfg.dailyBudgetUsd
        )}.`
      );
    }
    if (overMonthly && !alertedMonthlyBudget) {
      alertedMonthlyBudget = true;
      vscode.window.showWarningMessage(
        `CostLens Budget Alert: 30-day AI spend (${monthStr}) exceeded your monthly cap of ${formatUsd(
          cfg.monthlyBudgetUsd
        )}.`
      );
    }
  }
}

function refreshData(context: vscode.ExtensionContext): void {
  try {
    const cfg = getConfig();
    const workspaceAiderFiles = (vscode.workspace.workspaceFolders ?? []).map((f) =>
      path.join(f.uri.fsPath, '.aider.chat.history.md')
    );
    const aiderHistoryFiles = [path.join(os.homedir(), '.aider.chat.history.md'), ...workspaceAiderFiles];
    latestEvents = scanAllLocalUsage({ aiderHistoryFiles });
    latestReport = aggregateUsage(latestEvents, Date.now(), cfg.customModelPricing);
    const license = getLicenseState(context);
    const isPro = isProActive(license);

    updateStatusBar(latestReport, isPro);

    if (dashboardPanel) {
      dashboardPanel.webview.html = renderDashboardHtml(latestReport, {
        isPro,
        checkoutUrl: cfg.checkoutUrl,
        dailyBudgetUsd: cfg.dailyBudgetUsd,
        monthlyBudgetUsd: cfg.monthlyBudgetUsd,
      });
    }
  } catch (err) {
    console.error('[CostLens] Failed to scan local logs:', err);
  }
}

async function handleExport(context: vscode.ExtensionContext, format?: 'csv' | 'html' | 'json'): Promise<void> {
  const license = getLicenseState(context);
  const cfg = getConfig();
  if (!isProActive(license)) {
    const choice = await vscode.window.showInformationMessage(
      'Expense report exports (CSV, JSON, Print-ready PDF/HTML) are a CostLens Pro feature ($4.99/mo or $19/yr).',
      'Upgrade to Pro',
      'Enter License Key'
    );
    if (choice === 'Upgrade to Pro') {
      vscode.env.openExternal(vscode.Uri.parse(cfg.checkoutUrl));
    } else if (choice === 'Enter License Key') {
      await vscode.commands.executeCommand('costlens.activateLicense');
    }
    return;
  }

  if (!latestReport) {
    refreshData(context);
  }
  if (!latestReport) return;

  let chosen = format;
  if (!chosen) {
    const pick = await vscode.window.showQuickPick(
      [
        { label: 'Expense Report (HTML / Print to PDF)', value: 'html' as const },
        { label: 'Itemized Usage (CSV for Excel / Accounting)', value: 'csv' as const },
        { label: 'Structured Summary (JSON)', value: 'json' as const },
      ],
      { placeHolder: 'Select export format' }
    );
    if (!pick) return;
    chosen = pick.value;
  }

  const ext = chosen;
  const defaultName = `costlens-report-${new Date().toISOString().slice(0, 10)}.${ext}`;
  const uri = await vscode.window.showSaveDialog({
    defaultUri: vscode.Uri.file(path.join(os.homedir(), 'Desktop', defaultName)),
    filters: { [ext.toUpperCase()]: [ext] },
  });
  if (!uri) return;

  let content = '';
  if (chosen === 'csv') {
    content = exportEventsToCsv(latestEvents);
  } else if (chosen === 'json') {
    content = exportReportToJson(latestReport);
  } else {
    content = exportExpenseReportHtml(latestReport, {
      preparedBy: os.userInfo().username,
    });
  }

  fs.writeFileSync(uri.fsPath, content, 'utf8');
  const openBtn = chosen === 'html' ? 'Open in Browser' : 'Reveal File';
  const res = await vscode.window.showInformationMessage(`CostLens exported report to ${uri.fsPath}`, openBtn);
  if (res === 'Open in Browser') {
    vscode.env.openExternal(vscode.Uri.file(uri.fsPath));
  } else if (res === 'Reveal File') {
    vscode.commands.executeCommand('revealFileInOS', uri);
  }
}

async function handleActivateLicense(context: vscode.ExtensionContext): Promise<void> {
  const key = await vscode.window.showInputBox({
    prompt: 'Enter your CostLens Pro license key',
    placeHolder: 'XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX',
    ignoreFocusOut: true,
  });
  if (!key) return;

  const cfg = getConfig();
  await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: 'Validating CostLens Pro license...' },
    async () => {
      const state =
        cfg.licenseProvider === 'polar' && cfg.polarOrganizationId
          ? await validatePolarKey(key, cfg.polarOrganizationId)
          : await activateLemonSqueezyKey(key);

      if (state.status === 'active') {
        await saveLicenseState(context, state);
        refreshData(context);
        vscode.window.showInformationMessage('CostLens Pro activated! All analytics and export features are unlocked.');
      } else {
        vscode.window.showErrorMessage(
          'Invalid or expired license key. Please double-check your key or contact support.'
        );
      }
    }
  );
}

function openDashboard(context: vscode.ExtensionContext): void {
  if (dashboardPanel) {
    dashboardPanel.reveal(vscode.ViewColumn.One);
    refreshData(context);
    return;
  }

  dashboardPanel = vscode.window.createWebviewPanel(
    'costlensDashboard',
    'CostLens — AI Spend Dashboard',
    vscode.ViewColumn.One,
    { enableScripts: true, retainContextWhenHidden: true }
  );

  dashboardPanel.webview.onDidReceiveMessage(async (msg) => {
    const cfg = getConfig();
    if (msg?.type === 'refresh') {
      refreshData(context);
    } else if (msg?.type === 'upgrade') {
      vscode.env.openExternal(vscode.Uri.parse(cfg.checkoutUrl));
    } else if (msg?.type === 'activate') {
      await handleActivateLicense(context);
    } else if (msg?.type === 'export') {
      await handleExport(context, msg.format);
    }
  });

  dashboardPanel.onDidDispose(() => {
    dashboardPanel = undefined;
  });

  refreshData(context);
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 95);
  statusBarItem.command = 'costlens.openDashboard';
  statusBarItem.text = '$(pulse) CostLens...';
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);

  context.subscriptions.push(
    vscode.commands.registerCommand('costlens.openDashboard', () => openDashboard(context)),
    vscode.commands.registerCommand('costlens.refresh', () => refreshData(context)),
    vscode.commands.registerCommand('costlens.exportReport', () => handleExport(context)),
    vscode.commands.registerCommand('costlens.activateLicense', () => handleActivateLicense(context)),
    vscode.commands.registerCommand('costlens.deactivateLicense', async () => {
      await saveLicenseState(context, { tier: 'free', status: 'unlicensed' });
      refreshData(context);
      vscode.window.showInformationMessage('CostLens Pro license deactivated on this machine.');
    })
  );

  // Background revalidation if needed (respects 7-day offline grace)
  const license = getLicenseState(context);
  if (needsRevalidation(license) && license.provider === 'lemonsqueezy') {
    revalidateLemonSqueezyKey(license).then(async (updated) => {
      await saveLicenseState(context, updated);
      refreshData(context);
    });
  }

  refreshData(context);

  const scheduleRefresh = () => {
    if (refreshTimer) clearInterval(refreshTimer);
    const { refreshIntervalSeconds } = getConfig();
    refreshTimer = setInterval(() => refreshData(context), refreshIntervalSeconds * 1000);
  };
  scheduleRefresh();

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('costlens')) {
        scheduleRefresh();
        refreshData(context);
      }
    })
  );
}

export function deactivate(): void {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = undefined;
  }
}
