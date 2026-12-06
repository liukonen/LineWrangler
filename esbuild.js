const esbuild = require("esbuild");

const production = process.argv.includes('--production');
const watch = process.argv.includes('--watch');

const shared = {
	bundle: true,
	format: 'cjs',
	minify: production,
	sourcemap: !production,
	sourcesContent: false,
	platform: 'node',
	external: ['vscode'],
	logLevel: 'silent',
};

async function main() {
	const extension = await esbuild.context({
		...shared,
		entryPoints: ['src/extension.ts'],
		outfile: 'dist/extension.js',
	});

	const mcpServer = await esbuild.context({
		...shared,
		entryPoints: ['src/mcp/server.ts'],
		outfile: 'dist/mcp-server.js',
		banner: { js: '#!/usr/bin/env node\n' },
	});

	if (watch) {
		await extension.watch();
		await mcpServer.watch();
	} else {
		await extension.rebuild();
		await mcpServer.rebuild();
		await extension.dispose();
		await mcpServer.dispose();
	}
}

main().catch(e => {
	console.error(e);
	process.exit(1);
});