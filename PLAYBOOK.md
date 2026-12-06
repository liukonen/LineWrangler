# PLAYBOOK 01 — First-Pass Implementation (For OpenRouter Free Model)

## CRITICAL RULES FOR THIS RUN
1. **Do NOT guess file paths or existing functions.** Always read files in `C:\Users\liuko\projects\github\htmlTextEditor` first before porting any logic.
2. **Do NOT import `vscode` inside `src/core/` or `src/mcp/`.** Keep `src/core/transforms.ts` pure TypeScript with zero external editor or DOM dependencies.
3. **Do NOT invent non-existent APIs.** Only use standard Node.js built-ins, documented VS Code extension APIs (`vscode.commands`, `vscode.window`, `vscode.workspace`, `vscode.lm.registerMcpServerDefinitionProvider`, `vscode.WebviewViewProvider`), and `@modelcontextprotocol/sdk`.
4. **Create every file listed below** unless a file already exists from scaffolding and only needs updates.
5. **Run tests and builds before finishing.** Never claim tests or builds pass without running the commands.

---

## SOURCE & TARGET PATHS
- **Source PWA repo (read-only reference):** `C:\Users\liuko\projects\github\htmlTextEditor`
- **Target VS Code extension repo:** Current workspace (`linewrangler`)

---

## STEP 1: Inspect `C:\Users\liuko\projects\github\htmlTextEditor`
1. List all files in `C:\Users\liuko\projects\github\htmlTextEditor`.
2. Read the HTML, JS, and CSS files in that directory to find how the existing string transforms and UI controls work.
3. Note the exact behavior and edge cases for:
   - List operations (distinct lines, duplicate lines, matching/intersecting lines, sorting, list parsing/joining/wrapping)
   - Cut/truncate operations (first/last, left/right relative to a delimiter)
   - Line prefix/suffix operations (append start, append end, trim lines, single line / collapse lines, minify)
   - XML namespace removal
   - Base64 encode/decode and URL encode/decode
4. Ignore browser-only speech (`Speak`), PWA service worker setup, and heavy generic code formatters.

---

## STEP 2: Target File Structure
Create or update these files in `linewrangler`:

```text
media/
  sidebar-icon.svg
  icon.png
src/
  core/
    transforms.ts
    transforms.test.ts
  vscode/
    editorScope.ts
    commands.ts
    sidebarProvider.ts
  mcp/
    server.ts
  extension.ts
package.json
tsconfig.json
esbuild.js
.vscodeignore
README.md
LICENSE
```

If `media/sidebar-icon.svg` does not exist yet, create it using this SVG (credit Lucide Icons, MIT License):

```xml
<!-- Adapted from Lucide Icons ([https://lucide.dev](https://lucide.dev)) - MIT License -->
<svg xmlns="[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)" width="24" height="24" viewBox="0 0 24 24"
     fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <line x1="3" y1="6" x2="21" y2="6" />
  <path d="M3 12h15a3 3 0 1 1 0 6h-4" />
  <polyline points="16 16 14 18 16 20" />
  <line x1="3" y1="18" x2="10" y2="18" />
</svg>
```

---

## STEP 3: Implement `src/core/transforms.ts`
Port the logic from `C:\Users\liuko\projects\github\htmlTextEditor` into `src/core/transforms.ts` with clear TypeScript types.

### Helper Rule for Line Endings
Write a small helper so multi-line functions preserve `\r\n` if the input uses `\r\n`, otherwise `\n`:
- Detect `const eol = text.includes('\r\n') ? '\r\n' : '\n';`
- Split lines with `text.split(/\r?\n/)`
- Join lines with `.join(eol)`

### Required Functions to Export from `src/core/transforms.ts`
1. `distinctLines(text: string): string`
   - Keeps first occurrence of each line, removes later duplicates, preserves line order.
2. `duplicateLines(text: string): string`
   - Returns lines that appear more than once (deduplicated in output order or matching source behavior).
3. `matchingLines(listA: string, listB: string): string`
   - Returns lines from `listA` that also appear in `listB` (without duplicates).
4. `sortLines(text: string, direction: 'asc' | 'desc', numeric?: boolean): string`
   - Sorts lines ascending or descending.
5. `parseList(text: string, options: { mode: 'linesToDelimited' | 'delimitedToLines'; delimiter: string; quote?: string; skipEmpty?: boolean }): string`
   - Converts lines into a delimited (and optionally quoted) single string, or splits a delimited string into lines.
6. `cutAtFirstLeft(text: string, delimiter: string): string`
   - For each line: if `delimiter` is empty or not found, return line as-is; otherwise return `line.slice(0, idx)`.
7. `cutAtFirstRight(text: string, delimiter: string): string`
   - For each line: if `delimiter` is empty or not found, return line as-is; otherwise return `line.slice(idx + delimiter.length)`.
8. `cutAtLastLeft(text: string, delimiter: string): string`
   - For each line: if `delimiter` is empty or not found, return line as-is; otherwise return `line.slice(0, idx)` using `lastIndexOf`.
