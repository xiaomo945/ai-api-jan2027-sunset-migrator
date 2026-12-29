# AI API Jan 2027 Sunset Migrator (GPT-4o & Claude Thinking)

Catch breaking **January 14, 2027 OpenAI API retirements** (`gpt-4o`, `gpt-4o-mini`, `gpt-4.1`, `gpt-4.1-mini` -> `gpt-6-luna`) and **Anthropic Claude Opus 4.5 adaptive-thinking HTTP 400 mismatches** locally before production breaks.

## 1-Line GitHub Action / CI Gate (Copy-Paste)
```yaml
- run: npx --yes github:xiaomo945/ai-api-jan2027-sunset-migrator .
```
Fails CI with exit code `1` whenever critical retiring model snapshots or incompatible thinking parameters are found.

## Free Local Checks ($0, Zero Upload)
- `OAI-2027-001` / `OAI-2027-002`: flags `gpt-4o` / `gpt-4o-2024-08-06` / `gpt-4o-2024-11-20` / `gpt-4o-mini` scheduled for **Jan 14, 2027** retirement.
- `OAI-2027-003`: flags `gpt-4.1` / `gpt-4.1-mini` snapshots retiring **Jan 14, 2027**.
- `ANT-2027-001`: catches `thinking: { type: "adaptive" }` paired with Claude Opus 4.5 (returns HTTP 400; requires `enabled` + `budget_tokens`).
- `ANT-2027-002`: flags legacy `budget_tokens` on Claude 4.6/4.7 targets.
- Exports SARIF 2.1.0 + preview replacement diffs locally.

## Optional Hosted SecOps & CI Team Passes (Creem, Instant PDF/VAT Receipt)
- **Free Sandbox**: `2 free calls/day per IP` at `https://secops-api.tryouraitools.com/claim`
- **30-Day Solo Pass ($9 one-time, zero auto-renew)**: `https://www.creem.io/product/prod_34dKCEf27Tx4xWTisGufUx`
- **90-Day Team Pass ($49 one-time, up to 5 devs, 15,000 calls across 5 gateways, zero auto-renew)**: `https://www.creem.io/product/prod_1CENIyBiLdpYRZkObnGTce`

> Verify migrated model slugs, pricing, and output behavior in staging before deploying to production.
