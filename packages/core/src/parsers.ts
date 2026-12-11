import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { AgentSource, ScanOptions, UsageEvent } from './types';

function safeReadDir(dirPath: string): fs.Dirent[] {
  try {
    return fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return [];
  }
}

function collectFiles(dirPath: string, extension: string, maxDepth = 5, currentDepth = 0): string[] {
  if (currentDepth > maxDepth) return [];
  const results: string[] = [];
  for (const entry of safeReadDir(dirPath)) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, extension, maxDepth, currentDepth + 1));
    } else if (entry.isFile() && entry.name.endsWith(extension)) {
      results.push(full);
    }
  }
  return results;
}

function inferProjectName(projectPath?: string, fallback?: string): string {
  if (projectPath) {
    const cleaned = projectPath.replace(/[/\\]+$/, '');
    const base = path.basename(cleaned);
    if (base && base !== '.' && base !== '/') return base;
  }
  if (fallback) {
    // Claude encodes paths like "-Users-alice-projects-my-app"
    const parts = fallback.split(/[-/\\]/).filter(Boolean);
    if (parts.length > 0) {
      return parts[parts.length - 1];
    }
  }
  return 'Unknown Project';
}

function parseTimestamp(value: unknown, fallbackMs: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 1e12 ? value : value * 1000;
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallbackMs;
}

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * 1. Claude Code parser (~/.claude/projects/**\/*.jsonl)
 */
export function parseClaudeCodeLogs(projectsDir: string, sinceMs = 0): UsageEvent[] {
  const files = collectFiles(projectsDir, '.jsonl', 4);
  const eventsByKey = new Map<string, UsageEvent>();

  for (const file of files) {
    let stat: fs.Stats;
    try {
      stat = fs.statSync(file);
    } catch {
      continue;
    }
    if (sinceMs > 0 && stat.mtimeMs < sinceMs) continue;

    let content: string;
    try {
      content = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }

    const folderName = path.basename(path.dirname(file));
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || !line.includes('usage')) continue;

      let obj: any;
      try {
        obj = JSON.parse(line);
      } catch {
        continue;
      }

      const usage = obj?.message?.usage ?? obj?.usage;
      if (!usage || typeof usage !== 'object') continue;

      const inputTokens = num(usage.input_tokens);
      const outputTokens = num(usage.output_tokens);
      const cacheReadTokens = num(usage.cache_read_input_tokens);
      const cacheWriteTokens = num(usage.cache_creation_input_tokens);

      if (inputTokens + outputTokens + cacheReadTokens + cacheWriteTokens === 0) continue;

      const timestamp = parseTimestamp(obj.timestamp, stat.mtimeMs);
      if (sinceMs > 0 && timestamp < sinceMs) continue;

      const model = String(obj?.message?.model ?? obj?.model ?? 'claude-sonnet-4');
      const cwd = typeof obj?.cwd === 'string' ? obj.cwd : undefined;
      const project = inferProjectName(cwd, folderName);
      const sessionId = typeof obj?.sessionId === 'string' ? obj.sessionId : path.basename(file, '.jsonl');
      const dedupeKey =
        (typeof obj?.requestId === 'string' && obj.requestId) ||
        (typeof obj?.message?.id === 'string' && obj.message.id) ||
        `${file}:${i}`;

      const reportedCostUsd =
        typeof obj?.costUSD === 'number'
          ? obj.costUSD
          : typeof obj?.cost_usd === 'number'
            ? obj.cost_usd
            : undefined;

      // Later streaming chunk for same requestId/messageId has final output_tokens
      eventsByKey.set(`claude:${dedupeKey}`, {
        id: `claude:${dedupeKey}`,
        timestamp,
        agent: 'claude-code',
        model,
        project,
        projectPath: cwd,
        sessionId,
        inputTokens,
        outputTokens,
        cacheReadTokens,
        cacheWriteTokens,
        reportedCostUsd,
      });
    }
  }

  return Array.from(eventsByKey.values());
}

/**
 * 2. OpenAI Codex CLI parser (~/.codex/sessions/**\/*.jsonl)
 */
