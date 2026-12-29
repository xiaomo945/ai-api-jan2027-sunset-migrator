'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vscode = require('vscode');
const rules = require('./sunsetRules');

const SOLO_PASS_9_URL = 'https://www.creem.io/product/prod_34dKCEf27Tx4xWTisGufUx';
const TEAM_PASS_49_URL = 'https://www.creem.io/product/prod_1CENIyBiLdpYRZkObnGTce';
const CLAIM_URL = 'https://secops-api.tryouraitools.com/claim';

const CI_WORKFLOW_SNIPPET = `name: AI API Jan 2027 Sunset Gate
on: [pull_request]
jobs:
  sunset-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npx --yes github:xiaomo945/ai-api-jan2027-sunset-migrator .
`;

const EXPENSE_NOTE = [
  'Quick engineering reliability request: Before OpenAI retires gpt-4o / gpt-4.1 on Jan 14, 2027 (and to prevent Claude Opus 4.5 adaptive-thinking HTTP 400 errors), we scanned our repo with AI API Jan 2027 Sunset Migrator.',
  `30-Day Solo Pass ($9 one-time, zero auto-renew): ${SOLO_PASS_9_URL}`,
  `90-Day Team Pass ($49 one-time, up to 5 devs, 15,000 hosted API checks across 5 gateways, zero auto-renew): ${TEAM_PASS_49_URL}`,
  `Key Claim & mcp.json (2 free calls/day per IP): ${CLAIM_URL}`,
  'Instant PDF/VAT receipt via Creem included for accounting.'
].join('\n');

const SCAN_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.py', '.json', '.yml', '.yaml', '.env', '.md']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.sunset-audit', 'venv', '__pycache__']);

let lastFindings = [];
let diagnostics = null;
let treeProvider = null;

