import * as vscode from 'vscode';
import { randomBytes } from 'crypto';
import { getStoredInputs } from './editorScope';

const VIEW_ID = 'linewrangler-sidebar';

const SIDEBAR_COMMANDS = new Set([
	'linewrangler.distinctLines',
	'linewrangler.duplicateLines',
	'linewrangler.matchingLines',
	'linewrangler.sortAsc',
	'linewrangler.sortDesc',
	'linewrangler.trimLines',
	'linewrangler.trimLeft',
	'linewrangler.trimRight',
	'linewrangler.singleLine',
	'linewrangler.minifyText',
	'linewrangler.toUpper',
	'linewrangler.toLower',
	'linewrangler.removeXmlNamespaces',
	'linewrangler.base64Encode',
	'linewrangler.base64Decode',
	'linewrangler.urlEncode',
	'linewrangler.urlDecode',
	'linewrangler.cutAtFirstLeft',
	'linewrangler.cutAtFirstRight',
	'linewrangler.cutAtLastLeft',
	'linewrangler.cutAtLastRight',
	'linewrangler.appendStart',
	'linewrangler.appendEnd',
	'linewrangler.splitToLines',
]);

export function escapeHtmlAttribute(value: string): string {
	return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class LineWranglerSidebarProvider implements vscode.WebviewViewProvider, vscode.Disposable {
	public static readonly viewType = VIEW_ID;

	private _view?: vscode.WebviewView;
	private _disposables: vscode.Disposable[] = [];

	constructor(
		private readonly _extensionUri: vscode.Uri,
		private readonly context: vscode.ExtensionContext
	) {}

	public resolveWebviewView(
		webviewView: vscode.WebviewView,
		_context: vscode.WebviewViewResolveContext,
		_token: vscode.CancellationToken
	): void | Thenable<void> {
		this._view = webviewView;

		webviewView.webview.options = {
			enableScripts: true,
			localResourceRoots: [this._extensionUri],
		};

		webviewView.webview.html = this._getHtml();

		webviewView.webview.onDidReceiveMessage(async (message: Record<string, unknown>) => {
			if (message.action !== 'execute-command' || typeof message.command !== 'string' || !SIDEBAR_COMMANDS.has(message.command)) {
				return;
			}

			try {
				const args: unknown[] = [];
				if (message.command === 'linewrangler.splitToLines') {
					args.push({ delimiter: typeof message.parameter === 'string' ? message.parameter : '' });
				} else if (message.command.startsWith('linewrangler.cutAt') || message.command.startsWith('linewrangler.append')) {
					args.push(typeof message.parameter === 'string' ? message.parameter : '');
					if (message.command.startsWith('linewrangler.append')) {
						args.push(message.skipEmpty === true);
					}
				}
				const target = await vscode.commands.executeCommand<string>(message.command, ...args);
				const ok = target === 'Selection' || target === 'Document';
				webviewView.webview.postMessage({
					action: 'result',
					ok,
					message: ok
						? `Applied to ${target.toLowerCase()}.`
						: target ?? 'Open a text editor first.',
				});
			} catch (error) {
				webviewView.webview.postMessage({
					action: 'result',
					ok: false,
					message: error instanceof Error ? error.message : String(error),
				});
			}
		}, null, this._disposables);

		this._view.onDidDispose(() => {
			this._view = undefined;
		}, null, this._disposables);
	}

	public dispose(): void {
		this._disposables.forEach((d) => d.dispose());
		this._disposables = [];
	}

	private _getHtml(): string {
		const nonce = randomBytes(16).toString('hex');

		const stored = getStoredInputs(this.context);
		const parameter = escapeHtmlAttribute(stored.parameter ?? stored.delimiter ?? ':');

		return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'none'; img-src 'none'; font-src 'none'; frame-src 'none'; object-src 'none'; media-src 'none'; worker-src 'none'; child-src 'none';" />
<title>LineWrangler</title>
<style nonce="${nonce}">
:root { font-family: var(--vscode-font-family); color: var(--vscode-editor-foreground); background: var(--vscode-sideBar-background); font-size: 12px; }
* { box-sizing: border-box; }
body { margin: 0; padding: 12px; width: 100%; }
h1 { margin: 0 0 8px; font-size: 16px; font-weight: 600; }
.section { margin: 0; padding: 4px 0; border-bottom: 1px solid var(--vscode-sideBarSectionHeader-border, var(--vscode-widget-border)); }
.section-title { display: flex; align-items: center; justify-content: space-between; min-height: 32px; margin: 0; color: var(--vscode-sideBarSectionHeader-foreground, var(--vscode-foreground)); font-size: 12px; font-weight: 600; cursor: pointer; list-style: none; }
.section-title::-webkit-details-marker { display: none; }
.section-title::after { content: '›'; color: var(--vscode-descriptionForeground); font-size: 18px; font-weight: 400; transition: transform 100ms ease; }
.section[open] > .section-title::after { transform: rotate(90deg); }
.section-content { padding: 2px 0 10px; }
.subsection-title { margin: 14px 0 8px; padding-top: 10px; border-top: 1px solid var(--vscode-sideBarSectionHeader-border, var(--vscode-widget-border)); color: var(--vscode-descriptionForeground); font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.4px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 116px), 1fr)); gap: 6px; }
button { min-width: 0; min-height: 30px; padding: 6px 8px; border: 1px solid var(--vscode-button-border, transparent); border-radius: 2px; background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); font: inherit; font-size: 12px; cursor: pointer; }
button:hover { background: var(--vscode-button-secondaryHoverBackground); }
.parameter { margin: 0 0 8px; }
.parameter label { display: block; margin: 0 0 4px; color: var(--vscode-descriptionForeground); }
input[type="text"] { display: block; width: 100%; min-height: 28px; padding: 4px 6px; border: 1px solid var(--vscode-input-border, var(--vscode-widget-border)); border-radius: 2px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); font: inherit; }
button:focus-visible, input:focus-visible { outline: 1px solid var(--vscode-focusBorder); outline-offset: 1px; }
.hint { margin: 4px 0 8px; color: var(--vscode-descriptionForeground); font-size: 11px; line-height: 1.4; }
.checkbox { display: flex; align-items: center; gap: 6px; margin: 0 0 8px; color: var(--vscode-descriptionForeground); }
input[type="checkbox"] { accent-color: var(--vscode-focusBorder); }
.status { min-height: 18px; margin-top: 6px; color: var(--vscode-descriptionForeground); font-size: 11px; }
</style>
</head>
<body>
<h1>LineWrangler</h1>

