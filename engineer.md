# Engineer notes

These are the build, test, debug, and MCP setup notes for LineWrangler. For a user-friendly overview, see [README.md](README.md). For architecture, see [architecture.md](architecture.md).

## Requirements

- VS Code `^1.146.0`
- Node.js 18 or later to build or run the standalone MCP server.

## Build and test

```sh
npm install
npm run compile
npm run test:unit
npm test
npm run package
npx @vscode/vsce package
```

- `test:unit` runs the transform suite and a stdio MCP handshake/tool-call integration test.
- `npm test` runs the VS Code extension-host tests and may download the configured VS Code test build on its first run.

## Debug

Open the nested `linewrangler` folder as your VS Code workspace. Press **F5**; the `Run Extension` debug configuration compiles the extension first, then launches an Extension Development Host window.

## MCP client setup

Replace `/absolute/path/to/linewrangler` with the folder containing the extension repository. Use an absolute path so clients launched from another working directory can find the bundle.

### Claude Code

```sh
claude mcp add --scope user linewrangler -- node /absolute/path/to/linewrangler/dist/mcp-server.js
```

### OpenCode

```sh
opencode mcp add linewrangler -- node /absolute/path/to/linewrangler/dist/mcp-server.js
```

### Cursor

Add this server entry to Cursor's `mcp.json`:

```json
{
  "mcpServers": {
    "linewrangler": {
      "command": "node",
      "args": ["/absolute/path/to/linewrangler/dist/mcp-server.js"]
    }
  }
}
```

### Continue

Add the server to the `mcpServers` section of Continue's `config.yaml`:

```yaml
mcpServers:
  - name: LineWrangler
    type: stdio
    command: node
    args:
      - /absolute/path/to/linewrangler/dist/mcp-server.js
```

In VS Code, the extension also contributes a LineWrangler MCP provider, so no external client configuration is needed to use its tools from VS Code's MCP integrations.

The server exposes tools such as `linewrangler_distinctLines`, `linewrangler_matchingLines`, `linewrangler_parseList`, `linewrangler_cutAtFirstLeft`, and `linewrangler_base64Decode`.

## Credits and references

- Icon adapted from [Lucide Icons](https://lucide.dev) — MIT License.
- LineWrangler is MIT-licensed; see [LICENSE](LICENSE).
- [VS Code Extension API](https://code.visualstudio.com/api)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
