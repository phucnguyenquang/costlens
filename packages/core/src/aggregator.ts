import { priceUsageEvent, resolveModelPricing } from './pricing';
import {
  AgentSource,
  AgentSummary,
  AggregatedReport,
  CustomPricingOverrides,
  DailySummary,
  ModelSummary,
  PricedUsageEvent,
  ProjectSummary,
  TimeWindowTotals,
  UsageEvent,
} from './types';

function emptyTotals(): TimeWindowTotals {
  return {
    costUsd: 0,
    cacheSavingsUsd: 0,
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    totalTokens: 0,
    eventCount: 0,
    cacheHitRate: 0,
  };
}

function accumulateTotals(target: TimeWindowTotals, e: PricedUsageEvent): void {
  target.costUsd += e.costUsd;
  target.cacheSavingsUsd += e.cacheSavingsUsd;
  target.inputTokens += e.inputTokens;
  target.outputTokens += e.outputTokens;
  target.cacheReadTokens += e.cacheReadTokens;
  target.cacheWriteTokens += e.cacheWriteTokens;
  target.totalTokens += e.inputTokens + e.outputTokens + e.cacheReadTokens + e.cacheWriteTokens;
  target.eventCount += 1;
}

function finalizeTotals(target: TimeWindowTotals): TimeWindowTotals {
  const cacheDenominator = target.inputTokens + target.cacheReadTokens + target.cacheWriteTokens;
  target.cacheHitRate = cacheDenominator > 0 ? target.cacheReadTokens / cacheDenominator : 0;
  return target;
}

function toLocalDateKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function aggregateUsage(
  events: UsageEvent[],
  nowMs = Date.now(),
  customPricing?: CustomPricingOverrides
): AggregatedReport {
  const priced = events.map((e) => priceUsageEvent(e, customPricing));

  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const todayCutoff = startOfToday.getTime();
  const last7Cutoff = nowMs - 7 * 24 * 60 * 60 * 1000;
  const last30Cutoff = nowMs - 30 * 24 * 60 * 60 * 1000;
  const lastHourCutoff = nowMs - 60 * 60 * 1000;

  const today = emptyTotals();
  const last7Days = emptyTotals();
  const last30Days = emptyTotals();
  const allTime = emptyTotals();

  let hourlyBurnRateUsd = 0;

  const dailyMap = new Map<string, DailySummary>();
  const projectMap = new Map<
    string,
    ProjectSummary & { modelCosts: Map<string, number> }
  >();
  const modelMap = new Map<string, ModelSummary>();
  const agentMap = new Map<AgentSource, AgentSummary>();

  for (const e of priced) {
    accumulateTotals(allTime, e);
    if (e.timestamp >= last30Cutoff) accumulateTotals(last30Days, e);
    if (e.timestamp >= last7Cutoff) accumulateTotals(last7Days, e);
    if (e.timestamp >= todayCutoff) accumulateTotals(today, e);
    if (e.timestamp >= lastHourCutoff) hourlyBurnRateUsd += e.costUsd;

    const totalTokens = e.inputTokens + e.outputTokens + e.cacheReadTokens + e.cacheWriteTokens;

    // Daily series
    const dateKey = toLocalDateKey(e.timestamp);
    const dayEntry = dailyMap.get(dateKey) ?? {
      date: dateKey,
      costUsd: 0,
      cacheSavingsUsd: 0,
      totalTokens: 0,
      eventCount: 0,
    };
    dayEntry.costUsd += e.costUsd;
    dayEntry.cacheSavingsUsd += e.cacheSavingsUsd;
    dayEntry.totalTokens += totalTokens;
    dayEntry.eventCount += 1;
    dailyMap.set(dateKey, dayEntry);

    // Project summary
    const projKey = e.project || 'Unknown Project';
    const projEntry = projectMap.get(projKey) ?? {
      project: projKey,
      projectPath: e.projectPath,
      costUsd: 0,
      cacheSavingsUsd: 0,
      totalTokens: 0,
      eventCount: 0,
      topModel: e.model,
      lastActive: e.timestamp,
      modelCosts: new Map<string, number>(),
    };
    projEntry.costUsd += e.costUsd;
    projEntry.cacheSavingsUsd += e.cacheSavingsUsd;
    projEntry.totalTokens += totalTokens;
    projEntry.eventCount += 1;
    if (e.timestamp > projEntry.lastActive) projEntry.lastActive = e.timestamp;
    if (!projEntry.projectPath && e.projectPath) projEntry.projectPath = e.projectPath;
    projEntry.modelCosts.set(e.model, (projEntry.modelCosts.get(e.model) ?? 0) + e.costUsd);
    projectMap.set(projKey, projEntry);

    // Model summary
    const pricing = resolveModelPricing(e.model);
    const modelKey = pricing.displayName;
    const modelEntry = modelMap.get(modelKey) ?? {
      model: modelKey,
      provider: pricing.provider,
      costUsd: 0,
      totalTokens: 0,
      eventCount: 0,
      sharePercent: 0,
    };
    modelEntry.costUsd += e.costUsd;
    modelEntry.totalTokens += totalTokens;
    modelEntry.eventCount += 1;
    modelMap.set(modelKey, modelEntry);

    // Agent summary
    const agentEntry = agentMap.get(e.agent) ?? {
      agent: e.agent,
      costUsd: 0,
      totalTokens: 0,
      eventCount: 0,
    };
    agentEntry.costUsd += e.costUsd;
    agentEntry.totalTokens += totalTokens;
    agentEntry.eventCount += 1;
    agentMap.set(e.agent, agentEntry);
  }

  finalizeTotals(today);
  finalizeTotals(last7Days);
  finalizeTotals(last30Days);
  finalizeTotals(allTime);

  const byProject: ProjectSummary[] = Array.from(projectMap.values())
    .map(({ modelCosts, ...rest }) => {
      let topModel = rest.topModel;
      let maxCost = -1;
      for (const [m, c] of modelCosts.entries()) {
        if (c > maxCost) {
          maxCost = c;
          topModel = m;
        }
      }
      return { ...rest, topModel };
    })
    .sort((a, b) => b.costUsd - a.costUsd);

  const byModel: ModelSummary[] = Array.from(modelMap.values())
    .map((m) => ({
      ...m,
      sharePercent: allTime.costUsd > 0 ? (m.costUsd / allTime.costUsd) * 100 : 0,
    }))
    .sort((a, b) => b.costUsd - a.costUsd);

  const byAgent: AgentSummary[] = Array.from(agentMap.values()).sort((a, b) => b.costUsd - a.costUsd);

  const dailySeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  return {
    generatedAt: nowMs,
    today,
    last7Days,
    last30Days,
    allTime,
    dailySeries,
    byProject,
    byModel,
    byAgent,
    hourlyBurnRateUsd,
    detectedAgents: byAgent.map((a) => a.agent),
  };
}