9. `cutAtLastRight(text: string, delimiter: string): string`
   - For each line: if `delimiter` is empty or not found, return line as-is; otherwise return `line.slice(idx + delimiter.length)` using `lastIndexOf`.
10. `appendStart(text: string, prefix: string, skipEmpty?: boolean): string`
    - Prepends `prefix` to each line (skipping empty lines when `skipEmpty` is `true`).
11. `appendEnd(text: string, suffix: string, skipEmpty?: boolean): string`
    - Appends `suffix` to each line (skipping empty lines when `skipEmpty` is `true`).
12. `trimLines(text: string): string`
    - Trims leading and trailing whitespace on each line.
13. `singleLine(text: string, separator?: string): string`
    - Collapses lines into one line using `separator` (default `' '`).
14. `minifyText(text: string): string`
    - Collapses extra whitespace / minifies text per `htmlTextEditor` behavior.
15. `removeXmlNamespaces(text: string): string`
    - Removes `xmlns` and `xmlns:*` declarations and tag/attribute namespace prefixes while keeping element text intact.
16. `base64Encode(text: string, perLine?: boolean): string`
    - Uses `Buffer.from(s, 'utf8').toString('base64')`.
17. `base64Decode(text: string, perLine?: boolean): string`
    - Decodes Base64 safely and throws a clear `Error` if input is invalid.
18. `urlEncode(text: string, perLine?: boolean): string`
    - Uses `encodeURIComponent`.
19. `urlDecode(text: string, perLine?: boolean): string`
    - Uses `decodeURIComponent` and throws a clear `Error` on malformed percent-encoding.

---

## STEP 4: Implement Editor Scope & Commands (`src/vscode/`)
1. **`src/vscode/editorScope.ts`:**
   - Support scope modes: `'auto' | 'selection' | 'document'`.
   - In `'auto'` mode: if any selection in `editor.selections` has `!selection.isEmpty`, transform those selections (expanding line-based edits to full start/end lines and deduplicating overlapping line ranges). If all selections are empty, transform the entire document.
   - In `'selection'` mode: transform non-empty selections (or show an info message if nothing is selected).
   - In `'document'` mode: transform the full document regardless of selection.
   - Perform edits inside a single `await editor.edit(...)` call so undo is one step.
   - Store and reuse last-used inputs (prefix, suffix, delimiter) via `context.workspaceState`.
2. **`src/vscode/commands.ts`:**
   - Register commands prefixed with `linewrangler.` for every transform in `src/core/transforms.ts` so they appear in the `F1` / Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`) and in a `LineWrangler` right-click submenu (`editor/context`).
   - Use `vscode.window.showInputBox` when a command needs a delimiter, prefix, suffix, or second list.

---

## STEP 5: Implement Sidebar Webview (`src/vscode/sidebarProvider.ts`)
1. Register an Activity Bar container and view in `package.json` (`viewsContainers.activitybar` -> `views.linewrangler-sidebar`).
2. Implement `WebviewViewProvider` with a UI layout inspired by `htmlTextEditor`:
   - Scope selector (`Auto`, `Selection`, `Entire Document`)
   - Input fields for `Delimiter`, `Prefix`, `Suffix`, and a `Skip empty lines` toggle
   - Grouped buttons for Lists/Lines, Cut/Affix, and Payload/Codec
3. Send postMessage events from webview to extension host and execute transforms on the active editor.
4. Include a `Content-Security-Policy` with a per-render nonce.

---

## STEP 6: Implement Standalone & VS Code MCP Server (`src/mcp/server.ts` & `src/extension.ts`)
1. Use `@modelcontextprotocol/sdk` (`McpServer` and `StdioServerTransport`) in `src/mcp/server.ts`.
2. Expose tools wrapping `src/core/transforms.ts` functions with clear names and input schemas.
3. Connect `StdioServerTransport` so `node dist/mcp-server.js` runs standalone outside VS Code for external agents (Claude Code, OpenCode, Cursor, Continue).
4. In `src/extension.ts`, register the MCP server definition provider via `vscode.lm.registerMcpServerDefinitionProvider` pointing to `dist/mcp-server.js` (matching `contributes.mcpServerDefinitionProviders` in `package.json`).

---

## STEP 7: Build Config, Unit Tests, & Verification
1. Configure `esbuild.js` to bundle:
   - `dist/extension.js` (with `vscode` marked external)
   - `dist/mcp-server.js` (standalone Node bundle with `#!/usr/bin/env node` shebang and zero `vscode` imports)
2. Write unit tests in `src/core/transforms.test.ts` testing every exported function, `\n` vs `\r\n`, empty inputs, delimiter edge cases, XML namespace stripping, Base64/URL encoding/decoding + error cases, and an MCP `stdio` handshake/tool call test.
3. Run the test suite and build commands:
   - Run tests
   - Run `npm run package` (or build script)
   - Run `npx @vscode/vsce package`
4. Report exact commands run and their pass/fail results.