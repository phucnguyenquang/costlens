import { CustomPricingOverrides, ModelPricing, PricedUsageEvent, UsageEvent } from './types';

/**
 * Curated per-1M-token USD pricing table (Anthropic, OpenAI, Google, DeepSeek, local).
 * Ordered from most specific to most general so prefix/substring matching picks the right tier.
 */
export const MODEL_PRICING_TABLE: ModelPricing[] = [
  // Anthropic Claude 4.5 / 4 / 3.x
  {
    match: 'claude-opus-4-5',
    displayName: 'Claude Opus 4.5',
    provider: 'Anthropic',
    inputPerMillion: 15.0,
    outputPerMillion: 75.0,
    cacheReadPerMillion: 1.5,
    cacheWritePerMillion: 18.75,
  },
  {
    match: 'claude-sonnet-4-5',
    displayName: 'Claude Sonnet 4.5',
    provider: 'Anthropic',
    inputPerMillion: 3.0,
    outputPerMillion: 15.0,
    cacheReadPerMillion: 0.3,
    cacheWritePerMillion: 3.75,
  },
  {
    match: 'claude-haiku-4-5',
    displayName: 'Claude Haiku 4.5',
    provider: 'Anthropic',
    inputPerMillion: 1.0,
    outputPerMillion: 5.0,
    cacheReadPerMillion: 0.1,
    cacheWritePerMillion: 1.25,
  },
  {
    match: 'claude-opus-4',
    displayName: 'Claude Opus 4',
    provider: 'Anthropic',
    inputPerMillion: 15.0,
    outputPerMillion: 75.0,
    cacheReadPerMillion: 1.5,
    cacheWritePerMillion: 18.75,
  },
  {
    match: 'claude-3-opus',
    displayName: 'Claude 3 Opus',
    provider: 'Anthropic',
    inputPerMillion: 15.0,
    outputPerMillion: 75.0,
    cacheReadPerMillion: 1.5,
    cacheWritePerMillion: 18.75,
  },
  {
    match: 'claude-sonnet-4',
    displayName: 'Claude Sonnet 4',
    provider: 'Anthropic',
    inputPerMillion: 3.0,
    outputPerMillion: 15.0,
    cacheReadPerMillion: 0.3,
    cacheWritePerMillion: 3.75,
  },
  {
    match: 'claude-3-7-sonnet',
    displayName: 'Claude 3.7 Sonnet',
    provider: 'Anthropic',
    inputPerMillion: 3.0,
    outputPerMillion: 15.0,
    cacheReadPerMillion: 0.3,
    cacheWritePerMillion: 3.75,
  },
  {
    match: 'claude-3.7-sonnet',
    displayName: 'Claude 3.7 Sonnet',
    provider: 'Anthropic',
    inputPerMillion: 3.0,
    outputPerMillion: 15.0,
    cacheReadPerMillion: 0.3,
    cacheWritePerMillion: 3.75,
  },
  {
    match: 'claude-3-5-sonnet',
    displayName: 'Claude 3.5 Sonnet',
    provider: 'Anthropic',
    inputPerMillion: 3.0,
    outputPerMillion: 15.0,
    cacheReadPerMillion: 0.3,
    cacheWritePerMillion: 3.75,
  },
  {
    match: 'claude-3.5-sonnet',
    displayName: 'Claude 3.5 Sonnet',
    provider: 'Anthropic',
    inputPerMillion: 3.0,
    outputPerMillion: 15.0,
    cacheReadPerMillion: 0.3,
    cacheWritePerMillion: 3.75,
  },
  {
    match: 'claude-haiku-4',
    displayName: 'Claude Haiku 4',
    provider: 'Anthropic',
    inputPerMillion: 1.0,
    outputPerMillion: 5.0,
    cacheReadPerMillion: 0.1,
    cacheWritePerMillion: 1.25,
  },
  {
    match: 'claude-3-5-haiku',
    displayName: 'Claude 3.5 Haiku',
    provider: 'Anthropic',
    inputPerMillion: 0.8,
    outputPerMillion: 4.0,
    cacheReadPerMillion: 0.08,
    cacheWritePerMillion: 1.0,
  },
  {
    match: 'sonnet',
    displayName: 'Claude Sonnet',
    provider: 'Anthropic',
    inputPerMillion: 3.0,
    outputPerMillion: 15.0,
    cacheReadPerMillion: 0.3,
    cacheWritePerMillion: 3.75,
  },
  {
    match: 'opus',
    displayName: 'Claude Opus',
    provider: 'Anthropic',
    inputPerMillion: 15.0,
    outputPerMillion: 75.0,
    cacheReadPerMillion: 1.5,
    cacheWritePerMillion: 18.75,
  },
  {
    match: 'haiku',
    displayName: 'Claude Haiku',
    provider: 'Anthropic',
    inputPerMillion: 0.8,
    outputPerMillion: 4.0,
    cacheReadPerMillion: 0.08,
    cacheWritePerMillion: 1.0,
  },

  // OpenAI GPT-6 / GPT-5 / o-series / Codex
  {
    match: 'gpt-6',
    displayName: 'GPT-6',
    provider: 'OpenAI',
    inputPerMillion: 2.0,
    outputPerMillion: 12.0,
    cacheReadPerMillion: 0.2,
    cacheWritePerMillion: 2.0,
  },
  {
    match: 'gpt-5-mini',
    displayName: 'GPT-5 Mini',
    provider: 'OpenAI',
    inputPerMillion: 0.25,
    outputPerMillion: 2.0,
    cacheReadPerMillion: 0.025,
    cacheWritePerMillion: 0.25,
  },
  {
    match: 'gpt-5',
    displayName: 'GPT-5',
    provider: 'OpenAI',
    inputPerMillion: 1.25,
    outputPerMillion: 10.0,
    cacheReadPerMillion: 0.125,
    cacheWritePerMillion: 1.25,
  },
  {
    match: 'codex-mini',
    displayName: 'Codex Mini',
    provider: 'OpenAI',
    inputPerMillion: 1.5,
    outputPerMillion: 6.0,
    cacheReadPerMillion: 0.375,
    cacheWritePerMillion: 1.5,
  },
  {
    match: 'gpt-4.1-mini',
    displayName: 'GPT-4.1 Mini',
    provider: 'OpenAI',
    inputPerMillion: 0.4,
    outputPerMillion: 1.6,
    cacheReadPerMillion: 0.1,
    cacheWritePerMillion: 0.4,
  },
  {
    match: 'gpt-4.1-nano',
    displayName: 'GPT-4.1 Nano',
    provider: 'OpenAI',
    inputPerMillion: 0.1,
    outputPerMillion: 0.4,
    cacheReadPerMillion: 0.025,
    cacheWritePerMillion: 0.1,
  },
  {
    match: 'gpt-4.1',
    displayName: 'GPT-4.1',
    provider: 'OpenAI',
    inputPerMillion: 2.0,
    outputPerMillion: 8.0,
    cacheReadPerMillion: 0.5,
    cacheWritePerMillion: 2.0,
  },
  {
    match: 'gpt-4o-mini',
    displayName: 'GPT-4o Mini',
    provider: 'OpenAI',
    inputPerMillion: 0.15,
    outputPerMillion: 0.6,
    cacheReadPerMillion: 0.075,
    cacheWritePerMillion: 0.15,
  },
  {
    match: 'gpt-4o',
    displayName: 'GPT-4o',
    provider: 'OpenAI',
    inputPerMillion: 2.5,
    outputPerMillion: 10.0,
    cacheReadPerMillion: 1.25,
    cacheWritePerMillion: 2.5,
  },
  {
    match: 'o4-mini',
    displayName: 'o4-mini',
    provider: 'OpenAI',
    inputPerMillion: 1.1,
    outputPerMillion: 4.4,
    cacheReadPerMillion: 0.275,
    cacheWritePerMillion: 1.1,
  },
  {
    match: 'o3-mini',
    displayName: 'o3-mini',
    provider: 'OpenAI',
    inputPerMillion: 1.1,
    outputPerMillion: 4.4,
    cacheReadPerMillion: 0.55,
    cacheWritePerMillion: 1.1,
  },
  {
    match: 'o3',
    displayName: 'o3',
    provider: 'OpenAI',
    inputPerMillion: 2.0,
    outputPerMillion: 8.0,
    cacheReadPerMillion: 0.5,
    cacheWritePerMillion: 2.0,
  },

  // Google Gemini 4 / 3 / 2.5
  {
    match: 'gemini-4',
    displayName: 'Gemini 4',
    provider: 'Google',
    inputPerMillion: 1.25,
    outputPerMillion: 10.0,
    cacheReadPerMillion: 0.31,
    cacheWritePerMillion: 1.25,
  },
  {
    match: 'gemini-3-flash',
    displayName: 'Gemini 3 Flash',
    provider: 'Google',
    inputPerMillion: 0.2,
    outputPerMillion: 0.8,
    cacheReadPerMillion: 0.05,
    cacheWritePerMillion: 0.2,
  },
  {
    match: 'gemini-2.5-pro',
    displayName: 'Gemini 2.5 Pro',
    provider: 'Google',
    inputPerMillion: 1.25,
    outputPerMillion: 10.0,
    cacheReadPerMillion: 0.31,
    cacheWritePerMillion: 1.25,
  },
  {
    match: 'gemini-2.5-flash',
    displayName: 'Gemini 2.5 Flash',
    provider: 'Google',
    inputPerMillion: 0.15,
    outputPerMillion: 0.6,
    cacheReadPerMillion: 0.0375,
    cacheWritePerMillion: 0.15,
  },
  {
    match: 'gemini-3',
    displayName: 'Gemini 3',
    provider: 'Google',
    inputPerMillion: 1.25,
    outputPerMillion: 10.0,
    cacheReadPerMillion: 0.31,
    cacheWritePerMillion: 1.25,
  },
  {
    match: 'gemini',
    displayName: 'Google Gemini',
    provider: 'Google',
    inputPerMillion: 1.25,
    outputPerMillion: 10.0,
    cacheReadPerMillion: 0.31,
    cacheWritePerMillion: 1.25,
  },

  // DeepSeek
  {
    match: 'deepseek-reasoner',
    displayName: 'DeepSeek R1',
    provider: 'DeepSeek',
    inputPerMillion: 0.55,
    outputPerMillion: 2.19,
    cacheReadPerMillion: 0.14,
    cacheWritePerMillion: 0.55,
  },
  {
    match: 'deepseek-r1',
    displayName: 'DeepSeek R1',
    provider: 'DeepSeek',
    inputPerMillion: 0.55,
    outputPerMillion: 2.19,
    cacheReadPerMillion: 0.14,
    cacheWritePerMillion: 0.55,
  },
  {
    match: 'deepseek',
    displayName: 'DeepSeek V3',
    provider: 'DeepSeek',
    inputPerMillion: 0.27,
    outputPerMillion: 1.1,
    cacheReadPerMillion: 0.07,
    cacheWritePerMillion: 0.27,
  },

  // Local / Ollama models ($0)
  {
    match: 'ollama',
    displayName: 'Ollama (Local)',
    provider: 'Local',
    inputPerMillion: 0,
    outputPerMillion: 0,
    cacheReadPerMillion: 0,
    cacheWritePerMillion: 0,
  },
  {
    match: 'qwen',
    displayName: 'Qwen (Local/API)',
    provider: 'Local',
    inputPerMillion: 0,
    outputPerMillion: 0,
    cacheReadPerMillion: 0,
    cacheWritePerMillion: 0,
  },
  {
    match: 'llama',
    displayName: 'Llama (Local)',
    provider: 'Local',
    inputPerMillion: 0,
    outputPerMillion: 0,
    cacheReadPerMillion: 0,
    cacheWritePerMillion: 0,
  },
];

