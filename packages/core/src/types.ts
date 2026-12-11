export type AgentSource =
  | 'claude-code'
  | 'codex-cli'
  | 'cline'
  | 'roo-code'
  | 'gemini-cli'
  | 'opencode'
  | 'aider'
  | 'continue';

export interface UsageEvent {
  id: string;
  timestamp: number; // epoch ms
  agent: AgentSource;
  model: string;
  project: string;
  projectPath?: string;
  sessionId?: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  /** Pre-computed USD cost if reported by the agent, otherwise computed from pricing table */
  reportedCostUsd?: number;
}

export interface PricedUsageEvent extends UsageEvent {
  costUsd: number;
  inputCostUsd: number;
  outputCostUsd: number;
  cacheReadCostUsd: number;
  cacheWriteCostUsd: number;
  /** Estimated USD saved compared to paying full input price for cacheReadTokens */
  cacheSavingsUsd: number;
}

export interface ModelPricing {
  /** Pattern matched against lowercase model name */
  match: string;
  displayName: string;
  provider: 'Anthropic' | 'OpenAI' | 'Google' | 'DeepSeek' | 'Local' | 'Other';
  /** USD per 1,000,000 tokens */
  inputPerMillion: number;
  outputPerMillion: number;
  cacheReadPerMillion: number;
  cacheWritePerMillion: number;
}

export interface TimeWindowTotals {
  costUsd: number;
  cacheSavingsUsd: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  totalTokens: number;
  eventCount: number;
  cacheHitRate: number; // 0..1
}

export interface DailySummary {
  date: string; // YYYY-MM-DD
  costUsd: number;
  cacheSavingsUsd: number;
  totalTokens: number;
  eventCount: number;
}

export interface ProjectSummary {
  project: string;
  projectPath?: string;
  costUsd: number;
  cacheSavingsUsd: number;
  totalTokens: number;
  eventCount: number;
  topModel: string;
  lastActive: number;
}

export interface ModelSummary {
  model: string;
  provider: string;
  costUsd: number;
  totalTokens: number;
  eventCount: number;
  sharePercent: number;
}

export interface AgentSummary {
  agent: AgentSource;
  costUsd: number;
  totalTokens: number;
  eventCount: number;
}

export interface AggregatedReport {
  generatedAt: number;
  today: TimeWindowTotals;
  last7Days: TimeWindowTotals;
  last30Days: TimeWindowTotals;
  allTime: TimeWindowTotals;
  dailySeries: DailySummary[];
  byProject: ProjectSummary[];
  byModel: ModelSummary[];
  byAgent: AgentSummary[];
  /** Active hourly burn rate over the last 60 minutes */
  hourlyBurnRateUsd: number;
  detectedAgents: AgentSource[];
}

export type LicenseTier = 'free' | 'pro';

export interface LicenseState {
  tier: LicenseTier;
  licenseKey?: string;
  provider?: 'lemonsqueezy' | 'polar';
  instanceId?: string;
  customerEmail?: string;
  validatedAt?: number;
  expiresAt?: number;
  status: 'unlicensed' | 'active' | 'expired' | 'invalid';
}

export interface ScanOptions {
  homeDir?: string;
  /** Optional custom directories for testing or non-standard installs */
  claudeProjectsDir?: string;
  codexSessionsDir?: string;
  geminiDir?: string;
  vscodeStorageDirs?: string[];
  opencodeDir?: string;
  aiderHistoryFiles?: string[];
  continueDir?: string;
  /** Only include events after this epoch ms */
  sinceMs?: number;
}

export type CustomPricingOverrides = Record<
  string,
  {
    inputPerMillion: number;
    outputPerMillion: number;
    cacheReadPerMillion?: number;
    cacheWritePerMillion?: number;
  }
>;
