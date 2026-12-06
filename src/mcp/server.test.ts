import * as assert from 'assert';
import { ChildProcessWithoutNullStreams, spawn } from 'child_process';
import { createInterface } from 'readline';
import { resolve } from 'path';

describe('standalone MCP stdio server', () => {
	it('handshakes, lists tools, and executes a transform without stdout noise', async function () {
		this.timeout(15000);
		const serverPath = resolve(process.cwd(), 'dist', 'mcp-server.js');
		const child: ChildProcessWithoutNullStreams = spawn(process.execPath, [serverPath]);
		const lines = createInterface({ input: child.stdout });
		const pending = new Map<number, { resolve: (message: Record<string, unknown>) => void; reject: (error: Error) => void }>();
		let stderr = '';
		child.stderr.setEncoding('utf8');
		child.stderr.on('data', (chunk: string) => { stderr += chunk; });
		lines.on('line', (line) => {
			let message: Record<string, unknown>;
			try {
				message = JSON.parse(line) as Record<string, unknown>;
			} catch {
				for (const waiter of pending.values()) {waiter.reject(new Error(`Non-JSON stdout from MCP server: ${line}`));}
				return;
			}
			const id = message.id;
			if (typeof id === 'number') {
				pending.get(id)?.resolve(message);
				pending.delete(id);
			}
		});
		child.on('error', (error) => {
			for (const waiter of pending.values()) {waiter.reject(error);}
		});

		const request = (id: number, method: string, params: Record<string, unknown>): Promise<Record<string, unknown>> => {
			const response = new Promise<Record<string, unknown>>((resolveResponse, rejectResponse) => {
				pending.set(id, { resolve: resolveResponse, reject: rejectResponse });
			});
			child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
			return response;
		};

		try {
			const initialized = await request(1, 'initialize', {
				protocolVersion: '2024-11-05',
				capabilities: {},
				clientInfo: { name: 'linewrangler-test', version: '1.0.0' },
			});
			assert.strictEqual((initialized.result as { serverInfo: { name: string } }).serverInfo.name, 'linewrangler');
			child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);

			const toolsResponse = await request(2, 'tools/list', {});
			const tools = (toolsResponse.result as { tools: Array<{ name: string }> }).tools;
			assert.ok(tools.some((tool) => tool.name === 'linewrangler_distinctLines'));
			assert.ok(tools.some((tool) => tool.name === 'linewrangler_toUpper'));
			assert.ok(tools.some((tool) => tool.name === 'linewrangler_toLower'));

			const call = await request(3, 'tools/call', {
				name: 'linewrangler_distinctLines',
				arguments: { text: 'alpha\nbeta\nalpha' },
			});
			assert.strictEqual((call.result as { content: Array<{ text: string }> }).content[0].text, 'alpha\nbeta');
			assert.match(stderr, /running on stdio/);
		} finally {
			child.kill();
			lines.close();
		}
	});
});