<details class="section" open>
<summary class="section-title">Cut &amp; Affix</summary>
<div class="section-content">
<div class="parameter">
<label for="parameter">Delimiter, prefix, or suffix</label>
<input type="text" id="parameter" value="${parameter}" list="delimiter-presets" placeholder="e.g. : , . or |" title="Choose a common delimiter or enter a custom value" />
<datalist id="delimiter-presets">
<option value=","></option>
<option value="."></option>
<option value=":"></option>
<option value=";"></option>
<option value="|"></option>
<option value="/"></option>
</datalist>
</div>
<p class="hint">Cut removes text around this delimiter; Split replaces it with a newline. Append uses the value as a prefix or suffix.</p>
<label class="checkbox"><input type="checkbox" id="skipEmpty" /> Skip empty lines when appending</label>
<div class="grid">
<button data-command="linewrangler.cutAtFirstLeft" title="At the first delimiter, keep the text before it and discard the delimiter and everything after it." aria-label="Cut at first delimiter: keep the left side">First · Keep Left</button>
<button data-command="linewrangler.cutAtFirstRight" title="At the first delimiter, discard the delimiter and everything before it; keep the text after it." aria-label="Cut at first delimiter: keep the right side">First · Keep Right</button>
<button data-command="linewrangler.cutAtLastLeft" title="At the last delimiter, keep the text before it and discard the delimiter and everything after it." aria-label="Cut at last delimiter: keep the left side">Last · Keep Left</button>
<button data-command="linewrangler.cutAtLastRight" title="At the last delimiter, discard the delimiter and everything before it; keep the text after it." aria-label="Cut at last delimiter: keep the right side">Last · Keep Right</button>
<button data-command="linewrangler.appendStart" title="Prepend the shared value to the start of each line." aria-label="Prepend the shared value to each line">Append Start</button>
<button data-command="linewrangler.appendEnd" title="Append the shared value to the end of each line." aria-label="Append the shared value to each line">Append End</button>
<button data-command="linewrangler.splitToLines" title="Replace each occurrence of the shared delimiter with a newline." aria-label="Split delimited text into lines using the shared delimiter">Split to Lines</button>
</div>
<h3 class="subsection-title">Line Tools</h3>
<div class="grid">
<button data-command="linewrangler.trimLines" title="Remove leading and trailing whitespace from every line." aria-label="Trim both sides of every line">Trim Both</button>
<button data-command="linewrangler.trimLeft" title="Remove leading whitespace from each line, preserving trailing whitespace." aria-label="Trim leading whitespace from each line">Trim Left</button>
<button data-command="linewrangler.trimRight" title="Remove trailing whitespace from each line, preserving leading whitespace." aria-label="Trim trailing whitespace from each line">Trim Right</button>
<button data-command="linewrangler.singleLine" title="Join lines into one line; repeated spaces and tabs already within a line are preserved." aria-label="Join lines into one line while preserving spacing within each line">Single Line</button>
<button data-command="linewrangler.minifyText" title="Replace every run of whitespace—including spaces, tabs, and line breaks—with one space, then trim the ends." aria-label="Collapse all whitespace runs to single spaces">Collapse Whitespace</button>
<button data-command="linewrangler.toUpper" title="Convert the selected text or document to uppercase." aria-label="Convert text to uppercase">To Upper</button>
<button data-command="linewrangler.toLower" title="Convert the selected text or document to lowercase." aria-label="Convert text to lowercase">To Lower</button>
</div>
</div>
</details>

