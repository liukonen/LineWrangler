# Architecture

This document describes only the project structure and architecture of LineWrangler.

## Project structure

```text
linewrangler/
├── package.json          # extension manifest, commands, views, MCP server provider
├── tsconfig.json         # TypeScript compiler options
├── esbuild.js            # bundles extension and MCP server
├── architecture.md      # this file
├── README.md             # user guide
├── engineer.md          # build, test, and tooling notes
└── src/
    ├── core/
    │   ├── transforms.ts       # pure transform functions (shared by all frontends)
    │   └── transforms.test.ts  # unit tests for transforms
    ├── vscode/
    │   ├── commands.ts         # registers `linewrangler.*` commands
    │   ├── editorScope.ts      # automatic selection scope and stored input state
    │   └── sidebarProvider.ts  # webview sidebar UI and command dispatch
    ├── mcp/
    │   ├── server.ts           # standalone MCP stdio server
    │   └── server.test.ts      # MCP handshake/tool-list/execution test
    ├── test/
    │   └── extension.test.ts   # VS Code extension-host tests
    └── extension.ts           # activation entry point
```

## Architecture overview

- **Shared core:** `src/core/transforms.ts` contains pure functions that take and return strings. No VS Code API, no webview, no MCP SDK.
- **VS Code commands:** `src/vscode/commands.ts` resolves the editor scope, calls the matching transform, and applies the edit.
- **Automatic scope:** `src/vscode/editorScope.ts` expands a non-empty selection to complete lines and falls back to the whole document when nothing is selected.
- **Sidebar:** `src/vscode/sidebarProvider.ts` renders collapsible groups and posts button clicks to registered commands.
- **MCP server:** `src/mcp/server.ts` registers one tool per transform and calls the same `transforms.ts` functions.
- **Build:** `esbuild.js` bundles `src/extension.ts` to `dist/extension.js` and `src/mcp/server.ts` to `dist/mcp-server.js`.

## Tooling

- `npm run compile` – type check, lint, and esbuild bundle.
- `npm run test:unit` – compile tests and run transform + MCP tests with Mocha.
- `npm test` – run VS Code extension-host tests.
- `npm run package` – production esbuild bundle.

## MCP functionality

The MCP stdio server exposes tools that mirror the transforms in `src/core/transforms.ts`. Tool names use the `linewrangler_` prefix, for example:

- `linewrangler_distinctLines`
- `linewrangler_duplicateLines`
- `linewrangler_matchingLines`
- `linewrangler_sortAsc`
- `linewrangler_sortDesc`
- `linewrangler_parseList`
- `linewrangler_trimLines`
- `linewrangler_singleLine`
- `linewrangler_minifyText`
- `linewrangler_toUpper`
- `linewrangler_toLower`
- `linewrangler_cutAtFirstLeft`
- `linewrangler_cutAtLastRight`
- `linewrangler_appendStart`
- `linewrangler_removeXmlNamespaces`
- `linewrangler_base64Encode`
- `linewrangler_urlDecode`

Tool input schemas mirror `ParseListOptions` (mode, delimiter, quote, skipEmpty, preserveDelimiter) where applicable.
