import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import * as z from 'zod/v4';

import {
	distinctLines,
	duplicateLines,
	matchingLines,
	sortLines,
	parseList,
	cutAtFirstLeft,
	cutAtFirstRight,
	cutAtLastLeft,
	cutAtLastRight,
	appendStart,
	appendEnd,
	trimLines,
	singleLine,
	minifyText,
	removeXmlNamespaces,
	base64Encode,
	base64Decode,
	urlEncode,
	urlDecode,
	toUpper,
	toLower,
} from '../core/transforms';

type ToolResult = { content: [{ type: 'text'; text: string }] };

const server = new McpServer({
	name: 'linewrangler',
	version: '0.1.0',
});

function run(fn: (text: string) => string, args: { text: string }): ToolResult {
	return { content: [{ type: 'text', text: fn(args.text) }] };
}

server.registerTool(
	'linewrangler_distinctLines',
	{
		title: 'Distinct Lines',
		description: 'Keeps first occurrence of each line, removing duplicates while preserving order.',
		inputSchema: { text: z.string().describe('Input text') },
	},
	({ text }) => run(distinctLines, { text })
);

server.registerTool(
	'linewrangler_duplicateLines',
	{
		title: 'Duplicate Lines',
		description: 'Returns lines that appear more than once (deduplicated).',
		inputSchema: { text: z.string().describe('Input text') },
	},
	({ text }) => run(duplicateLines, { text })
);

server.registerTool(
	'linewrangler_matchingLines',
	{
		title: 'Matching Lines',
		description: 'Returns lines from listA that also appear in listB.',
		inputSchema: {
			text: z.string().describe('List A text'),
			listB: z.string().describe('List B text'),
		},
	},
	({ text, listB }) => ({ content: [{ type: 'text', text: matchingLines(text, listB) }] })
);

server.registerTool(
	'linewrangler_sortAsc',
	{
		title: 'Sort Lines Ascending',
		description: 'Sorts lines ascending.',
		inputSchema: { text: z.string().describe('Input text'), numeric: z.boolean().optional().default(false) },
	},
	({ text, numeric }) => ({ content: [{ type: 'text', text: sortLines(text, 'asc', numeric) }] })
);

server.registerTool(
	'linewrangler_sortDesc',
	{
		title: 'Sort Lines Descending',
		description: 'Sorts lines descending.',
		inputSchema: { text: z.string().describe('Input text'), numeric: z.boolean().optional().default(false) },
	},
	({ text, numeric }) => ({ content: [{ type: 'text', text: sortLines(text, 'desc', numeric) }] })
);

server.registerTool(
	'linewrangler_parseList',
	{
		title: 'Parse List',
		description: 'Converts lines to delimited text or vice versa.',
		inputSchema: {
			text: z.string().describe('Input text'),
			mode: z.enum(['linesToDelimited', 'delimitedToLines']),
			delimiter: z.string().describe('Delimiter'),
			quote: z.string().optional(),
			skipEmpty: z.boolean().optional().default(true),
			preserveDelimiter: z.boolean().optional().default(false),
		},
	},
	({ text, mode, delimiter, quote, skipEmpty, preserveDelimiter }) => {
		return { content: [{ type: 'text', text: parseList(text, { mode, delimiter, quote, skipEmpty, preserveDelimiter }) }] };
	}
);

server.registerTool(
	'linewrangler_trimLines',
	{
		title: 'Trim Lines',
		description: 'Trims leading and trailing whitespace on each line.',
		inputSchema: { text: z.string().describe('Input text') },
	},
	({ text }) => run(trimLines, { text })
);

server.registerTool(
	'linewrangler_singleLine',
	{
		title: 'Single Line',
		description: 'Collapses lines into one line.',
		inputSchema: { text: z.string().describe('Input text'), separator: z.string().optional().default(' ') },
	},
	({ text, separator }) => ({ content: [{ type: 'text', text: singleLine(text, separator) }] })
);

server.registerTool(
	'linewrangler_minifyText',
	{
		title: 'Collapse Whitespace',
		description: 'Replaces every run of whitespace, including spaces, tabs, and line breaks, with one space and trims the ends. This is not a syntax-aware formatter.',
		inputSchema: { text: z.string().describe('Input text') },
	},
	({ text }) => run(minifyText, { text })
);

server.registerTool(
	'linewrangler_toUpper',
	{
		title: 'To Upper',
		description: 'Converts all text to uppercase.',
		inputSchema: { text: z.string().describe('Input text') },
	},
	({ text }) => run(toUpper, { text })
);

server.registerTool(
	'linewrangler_toLower',
	{
		title: 'To Lower',
		description: 'Converts all text to lowercase.',
		inputSchema: { text: z.string().describe('Input text') },
	},
	({ text }) => run(toLower, { text })
);

