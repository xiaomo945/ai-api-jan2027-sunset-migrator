# Changelog

## 1.0.1 - 2026-12-29
- Added verified early-January 2027 breaking-change rules: `OAI-2027-004` (OpenAI `tts-1` / `tts-1-hd` / `gpt-4o-mini-tts` retiring Jan 6, 2027 -> `gpt-realtime-2.1-mini` Realtime API) and `BED-2027-001` (AWS Bedrock `anthropic.claude-opus-4-1-*` EOL Jan 8, 2027 -> `ResourceNotFoundException`).
- Embedded PMM `1200x627` preview banner (`media/banner.png`) locally inside VSIX for zero-external-dependency marketplace display.

## 1.0.0 - 2026-12-29
- Initial release: local scanner and CLI CI Gate for OpenAI Jan 14, 2027 retirements (gpt-4o, gpt-4o-mini, gpt-4.1, gpt-4.1-mini) and Anthropic Claude Opus 4.5 adaptive-thinking HTTP 400 mismatches, plus peak-moment diff preview Webview and SARIF 2.1.0 export.