function collectFiles(rootDir, acc = []) {
  if (!fs.existsSync(rootDir)) return acc;
  for (const ent of fs.readdirSync(rootDir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const full = path.join(rootDir, ent.name);
    if (ent.isDirectory()) collectFiles(full, acc);
    else if (SCAN_EXTS.has(path.extname(ent.name).toLowerCase())) {
      try {
        if (fs.statSync(full).size <= 512 * 1024) acc.push(full);
      } catch {}
    }
  }
  return acc;
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function showPeakMomentWebview(findings) {
  const panel = vscode.window.createWebviewPanel(
    'aiApiSunsetGate',
    'Jan 2027 Sunset Migration Preview',
    vscode.ViewColumn.Beside,
    { enableScripts: false }
  );
  const previewRows = findings.slice(0, 2).map((f) =>
    `<div style="margin:8px 0;padding:10px;border:1px solid #334155;border-radius:6px;background:#0f172a">
       <div style="color:#f87171;font-weight:bold">${escapeHtml(f.ruleId)} &middot; ${escapeHtml(f.file)}:${f.line}</div>
       <div style="color:#cbd5e1;font-family:monospace;font-size:12px">- ${escapeHtml(f.previewBefore)}</div>
       <div style="color:#34d399;font-family:monospace;font-size:12px">+ ${escapeHtml(f.previewAfter)}</div>
     </div>`
  ).join('');
  panel.webview.html = `<!doctype html><html><body style="font-family:sans-serif;padding:18px;color:#e2e8f0;background:#020617">
    <h2 style="margin-top:0">${findings.length} Breaking Jan 2027 API Reference(s) Found</h2>
    <p style="color:#94a3b8">Local detection is 100% free (zero upload). Previewing first ${Math.min(2, findings.length)} replacement diff(s) below:</p>
    ${previewRows || '<p>No breaking calls detected yet. Run workspace scan first.</p>'}
    <hr style="border-color:#1e293b;margin:16px 0" />
    <h3>Unlock Hosted CI Gate &amp; 5-Gateway SecOps Suite</h3>
    <p style="color:#cbd5e1">One-time passes via Creem with instant PDF/VAT receipt and <b>zero auto-renew</b>:</p>
    <ul>
      <li><b>$9 30-Day Solo Pass</b> (1,000 hosted API checks) - <a style="color:#38bdf8" href="${SOLO_PASS_9_URL}">${SOLO_PASS_9_URL}</a></li>
      <li><b>$49 90-Day Team Pass</b> (up to 5 devs, 15,000 calls across 5 gateways) - <a style="color:#38bdf8" href="${TEAM_PASS_49_URL}">${TEAM_PASS_49_URL}</a></li>
      <li><b>Claim Key &amp; mcp.json</b> (2 free calls/day per IP) - <a style="color:#38bdf8" href="${CLAIM_URL}">${CLAIM_URL}</a></li>
    </ul>
    <p style="color:#94a3b8;font-size:12px">Tip: run <i>Copy 60s Manager Expense Note</i> from the Command Palette to expense this on your team card. Verify model migrations in staging before shipping.</p>
  </body></html>`;
}

class SunsetTreeProvider {
  constructor() {
    this._onDidChange = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChange.event;
  }
  refresh() { this._onDidChange.fire(); }
  getTreeItem(el) { return el; }
  getChildren() {
    if (!lastFindings.length) {
      const scan = new vscode.TreeItem('Run "Scan Workspace Locally (Zero Upload)"');
      scan.command = { command: 'aiApiSunset.scanWorkspace', title: 'Scan' };
      const ci = new vscode.TreeItem('Copy GitHub Action CI Gate Snippet');
      ci.command = { command: 'aiApiSunset.copyCiWorkflow', title: 'Copy CI Gate' };
      return [scan, ci];
    }
    const items = lastFindings.slice(0, 80).map((f) => new vscode.TreeItem(`[${f.severity}] ${f.file}:${f.line} ${f.matched} -> ${f.replacement}`));
    const gate = new vscode.TreeItem(`Preview Diff & Unlock Team CI Gate (${lastFindings.length} hit(s))`);
    gate.command = { command: 'aiApiSunset.openUpgradeGate', title: 'Preview Diff' };
    items.unshift(gate);
    return items;
  }
}

function activate(context) {
  diagnostics = vscode.languages.createDiagnosticCollection('aiApiSunset');
  treeProvider = new SunsetTreeProvider();
  context.subscriptions.push(
    diagnostics,
    vscode.window.registerTreeDataProvider('aiApiSunsetView', treeProvider),
    vscode.commands.registerCommand('aiApiSunset.scanWorkspace', () => {
      diagnostics.clear();
      const ws = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
      const files = ws ? collectFiles(ws.uri.fsPath) : [];
      lastFindings = [];
      const byFile = new Map();
      for (const fp of files) {
        const rel = ws ? path.relative(ws.uri.fsPath, fp) : path.basename(fp);
        const list = rules.scanSourceText(fs.readFileSync(fp, 'utf8'), rel);
        if (list.length) {
          lastFindings.push(...list);
          byFile.set(fp, list);
        }
      }
      for (const [fp, list] of byFile.entries()) {
        diagnostics.set(vscode.Uri.file(fp), list.map((f) => {
          const lineIdx = Math.max(0, (f.line || 1) - 1);
          const sev = f.severity === 'MEDIUM' ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Error;
          const d = new vscode.Diagnostic(new vscode.Range(lineIdx, 0, lineIdx, 120), `[${f.ruleId}] ${f.message}`, sev);
          d.source = 'AI API Jan 2027 Sunset';
          return d;
        }));
      }
      treeProvider.refresh();
      if (lastFindings.length >= 3) {
        vscode.window.showWarningMessage(
          `Found ${lastFindings.length} Jan 2027 breaking API reference(s).`,
          'Preview Fix Diff',
          'Copy Expense Note'
        ).then((sel) => {
          if (sel === 'Preview Fix Diff') showPeakMomentWebview(lastFindings);
          else if (sel === 'Copy Expense Note') vscode.commands.executeCommand('aiApiSunset.copyExpenseNote');
        });
      } else {
        vscode.window.showInformationMessage(`AI API Sunset Scan: ${files.length} file(s), ${lastFindings.length} hit(s).`);
      }
    }),
    vscode.commands.registerCommand('aiApiSunset.openUpgradeGate', () => {
      showPeakMomentWebview(lastFindings);
    }),
    vscode.commands.registerCommand('aiApiSunset.exportSarif', () => {
      const ws = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
      if (!ws) {
        vscode.window.showWarningMessage('Open a workspace folder before exporting SARIF.');
        return;
      }
      const outDir = path.join(ws.uri.fsPath, '.sunset-audit');
      fs.mkdirSync(outDir, { recursive: true });
      const outPath = path.join(outDir, 'report.sarif.json');
      const pkg = JSON.parse(fs.readFileSync(path.join(context.extensionPath, 'package.json'), 'utf8'));
      fs.writeFileSync(outPath, JSON.stringify(rules.toSarif(lastFindings, pkg.version), null, 2), 'utf8');
      vscode.window.showInformationMessage(`Wrote SARIF 2.1.0 report (${lastFindings.length} findings) to ${outPath}.`);
      if (lastFindings.length >= 3) showPeakMomentWebview(lastFindings);
    }),
    vscode.commands.registerCommand('aiApiSunset.copyCiWorkflow', async () => {
      await vscode.env.clipboard.writeText(CI_WORKFLOW_SNIPPET);
      vscode.window.showInformationMessage('Copied GitHub Action CI Gate YAML snippet.');
    }),
    vscode.commands.registerCommand('aiApiSunset.copyExpenseNote', async () => {
      await vscode.env.clipboard.writeText(EXPENSE_NOTE);
      vscode.window.showInformationMessage('Copied 60s Manager Expense Note (Creem PDF/VAT receipt).');
    })
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