const FALLBACK_PRICING: ModelPricing = {
  match: 'unknown',
  displayName: 'Unknown Model',
  provider: 'Other',
  inputPerMillion: 2.0,
  outputPerMillion: 8.0,
  cacheReadPerMillion: 0.2,
  cacheWritePerMillion: 2.5,
};

export function resolveModelPricing(
  modelName: string,
  customOverrides?: CustomPricingOverrides
): ModelPricing {
  const normalized = (modelName || '').toLowerCase().trim();
  if (!normalized) {
    return FALLBACK_PRICING;
  }

  if (customOverrides) {
    for (const [pattern, rule] of Object.entries(customOverrides)) {
      if (pattern && normalized.includes(pattern.toLowerCase())) {
        return {
          match: pattern,
          displayName: modelName,
          provider: 'Other',
          inputPerMillion: rule.inputPerMillion,
          outputPerMillion: rule.outputPerMillion,
          cacheReadPerMillion: rule.cacheReadPerMillion ?? rule.inputPerMillion * 0.1,
          cacheWritePerMillion: rule.cacheWritePerMillion ?? rule.inputPerMillion * 1.25,
        };
      }
    }
  }

  for (const entry of MODEL_PRICING_TABLE) {
    if (normalized.includes(entry.match)) {
      return entry;
    }
  }
  return {
    ...FALLBACK_PRICING,
    displayName: modelName,
  };
}

