'use strict';

/**
 * Deterministic local scanner for January 2027 LLM API breaking changes:
 * - OpenAI GPT-4o / GPT-4.1 snapshots scheduled for retirement on Jan 14, 2027 (replacement: gpt-6-luna).
 * - Anthropic Claude Opus 4.5 vs adaptive thinking parameter mismatch (HTTP 400).
 * Technical code-pattern preflight only; verify model slugs against your provider account docs.
 */

const OPENAI_SUNSET_PATTERNS = [
  { id: 'OAI-2027-001', regex: /['"`](gpt-4o(?:-2024-08-06|-2024-11-20)?)['"`]/g, severity: 'CRITICAL', replacement: 'gpt-6-luna', deadline: '2027-01-14', message: 'OpenAI GPT-4o snapshot retires Jan 14, 2027. Migrate to gpt-6-luna (verify pricing/behavior in staging).' },
  { id: 'OAI-2027-002', regex: /['"`](gpt-4o-mini(?:-2024-07-18)?)['"`]/g, severity: 'CRITICAL', replacement: 'gpt-6-luna', deadline: '2027-01-14', message: 'OpenAI GPT-4o mini retires Jan 14, 2027. Migrate to gpt-6-luna (verify token budget in staging).' },
  { id: 'OAI-2027-003', regex: /['"`](gpt-4\.1(?:-mini)?)['"`]/g, severity: 'HIGH', replacement: 'gpt-6-luna', deadline: '2027-01-14', message: 'OpenAI GPT-4.1 / GPT-4.1 mini snapshot retires Jan 14, 2027. Review migration to gpt-6-luna.' }
];

function scanSourceText(text, fileName = 'file.js') {
  const findings = [];
  const lines = String(text || '').split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of OPENAI_SUNSET_PATTERNS) {
      rule.regex.lastIndex = 0;
      let m;
      while ((m = rule.regex.exec(line)) !== null) {
        findings.push({
          ruleId: rule.id,
          severity: rule.severity,
          file: fileName,
          line: i + 1,
          matched: m[1],
          replacement: rule.replacement,
          previewBefore: line.trim().slice(0, 120),
          previewAfter: line.replace(m[1], rule.replacement).trim().slice(0, 120),
          deadline: rule.deadline,
          message: rule.message
        });
      }
    }
  }

  const whole = String(text || '');
  const hasOpus45 = /claude-opus-4-5|claude-opus-4\.5/i.test(whole);
  const hasAdaptive = /["']?type["']?\s*[:=]\s*["']adaptive["']/.test(whole);
  const hasBudgetTokens = /budget_tokens\s*[:=]/.test(whole);

  if (hasOpus45 && hasAdaptive) {
    const idx = lines.findIndex((l) => /adaptive/.test(l));
    findings.push({
      ruleId: 'ANT-2027-001',
      severity: 'CRITICAL',
      file: fileName,
      line: idx >= 0 ? idx + 1 : 1,
      matched: 'type: "adaptive" with Claude Opus 4.5',
      replacement: 'type: "enabled", budget_tokens: 4096',
      previewBefore: idx >= 0 ? lines[idx].trim().slice(0, 120) : 'thinking: { type: "adaptive" }',
      previewAfter: 'thinking: { type: "enabled", budget_tokens: 4096 }',
      deadline: 'immediate-400',
      message: 'Claude Opus 4.5 does not support thinking.type="adaptive" and returns HTTP 400. Use explicit enabled + budget_tokens, or upgrade model to Claude 4.6+.'
    });
  } else if (!hasOpus45 && /claude-(?:opus|sonnet)-4(?:[.-][67])/i.test(whole) && hasBudgetTokens) {
    const idx = lines.findIndex((l) => /budget_tokens/.test(l));
    findings.push({
      ruleId: 'ANT-2027-002',
      severity: 'MEDIUM',
      file: fileName,
      line: idx >= 0 ? idx + 1 : 1,
      matched: 'legacy budget_tokens with Claude 4.6/4.7',
      replacement: 'thinking: { type: "adaptive" }',
      previewBefore: idx >= 0 ? lines[idx].trim().slice(0, 120) : 'thinking: { type: "enabled", budget_tokens: ... }',
      previewAfter: 'thinking: { type: "adaptive" }',
      deadline: '2027-migration',
      message: 'Newer Claude 4.6/4.7 models favor adaptive thinking (thinking.type="adaptive") over manual budget_tokens.'
    });
  }

  return findings;
}

function toSarif(findings, version = '1.0.0') {
  const lvl = { CRITICAL: 'error', HIGH: 'error', MEDIUM: 'warning', LOW: 'note' };
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: {
        driver: {
          name: 'AI API Jan 2027 Sunset Migrator',
          version,
          informationUri: 'https://github.com/xiaomo945/ai-api-jan2027-sunset-migrator'
        }
      },
      results: findings.map((f) => ({
        ruleId: f.ruleId,
        level: lvl[f.severity] || 'warning',
        message: { text: `${f.message} (${f.matched} -> ${f.replacement})` },
        locations: [{
          physicalLocation: {
            artifactLocation: { uri: f.file },
            region: { startLine: f.line || 1 }
          }
        }]
      }))
    }]
  };
}

module.exports = { scanSourceText, toSarif };
