import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const rules = require('../src/sunsetRules.js');
const ROOT = path.resolve(import.meta.dirname, '..');

test('catches tts-1 (Jan 6), Bedrock Opus 4.1 (Jan 8), gpt-4o/4.1 (Jan 14) and Claude Opus 4.5 adaptive 400', () => {
  const src = [
    'const tts = "tts-1-hd";',
    'const ttsMini = "gpt-4o-mini-tts-2025-12-15";',
    'const bed = "anthropic.claude-opus-4-1-20250805-v1:0";',
    'const m1 = "gpt-4o-2024-11-20";',
    'const m2 = "gpt-4o-mini";',
    'const m3 = "gpt-4.1-mini";',
    'const model = "claude-opus-4-5";',
    'const thinking = { type: "adaptive" };'
  ].join('\n');
  const ids = rules.scanSourceText(src, 'app.js').map((f) => f.ruleId);
  for (const id of ['OAI-2027-004', 'BED-2027-001', 'OAI-2027-001', 'OAI-2027-002', 'OAI-2027-003', 'ANT-2027-001']) {
    assert.ok(ids.includes(id), `Expected ${id} in ${ids.join(',')}`);
  }
});

test('passes gpt-6-luna and compliant Claude config, enforces redlines', () => {
  const ok = 'const m = "gpt-6-luna"; const model = "claude-opus-4-5"; const thinking = { type: "enabled", budget_tokens: 4096 };';
  assert.equal(rules.scanSourceText(ok, 'ok.js').length, 0);
  const sarif = rules.toSarif([]);
  assert.equal(sarif.version, '2.1.0');

  const forbidden = /\b(Permanent|Lifetime|Forever|Perpetual|PayPal|useaitools\.me|workers\.dev|prod_4jslo|prod_6NCT|prod_3jJI|prod_7O6F|Zero-PII|RAM-only)\b|\u2014|&mdash|49\/yr|19\/mo|3 free|5 free/i;
  for (const rel of ['package.json', 'README.md', 'CHANGELOG.md', 'src/extension.js', 'src/cli.js', 'src/sunsetRules.js']) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!forbidden.test(content), `Redline hit in ${rel}`);
  }
});
