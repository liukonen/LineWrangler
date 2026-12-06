# PLAYBOOK 02 — Luna Review, Bug Hunt & Hardening Pass

## ROLE & GOAL
Audit and harden the `linewrangler` repository produced by the first-pass OpenRouter model against the original logic in `C:\Users\liuko\projects\github\htmlTextEditor` and the product requirements.

Treat the first pass as untrusted draft code: find subtle bugs, edge-case failures, broken VS Code or MCP wiring, and UX rough spots—and fix them directly.

---

## AUDIT CHECKLIST

### 1. Fidelity to `C:\Users\liuko\projects\github\htmlTextEditor`
- Compare every function in `src/core/transforms.ts` against the actual implementation in `C:\Users\liuko\projects\github\htmlTextEditor`.
- Fix any behavioral drift (for example: default separators in `singleLine`, how `minifyText` handles strings vs whitespace, how `parseList` handles quotes/escapes/empty items, or how `matchingLines` / `duplicateLines` behave on duplicates).
- Ensure zero `vscode` or DOM imports exist in `src/core/transforms.ts` or `src/mcp/server.ts`.

### 2. Edge Cases & Input Safety
- Test and harden all functions against:
  - Empty strings `""`, whitespace-only lines, trailing newlines, and mixed/CRLF (`\r\n`) vs LF (`\n`) line endings.
  - Missing delimiters, repeated delimiters, and empty delimiters in `cutAtFirst*` and `cutAtLast*`.
  - Complex XML: default `xmlns="..."`, prefixed `xmlns:ns="..."`, nested prefixed tags, namespaced attributes, CDATA, and text nodes (ensuring inner text/values aren't mangled).
  - Invalid Base64 strings and malformed URL percent-escapes (`%E0%A4%A`, `%ZZ`) throwing clear, descriptive errors rather than silent corruption.

### 3. Editor Scope, Multi-Cursor & Undo Behavior (`src/vscode/`)
- Verify `F1` Command Palette commands and `editor/context` submenu items work cleanly on:
  - Non-empty selection (including partial-line drag selections)
  - Multi-cursor selections (no overlapping edit conflicts or skipped/duplicated lines)
  - Empty selection / full document fallback
- Confirm every edit applies in a single `editor.edit` operation so `Ctrl+Z` / `Cmd+Z` undoes the entire operation at once.
- Check that last-used inputs (`showInputBox` defaults) persist nicely without annoying friction.

### 4. Sidebar Webview (`src/vscode/sidebarProvider.ts`)
- Check theme integration (uses VS Code CSS variables), layout clarity (mirrors `htmlTextEditor` cleanly without bloat), scope toggle (`Auto` / `Selection` / `Entire Document`), and inline inputs (`Delimiter`, `Prefix`, `Suffix`, `Skip empty lines`).
- Verify `Content-Security-Policy` nonce usage, message handling safety, and disposal cleanup.

### 5. MCP Server & External Agent Compatibility (`src/mcp/server.ts` & `src/extension.ts`)
- Verify `dist/mcp-server.js` runs cleanly standalone via `node dist/mcp-server.js` with zero `vscode` imports and zero `console.log` writes to `stdout` (which would corrupt JSON-RPC `stdio` frames—use `stderr` if logging).
- Verify tool names, descriptions, and Zod schemas are clean and accurate.
- Verify `vscode.lm.registerMcpServerDefinitionProvider` in `src/extension.ts` matches `contributes.mcpServerDefinitionProviders` in `package.json` and launches the bundled server cleanly.
- Document clear external client setup examples (Claude Code, OpenCode, Continue, Cursor) in `README.md`.

### 6. Tests, Packaging & Documentation
- Expand `src/core/transforms.test.ts` and MCP integration tests to cover every bug found and fixed during the audit.
- Verify `.vscodeignore`, `package.json` metadata/icon/license, `README.md` (including Lucide SVG attribution and zero-telemetry/MIT positioning), `npm run package`, and `npx @vscode/vsce package`.
- Summarize all findings, fixes made, remaining risks (if any), and final test/package verification output.

### Sidebar UI Layout Specification (Mirroring htmlTextEditor)
Inspect `https://liukonen.dev/htmlTextEditor/` and `C:\Users\liuko\projects\github\htmlTextEditor` to match control labels and behavior, arranged into four compact vertical zones inside the VS Code sidebar webview:
1. **Top Scope & Line Rules:** Scope selector (`Auto`, `Selection`, `Entire Document`) + `Skip empty lines` checkbox.
2. **Parameter Inputs:** Compact fields for `Delimiter`, `Prefix`, and `Suffix` (persisted across actions).
3. **Grouped Action Buttons (2-column grid):**
   - **List & Line:** `Distinct`, `Duplicates`, `Matching`, `Sort A→Z`, `Sort Z→A`, `Parse List`, `Trim`, `Single Line`, `Minify`
   - **Cut & Affix:** `Append Start`, `Append End`, `Cut 1st Left`, `Cut 1st Right`, `Cut Last Left`, `Cut Last Right`
   - **Payload & Codec:** `Strip XML NS`, `Base64 Encode`, `Base64 Decode`, `URL Encode`, `URL Decode`
4. **Compact Status Footer:** Single-line confirmation showing the last action and target scope (`Selection` or `Document`), using native VS Code CSS variables and strict nonce-based CSP.

Confirm media/sidebar-icon.svg exists, uses currentColor with clean strokes rather than hardcoded fills that break in light/dark themes, and is not blocked by .vscodeignore.

Confirm package.json contributes.viewsContainers.activitybar points "icon" to "./media/sidebar-icon.svg", contributes.views matches the container ID, and registerWebviewViewProvider uses the exact same view ID (linewrangler-sidebar).

(Add "Icon adapted from Lucide Icons (MIT License)" to your README.md credits section.)