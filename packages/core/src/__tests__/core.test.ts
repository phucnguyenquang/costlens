import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  aggregateUsage,
  exportEventsToCsv,
  exportExpenseReportHtml,
  parseAiderLogs,
  parseClaudeCodeLogs,
  parseCodexLogs,
  parseContinueLogs,
  parseOpenCodeLogs,
  priceUsageEvent,
  resolveModelPricing,
} from '../index';

describe('@costlens/core', () => {
  it('resolves pricing and computes cache savings accurately', () => {
    const pricing = resolveModelPricing('claude-sonnet-4-20250514');
    assert.equal(pricing.provider, 'Anthropic');
    assert.equal(pricing.inputPerMillion, 3.0);

    const priced = priceUsageEvent({
      id: 'evt-1',
      timestamp: Date.now(),
      agent: 'claude-code',
      model: 'claude-sonnet-4-20250514',
      project: 'demo-app',
      inputTokens: 100_000,
      outputTokens: 10_000,
      cacheReadTokens: 1_000_000,
      cacheWriteTokens: 0,
    });

    // input: 0.1 * $3 = $0.30, output: 0.01 * $15 = $0.15, cacheRead: 1.0 * $0.30 = $0.30 => $0.75
    assert.ok(Math.abs(priced.costUsd - 0.75) < 1e-6);
    // cacheSavings: 1M * ($3.00 - $0.30) = $2.70
    assert.ok(Math.abs(priced.cacheSavingsUsd - 2.7) < 1e-6);
  });

  it('parses and deduplicates Claude Code JSONL logs', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'costlens-test-'));
    const projDir = path.join(tmp, '-Users-dev-my-saas');
    fs.mkdirSync(projDir, { recursive: true });

    const nowIso = new Date().toISOString();
    const lines = [
      JSON.stringify({
        requestId: 'req-1',
        timestamp: nowIso,
        cwd: '/Users/dev/my-saas',
        message: {
          model: 'claude-sonnet-4',
          usage: { input_tokens: 1000, output_tokens: 50, cache_read_input_tokens: 5000 },
        },
      }),
      // Final streaming chunk for same requestId should replace earlier chunk
      JSON.stringify({
        requestId: 'req-1',
        timestamp: nowIso,
        cwd: '/Users/dev/my-saas',
        message: {
          model: 'claude-sonnet-4',
          usage: { input_tokens: 1000, output_tokens: 450, cache_read_input_tokens: 5000 },
        },
      }),
    ].join('\n');

    fs.writeFileSync(path.join(projDir, 'session-1.jsonl'), lines, 'utf8');

    const events = parseClaudeCodeLogs(tmp);
    assert.equal(events.length, 1);
    assert.equal(events[0].outputTokens, 450);
    assert.equal(events[0].project, 'my-saas');

    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('parses OpenAI Codex CLI JSONL logs and aggregates + exports', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'costlens-codex-'));
    const nowIso = new Date().toISOString();
    const lines = [
      JSON.stringify({ timestamp: nowIso, payload: { cwd: '/Users/dev/api-server', model: 'gpt-5' } }),
      JSON.stringify({
        timestamp: nowIso,
        payload: {
          info: {
            last_token_usage: {
              input_tokens: 50_000,
              cached_input_tokens: 40_000,
              output_tokens: 2_000,
            },
          },
        },
      }),
    ].join('\n');

    fs.writeFileSync(path.join(tmp, 'rollout-1.jsonl'), lines, 'utf8');

    const events = parseCodexLogs(tmp);
    assert.equal(events.length, 1);
    assert.equal(events[0].inputTokens, 10_000);
    assert.equal(events[0].cacheReadTokens, 40_000);

    const report = aggregateUsage(events);
    assert.equal(report.byProject.length, 1);
    assert.equal(report.byProject[0].project, 'api-server');
    assert.ok(report.today.costUsd > 0);
    assert.ok(report.today.cacheSavingsUsd > 0);

    const csv = exportEventsToCsv(events);
    assert.ok(csv.includes('api-server'));
    assert.ok(csv.includes('codex-cli'));

    const html = exportExpenseReportHtml(report, { preparedBy: 'Alice' });
    assert.ok(html.includes('AI Coding Usage'));
    assert.ok(html.includes('api-server'));

    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('parses OpenCode, Aider, Continue.dev logs and applies custom pricing overrides', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'costlens-v11-'));

    // OpenCode
    const ocDir = path.join(tmp, 'opencode', 'storage', 'message', 'ses-1');
    fs.mkdirSync(ocDir, { recursive: true });
    fs.writeFileSync(
      path.join(ocDir, 'msg-1.json'),
      JSON.stringify({
        id: 'm1',
        sessionID: 'ses-1',
        modelID: 'claude-sonnet-4-5',
        path: { cwd: '/Users/dev/billing-app' },
        tokens: { input: 20_000, output: 3_000, cache: { read: 80_000, write: 0 } },
        time: { created: Date.now() },
      })
    );
    const ocEvents = parseOpenCodeLogs(path.join(tmp, 'opencode'));
    assert.equal(ocEvents.length, 1);
    assert.equal(ocEvents[0].project, 'billing-app');

    // Aider
    const aiderFile = path.join(tmp, '.aider.chat.history.md');
    fs.writeFileSync(
      aiderFile,
      '# aider chat started at 2026-12-11 10:00:00\n> Tokens: 15k sent, 2.5k received. Cost: $0.08 message\n'
    );
    const aiderEvents = parseAiderLogs([aiderFile]);
    assert.equal(aiderEvents.length, 1);
    assert.equal(aiderEvents[0].inputTokens, 15_000);
    assert.equal(aiderEvents[0].reportedCostUsd, 0.08);

    // Continue.dev
    const contDir = path.join(tmp, 'continue', 'dev_data');
    fs.mkdirSync(contDir, { recursive: true });
    fs.writeFileSync(
      path.join(contDir, 'chat.jsonl'),
      JSON.stringify({
        timestamp: Date.now(),
        modelTitle: 'gpt-6.2-astra',
        workspaceDir: '/Users/dev/web-portal',
        promptTokens: 10_000,
        completionTokens: 1_000,
      }) + '\n'
    );
    const contEvents = parseContinueLogs(path.join(tmp, 'continue'));
    assert.equal(contEvents.length, 1);
    assert.equal(contEvents[0].project, 'web-portal');

    // Custom pricing override
    const customPriced = priceUsageEvent(contEvents[0], {
      'gpt-6.2': { inputPerMillion: 10.0, outputPerMillion: 40.0 },
    });
    // 0.01 * $10 + 0.001 * $40 = $0.14
    assert.ok(Math.abs(customPriced.costUsd - 0.14) < 1e-6);

    fs.rmSync(tmp, { recursive: true, force: true });
  });
});