export function parseCodexLogs(sessionsDir: string, sinceMs = 0): UsageEvent[] {
  const files = collectFiles(sessionsDir, '.jsonl', 6);
  const events: UsageEvent[] = [];

  for (const file of files) {
    let stat: fs.Stats;
    try {
      stat = fs.statSync(file);
    } catch {
      continue;
    }
    if (sinceMs > 0 && stat.mtimeMs < sinceMs) continue;

    let content: string;
    try {
      content = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }

    let currentModel = 'gpt-5';
    let currentCwd: string | undefined;
    const sessionId = path.basename(file, '.jsonl');
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      let obj: any;
      try {
        obj = JSON.parse(line);
      } catch {
        continue;
      }

      if (obj?.payload?.cwd && typeof obj.payload.cwd === 'string') {
        currentCwd = obj.payload.cwd;
      } else if (obj?.cwd && typeof obj.cwd === 'string') {
        currentCwd = obj.cwd;
      }

      if (obj?.payload?.model && typeof obj.payload.model === 'string') {
        currentModel = obj.payload.model;
      } else if (obj?.model && typeof obj.model === 'string') {
        currentModel = obj.model;
      }

      // Codex emits token_count events with info.last_token_usage or info.total_token_usage
      const usage =
        obj?.payload?.info?.last_token_usage ??
        obj?.payload?.usage ??
        obj?.usage;

      if (!usage || typeof usage !== 'object') continue;

      const inputTokens = num(usage.input_tokens);
      const outputTokens = num(usage.output_tokens) + num(usage.reasoning_output_tokens);
      const cacheReadTokens = num(usage.cached_input_tokens ?? usage.cache_read_input_tokens);
      const cacheWriteTokens = num(usage.cache_write_tokens);

      if (inputTokens + outputTokens + cacheReadTokens + cacheWriteTokens === 0) continue;

      const timestamp = parseTimestamp(obj.timestamp, stat.mtimeMs);
      if (sinceMs > 0 && timestamp < sinceMs) continue;

      events.push({
        id: `codex:${sessionId}:${i}`,
        timestamp,
        agent: 'codex-cli',
        model: currentModel,
        project: inferProjectName(currentCwd),
        projectPath: currentCwd,
        sessionId,
        inputTokens: Math.max(0, inputTokens - cacheReadTokens),
        outputTokens,
        cacheReadTokens,
        cacheWriteTokens,
      });
    }
  }

  return events;
}

/**
 * 3. Cline & Roo Code parser (VS Code / Cursor / Windsurf globalStorage)
 */
export function parseClineAndRooLogs(storageDirs: string[], sinceMs = 0): UsageEvent[] {
  const events: UsageEvent[] = [];
  const targets: Array<{ extId: string; agent: AgentSource }> = [
    { extId: 'saoudrizwan.claude-dev', agent: 'cline' },
    { extId: 'rooveterinaryinc.roo-cline', agent: 'roo-code' },
  ];

  for (const storageDir of storageDirs) {
    for (const target of targets) {
      const tasksDir = path.join(storageDir, target.extId, 'tasks');
      for (const taskEntry of safeReadDir(tasksDir)) {
        if (!taskEntry.isDirectory()) continue;
        const uiMessagesFile = path.join(tasksDir, taskEntry.name, 'ui_messages.json');
        let stat: fs.Stats;
        try {
          stat = fs.statSync(uiMessagesFile);
        } catch {
          continue;
        }
        if (sinceMs > 0 && stat.mtimeMs < sinceMs) continue;

        let messages: any[];
        try {
          const parsed = JSON.parse(fs.readFileSync(uiMessagesFile, 'utf8'));
          if (!Array.isArray(parsed)) continue;
          messages = parsed;
        } catch {
          continue;
        }

        for (let i = 0; i < messages.length; i++) {
          const msg = messages[i];
          if (msg?.say !== 'api_req_started' || typeof msg?.text !== 'string') continue;

          let meta: any;
          try {
            meta = JSON.parse(msg.text);
          } catch {
            continue;
          }

          const inputTokens = num(meta.tokensIn);
          const outputTokens = num(meta.tokensOut);
          const cacheReadTokens = num(meta.cacheReads);
          const cacheWriteTokens = num(meta.cacheWrites);
          const reportedCostUsd = typeof meta.cost === 'number' ? meta.cost : undefined;

          if (inputTokens + outputTokens + cacheReadTokens + cacheWriteTokens === 0 && !reportedCostUsd) {
            continue;
          }

          const timestamp = parseTimestamp(msg.ts, stat.mtimeMs);
          if (sinceMs > 0 && timestamp < sinceMs) continue;

          events.push({
            id: `${target.agent}:${taskEntry.name}:${i}`,
            timestamp,
            agent: target.agent,
            model: String(meta.model ?? meta.apiModelId ?? 'claude-sonnet-4'),
            project: inferProjectName(meta.workspacePath, taskEntry.name),
            projectPath: typeof meta.workspacePath === 'string' ? meta.workspacePath : undefined,
            sessionId: taskEntry.name,
            inputTokens,
            outputTokens,
            cacheReadTokens,
            cacheWriteTokens,
            reportedCostUsd,
          });
        }
      }
    }
  }

  return events;
}