<details class="section">
<summary class="section-title">Encoding</summary>
<div class="section-content">
<div class="grid">
<button data-command="linewrangler.base64Encode" title="Encode the selected text or document as Base64." aria-label="Encode as Base64">Base64 Encode</button>
<button data-command="linewrangler.urlEncode" title="Percent-encode the selected text or document for use in a URL." aria-label="Percent-encode for a URL">URL Encode</button>
<button data-command="linewrangler.base64Decode" title="Decode Base64 text in the selection or document." aria-label="Decode Base64 text">Base64 Decode</button>
<button data-command="linewrangler.urlDecode" title="Decode percent-encoded URL text in the selection or document." aria-label="Decode percent-encoded URL text">URL Decode</button>
</div>
</div>
</details>

<details class="section">
<summary class="section-title">Lists</summary>
<div class="section-content">
<p class="hint">Separate lists in the editor with a blank line; put one item on each line. Matching keeps items shared by all lists.</p>
<div class="grid">
<button data-command="linewrangler.distinctLines" title="Keep the first occurrence of each line in the selected text or document." aria-label="Distinct: keep the first occurrence of each line">Distinct</button>
<button data-command="linewrangler.duplicateLines" title="Keep one copy of each line that appears more than once in the selected text or document." aria-label="Duplicates: keep lines that appear more than once">Duplicates</button>
<button data-command="linewrangler.matchingLines" title="Keep items found in every newline-separated list. Separate lists with a blank line." aria-label="Matching: keep items shared by all lists separated by blank lines">Matching</button>
<button data-command="linewrangler.sortAsc" title="Sort lines in the selected text or document in ascending alphabetical order." aria-label="Sort lines from A to Z">Sort A–Z</button>
<button data-command="linewrangler.sortDesc" title="Sort lines in the selected text or document in descending alphabetical order." aria-label="Sort lines from Z to A">Sort Z–A</button>
</div>
</div>
</details>

<details class="section">
<summary class="section-title">XML</summary>
<div class="section-content">
<div class="grid">
<button data-command="linewrangler.removeXmlNamespaces" title="Remove namespace declarations and prefixes from XML elements and attributes." aria-label="Remove XML namespace declarations and prefixes">Remove XML Namespaces</button>
</div>
</div>
</details>

<div class="status" id="status">Ready.</div>

<script nonce="${nonce}">
(function() {
	const skipEl = document.getElementById('skipEmpty');
	const parameterEl = document.getElementById('parameter');
	const status = document.getElementById('status');

	const vscode = acquireVsCodeApi();

	document.querySelectorAll('button[data-command]').forEach((btn) => {
		btn.addEventListener('click', () => {
			const command = btn.getAttribute('data-command');
			if (!command) { return; }
			status.textContent = 'Running ' + btn.textContent + '...';
			vscode.postMessage({
				action: 'execute-command',
				command,
				parameter: parameterEl.value,
				skipEmpty: skipEl.checked
			});
		});
	});
	window.addEventListener('message', (event) => {
		const message = event.data;
		if (message && message.action === 'result') {
			status.textContent = message.message || (message.ok ? 'Done.' : 'Action failed.');
		}
	});
})();
</script>
</body>
</html>`;
	}
}
