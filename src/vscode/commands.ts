import * as vscode from 'vscode';
import {
	distinctLines,
	duplicateLines,
	matchingLists,
	sortLines,
	parseList,
	cutAtFirstLeft,
	cutAtFirstRight,
	cutAtLastLeft,
	cutAtLastRight,
	appendStart,
	appendEnd,
	trimLines,
	trimLinesLeft,
	trimLinesRight,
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
import { ParseListOptions } from '../core/transforms';
import { getStoredInputs, applyEdit, StoredInputs } from './editorScope';

const COMMAND_PREFIX = 'linewrangler.';

async function showInputBox(
	title: string,
	value: string | undefined,
	prompt: string
): Promise<string | undefined> {
	return vscode.window.showInputBox({
		title,
		value: value ?? '',
		prompt,
	});
}

async function requireEditor(): Promise<vscode.TextEditor | undefined> {
	const editor = vscode.window.activeTextEditor;
	if (!editor) {
		vscode.window.showWarningMessage('LineWrangler: No active editor.');
	}
	return editor;
}

export function registerCommands(context: vscode.ExtensionContext): vscode.Disposable[] {
	const disposables: vscode.Disposable[] = [];

	const reg = (name: string, fn: (args: unknown[]) => Promise<unknown>) => {
		const d = vscode.commands.registerCommand(COMMAND_PREFIX + name, (...args: unknown[]) => fn(args));
		disposables.push(d);
	};

	const autoEdit = async (label: string, transform: (text: string) => string, inputs?: StoredInputs): Promise<string | undefined> => {
		const editor = await requireEditor();
		if (!editor) {return undefined;}
		try {
			const target = await applyEdit(context, editor, 'auto', transform, inputs);
			if (target === 'No text selected.') {return target;}
			if (target === 'Edit was rejected.') {
				vscode.window.showErrorMessage(`LineWrangler: ${label} could not be applied.`);
				return target;
			}
			vscode.window.showInformationMessage(`LineWrangler: ${label} applied to ${target.toLowerCase()}.`);
			return target;
		} catch (error) {
			vscode.window.showErrorMessage(`LineWrangler: ${error instanceof Error ? error.message : String(error)}`);
			return error instanceof Error ? error.message : String(error);
		}
	};

	reg('distinctLines', () => autoEdit('Distinct Lines', distinctLines));
	reg('duplicateLines', () => autoEdit('Duplicate Lines', duplicateLines));

	reg('matchingLines', () => autoEdit('Matching Lines', matchingLists));

	reg('sortAsc', () => autoEdit('Sort Lines Ascending', (text) => sortLines(text, 'asc')));
	reg('sortDesc', () => autoEdit('Sort Lines Descending', (text) => sortLines(text, 'desc')));

	const registerListCommand = (name: string, defaultMode: ParseListOptions['mode']) => reg(name, async (args) => {
		const editor = await requireEditor();
		if (!editor) {return undefined;}
		const stored = getStoredInputs(context);
		const requested = args[0] && typeof args[0] === 'object' ? args[0] as Partial<ParseListOptions> : undefined;
		const mode = name === 'parseList' && (requested?.mode === 'delimitedToLines' || requested?.mode === 'linesToDelimited')
			? requested.mode
			: defaultMode;
		const label = mode === 'delimitedToLines' ? 'Split to Lines' : 'Join Lines';
		const delimiter = typeof requested?.delimiter === 'string'
			? requested.delimiter
			: await showInputBox(label, stored.parameter ?? stored.delimiter ?? ',', 'Enter delimiter.');
		if (delimiter === undefined) {return undefined;}
		if (!delimiter) {
			vscode.window.showWarningMessage('LineWrangler: Enter a delimiter.');
			return 'Enter a delimiter.';
		}
		const skipEmpty = typeof requested?.skipEmpty === 'boolean' ? requested.skipEmpty : true;
		const preserveDelimiter = name === 'splitToLines' || requested?.preserveDelimiter === true;
		return autoEdit(label,
			(text) => parseList(text, { mode, delimiter, skipEmpty, preserveDelimiter }), { delimiter, parameter: delimiter });
	});
	registerListCommand('parseList', 'linesToDelimited');
	registerListCommand('splitToLines', 'delimitedToLines');

	reg('trimLines', () => autoEdit('Trim Lines', trimLines));
	reg('trimLeft', () => autoEdit('Trim Left', trimLinesLeft));
	reg('trimRight', () => autoEdit('Trim Right', trimLinesRight));

	reg('singleLine', () => autoEdit('Single Line', (text) => singleLine(text)));

	reg('minifyText', () => autoEdit('Collapse Whitespace', minifyText));
	reg('toUpper', () => autoEdit('To Upper', toUpper));
	reg('toLower', () => autoEdit('To Lower', toLower));

	const registerCut = (
		name: string,
		label: string,
		transform: (text: string, delimiter: string) => string
	) => reg(name, async (args) => {
		const editor = await requireEditor();
		if (!editor) {return undefined;}
		const stored = getStoredInputs(context);
		const delimiter = typeof args[0] === 'string'
			? args[0]
			: await showInputBox(label, stored.parameter ?? stored.delimiter ?? '', 'Enter delimiter.');
		if (delimiter === undefined) {return undefined;}
		if (!delimiter) {
			vscode.window.showWarningMessage('LineWrangler: Enter a delimiter.');
			return 'Enter a delimiter.';
		}
		return autoEdit(label, (text) => transform(text, delimiter), { delimiter, parameter: delimiter });
	});
	registerCut('cutAtFirstLeft', 'Cut at First (Left)', cutAtFirstLeft);
	registerCut('cutAtFirstRight', 'Cut at First (Right)', cutAtFirstRight);
	registerCut('cutAtLastLeft', 'Cut at Last (Left)', cutAtLastLeft);
	registerCut('cutAtLastRight', 'Cut at Last (Right)', cutAtLastRight);

	const registerAffix = (
		name: string,
		label: string,
		inputName: 'prefix' | 'suffix',
		transform: (text: string, value: string, skipEmpty: boolean) => string
	) => reg(name, async (args) => {
		const editor = await requireEditor();
		if (!editor) {return undefined;}
		const stored = getStoredInputs(context);
		const value = typeof args[0] === 'string'
			? args[0]
			: await showInputBox(label, stored.parameter ?? stored[inputName] ?? '', `Enter ${inputName} text.`);
		if (value === undefined) {return undefined;}
		const skipEmpty = args[1] === true;
		return autoEdit(label, (text) => transform(text, value, skipEmpty), { [inputName]: value, parameter: value });
	});
	registerAffix('appendStart', 'Append Start', 'prefix', appendStart);
	registerAffix('appendEnd', 'Append End', 'suffix', appendEnd);

	reg('removeXmlNamespaces', () => autoEdit('Remove XML Namespaces', removeXmlNamespaces));

	reg('base64Encode', () => autoEdit('Base64 Encode', (text) => base64Encode(text, false)));
	reg('base64Decode', () => autoEdit('Base64 Decode', (text) => base64Decode(text, false)));
	reg('urlEncode', () => autoEdit('URL Encode', (text) => urlEncode(text, false)));
	reg('urlDecode', () => autoEdit('URL Decode', (text) => urlDecode(text, false)));

	return disposables;
}
