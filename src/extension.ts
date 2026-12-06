import * as vscode from 'vscode';
import { registerCommands } from './vscode/commands';
import { LineWranglerSidebarProvider } from './vscode/sidebarProvider';

export function activate(context: vscode.ExtensionContext): void {
	console.log('Congratulations, your extension "linewrangler" is now active!');

	const commandDisposables = registerCommands(context);
	context.subscriptions.push(...commandDisposables);

	const sidebarProvider = new LineWranglerSidebarProvider(context.extensionUri, context);
	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider(LineWranglerSidebarProvider.viewType, sidebarProvider)
	);

	const mcpProvider = {
		provideMcpServerDefinitions(): vscode.ProviderResult<vscode.McpStdioServerDefinition[]> {
			const script = context.asAbsolutePath('dist/mcp-server.js');
			const definition = new vscode.McpStdioServerDefinition(
				'LineWrangler MCP',
				process.execPath,
				[script],
				{},
				'0.0.1'
			);
			return [definition];
		},
	};

	context.subscriptions.push(
		vscode.lm.registerMcpServerDefinitionProvider('linewrangler.mcp-server', mcpProvider)
	);
}

export function deactivate(): void {}
