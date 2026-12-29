#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const rules = require('./sunsetRules');

const SCAN_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.py', '.json', '.yml', '.yaml', '.env', '.md']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.sunset-audit', 'venv', '__pycache__']);

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  const st = fs.statSync(dir);
  if (st.isFile()) return [dir];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, acc);
    else if (SCAN_EXTS.has(path.extname(ent.name).toLowerCase())) {
      try { if (fs.statSync(full).size <= 512 * 1024) acc.push(full); } catch {}
    }
  }
  return acc;
}

const target = process.argv[2] || '.';
const files = walk(target);
const findings = [];
for (const fp of files) {
  findings.push(...rules.scanSourceText(fs.readFileSync(fp, 'utf8'), path.relative(process.cwd(), fp) || path.basename(fp)));
}
console.log(JSON.stringify({
  filesScanned: files.length,
  count: findings.length,
  preview: findings.slice(0, 5),
  soloPass9: 'https://www.creem.io/product/prod_34dKCEf27Tx4xWTisGufUx',
  teamPass49: 'https://www.creem.io/product/prod_1CENIyBiLdpYRZkObnGTce',
  claim: 'https://secops-api.tryouraitools.com/claim'
}, null, 2));
if (findings.some((f) => f.severity === 'CRITICAL')) process.exit(1);