/**
 * 4. Gemini CLI parser (~/.gemini/tmp/**\/chats/*.json)
 */
export function parseGeminiCliLogs(geminiDir: string, sinceMs = 0): UsageEvent[] {
  const files = collectFiles(path.join(geminiDir, 'tmp'), '.json', 5).filter((f) =>
    f.includes(`${path.sep}chats${path.sep}`)
  );
  const events: UsageEvent[] = [];

  for (const file of files) {
    let stat: fs.Stats;
    try {
      stat = fs.statSync(file);
    } catch {
      continue;
    }
    if (sinceMs > 0 && stat.mtimeMs < sinceMs) continue;

    let data: any;
    try {
      data = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      continue;
    }

    const messages = Array.isArray(data?.messages) ? data.messages : [];
    const sessionId = String(data?.sessionId ?? path.basename(file, '.json'));
    const projectHash = path.basename(path.dirname(path.dirname(file)));

    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      const tokens = msg?.tokens;
      if (!tokens || typeof tokens !== 'object') continue;

      const inputTokens = num(tokens.input);
      const outputTokens = num(tokens.output) + num(tokens.thoughts);
      const cacheReadTokens = num(tokens.cached);

      if (inputTokens + outputTokens + cacheReadTokens === 0) continue;

      const timestamp = parseTimestamp(msg.timestamp, stat.mtimeMs);
      if (sinceMs > 0 && timestamp < sinceMs) continue;

      events.push({
        id: `gemini:${sessionId}:${i}`,
        timestamp,
        agent: 'gemini-cli',
        model: String(msg.model ?? 'gemini-2.5-pro'),
        project: inferProjectName(data?.cwd, projectHash),
        projectPath: typeof data?.cwd === 'string' ? data.cwd : undefined,
        sessionId,
        inputTokens: Math.max(0, inputTokens - cacheReadTokens),
        outputTokens,
        cacheReadTokens,
        cacheWriteTokens: 0,
      });
    }
  }

  return events;
}

export function getDefaultVsCodeStorageDirs(homeDir: string): string[] {
  const platform = process.platform;
  const editors = ['Code', 'Cursor', 'Windsurf', 'Antigravity', 'VSCodium'];
  const dirs: string[] = [];

  for (const editor of editors) {
    if (platform === 'darwin') {
      dirs.push(path.join(homeDir, 'Library', 'Application Support', editor, 'User', 'globalStorage'));
    } else if (platform === 'win32') {
      const appData = process.env.APPDATA || path.join(homeDir, 'AppData', 'Roaming');
      dirs.push(path.join(appData, editor, 'User', 'globalStorage'));
    } else {
      dirs.push(path.join(homeDir, '.config', editor, 'User', 'globalStorage'));
    }
  }
  return dirs;
}

export function scanAllLocalUsage(options: ScanOptions = {}): UsageEvent[] {
  const homeDir = options.homeDir || os.homedir();
  const sinceMs = options.sinceMs ?? 0;

  const claudeDir = options.claudeProjectsDir || path.join(homeDir, '.claude', 'projects');
  const codexDir = options.codexSessionsDir || path.join(homeDir, '.codex', 'sessions');
  const geminiDir = options.geminiDir || path.join(homeDir, '.gemini');
  const vscodeDirs = options.vscodeStorageDirs || getDefaultVsCodeStorageDirs(homeDir);

  const all: UsageEvent[] = [
    ...parseClaudeCodeLogs(claudeDir, sinceMs),
    ...parseCodexLogs(codexDir, sinceMs),
    ...parseClineAndRooLogs(vscodeDirs, sinceMs),
    ...parseGeminiCliLogs(geminiDir, sinceMs),
  ];

  all.sort((a, b) => a.timestamp - b.timestamp);
  return all;
}