export function priceUsageEvent(
  event: UsageEvent,
  customOverrides?: CustomPricingOverrides
): PricedUsageEvent {
  const pricing = resolveModelPricing(event.model, customOverrides);
  const perM = 1_000_000;

  const inputCostUsd = (event.inputTokens / perM) * pricing.inputPerMillion;
  const outputCostUsd = (event.outputTokens / perM) * pricing.outputPerMillion;
  const cacheReadCostUsd = (event.cacheReadTokens / perM) * pricing.cacheReadPerMillion;
  const cacheWriteCostUsd = (event.cacheWriteTokens / perM) * pricing.cacheWritePerMillion;

  const computedCostUsd = inputCostUsd + outputCostUsd + cacheReadCostUsd + cacheWriteCostUsd;
  const costUsd =
    typeof event.reportedCostUsd === 'number' && Number.isFinite(event.reportedCostUsd) && event.reportedCostUsd >= 0
      ? event.reportedCostUsd
      : computedCostUsd;

  // Savings = what cacheReadTokens would have cost at full input price minus actual cache read price
  const fullInputPriceForCached = (event.cacheReadTokens / perM) * pricing.inputPerMillion;
  const cacheSavingsUsd = Math.max(0, fullInputPriceForCached - cacheReadCostUsd);

  return {
    ...event,
    costUsd,
    inputCostUsd,
    outputCostUsd,
    cacheReadCostUsd,
    cacheWriteCostUsd,
    cacheSavingsUsd,
  };
}