server.registerTool(
	'linewrangler_cutAtFirstLeft',
	{
		title: 'Cut At First Left',
		description: 'Cuts each line at first occurrence of delimiter (left side).',
		inputSchema: { text: z.string().describe('Input text'), delimiter: z.string().describe('Delimiter') },
	},
	({ text, delimiter }) => ({ content: [{ type: 'text', text: cutAtFirstLeft(text, delimiter) }] })
);

server.registerTool(
	'linewrangler_cutAtFirstRight',
	{
		title: 'Cut At First Right',
		description: 'Cuts each line at first occurrence of delimiter (right side).',
		inputSchema: { text: z.string().describe('Input text'), delimiter: z.string().describe('Delimiter') },
	},
	({ text, delimiter }) => ({ content: [{ type: 'text', text: cutAtFirstRight(text, delimiter) }] })
);

server.registerTool(
	'linewrangler_cutAtLastLeft',
	{
		title: 'Cut At Last Left',
		description: 'Cuts each line at last occurrence of delimiter (left side).',
		inputSchema: { text: z.string().describe('Input text'), delimiter: z.string().describe('Delimiter') },
	},
	({ text, delimiter }) => ({ content: [{ type: 'text', text: cutAtLastLeft(text, delimiter) }] })
);

server.registerTool(
	'linewrangler_cutAtLastRight',
	{
		title: 'Cut At Last Right',
		description: 'Cuts each line at last occurrence of delimiter (right side).',
		inputSchema: { text: z.string().describe('Input text'), delimiter: z.string().describe('Delimiter') },
	},
	({ text, delimiter }) => ({ content: [{ type: 'text', text: cutAtLastRight(text, delimiter) }] })
);

server.registerTool(
	'linewrangler_appendStart',
	{
		title: 'Append Start',
		description: 'Prepends prefix to each line.',
		inputSchema: { text: z.string().describe('Input text'), prefix: z.string().describe('Prefix') },
	},
	({ text, prefix }) => ({ content: [{ type: 'text', text: appendStart(text, prefix) }] })
);

server.registerTool(
	'linewrangler_appendEnd',
	{
		title: 'Append End',
		description: 'Appends suffix to each line.',
		inputSchema: { text: z.string().describe('Input text'), suffix: z.string().describe('Suffix') },
	},
	({ text, suffix }) => ({ content: [{ type: 'text', text: appendEnd(text, suffix) }] })
);

server.registerTool(
	'linewrangler_removeXmlNamespaces',
	{
		title: 'Remove XML Namespaces',
		description: 'Removes xmlns declarations and namespace prefixes.',
		inputSchema: { text: z.string().describe('Input text') },
	},
	({ text }) => run(removeXmlNamespaces, { text })
);

server.registerTool(
	'linewrangler_base64Encode',
	{
		title: 'Base64 Encode',
		description: 'Base64-encodes text.',
		inputSchema: { text: z.string().describe('Input text'), perLine: z.boolean().optional().default(false) },
	},
	({ text, perLine }) => ({ content: [{ type: 'text', text: base64Encode(text, perLine) }] })
);

server.registerTool(
	'linewrangler_base64Decode',
	{
		title: 'Base64 Decode',
		description: 'Base64-decodes text. Throws on invalid input.',
		inputSchema: { text: z.string().describe('Input text'), perLine: z.boolean().optional().default(false) },
	},
	({ text, perLine }) => ({ content: [{ type: 'text', text: base64Decode(text, perLine) }] })
);

server.registerTool(
	'linewrangler_urlEncode',
	{
		title: 'URL Encode',
		description: 'URL-encodes text.',
		inputSchema: { text: z.string().describe('Input text'), perLine: z.boolean().optional().default(false) },
	},
	({ text, perLine }) => ({ content: [{ type: 'text', text: urlEncode(text, perLine) }] })
);

server.registerTool(
	'linewrangler_urlDecode',
	{
		title: 'URL Decode',
		description: 'URL-decodes text. Throws on malformed encoding.',
		inputSchema: { text: z.string().describe('Input text'), perLine: z.boolean().optional().default(false) },
	},
	({ text, perLine }) => ({ content: [{ type: 'text', text: urlDecode(text, perLine) }] })
);

async function main(): Promise<void> {
	const transport = new StdioServerTransport();
	await server.connect(transport);
	process.stderr.write('LineWrangler MCP server running on stdio.\n');
}

main().catch((error: unknown) => {
	process.stderr.write(`LineWrangler MCP server error: ${error instanceof Error ? error.message : String(error)}\n`);
	process.exit(1);
});

export { server };
