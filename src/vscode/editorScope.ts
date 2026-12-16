import * as vscode from 'vscode';

export type ScopeMode = 'auto' | 'selection' | 'document';

export interface StoredInputs {
	delimiter?: string;
	prefix?: string;
	suffix?: string;
	parameter?: string;
}

const STORAGE_KEY = 'linewrangler.lastInputs';

export function getStoredInputs(context: vscode.ExtensionContext): StoredInputs {
	const stored = context.workspaceState.get<StoredInputs>(STORAGE_KEY);
	return stored ?? {};
}

export async function storeInputs(context: vscode.ExtensionContext, inputs: StoredInputs): Promise<void> {
	const current = getStoredInputs(context);
	const merged = { ...current, ...inputs };
	await context.workspaceState.update(STORAGE_KEY, merged);
}

export function mergeLineRanges(ranges: vscode.Range[]): vscode.Range[] {
	if (ranges.length === 0) {return [];}
	const sorted = [...ranges].sort((a, b) => a.start.line - b.start.line);
	const merged: vscode.Range[] = [sorted[0]];
	for (let i = 1; i < sorted.length; i++) {
		const last = merged[merged.length - 1];
		const cur = sorted[i];
		if (cur.start.line <= last.end.line) {
			const endLine = Math.max(last.end.line, cur.end.line);
			const endCharacter = last.end.line > cur.end.line
				? last.end.character
				: cur.end.line > last.end.line
					? cur.end.character
					: Math.max(last.end.character, cur.end.character);
			merged[merged.length - 1] = new vscode.Range(
				last.start.line,
				0,
				endLine,
				endCharacter
			);
		} else {
			merged.push(cur);
		}
	}
	return merged;
}

export function selectionToFullLineRange(document: vscode.TextDocument, sel: vscode.Selection): vscode.Range {
	return new vscode.Range(sel.start.line, 0, sel.end.line, document.lineAt(sel.end.line).range.end.character);
}

export async function applyEdit(
	context: vscode.ExtensionContext,
	editor: vscode.TextEditor,
	mode: ScopeMode,
	transform: (text: string) => string,
	inputs?: StoredInputs
): Promise<string> {
	if (inputs) {
		await storeInputs(context, inputs);
	}

	const doc = editor.document;
	const fullDocRange = new vscode.Range(doc.positionAt(0), doc.positionAt(doc.getText().length));
	const ranges: vscode.Range[] = [];
	let target: 'Selection' | 'Document' = 'Document';

	if (mode === 'document') {
		ranges.push(fullDocRange);
	} else if (mode === 'selection') {
		const nonEmptySelections = editor.selections.filter((s) => !s.isEmpty);
		if (nonEmptySelections.length === 0) {
			vscode.window.showInformationMessage('LineWrangler: No text selected. Use Auto or Document scope.');
			return 'No text selected.';
		}
		target = 'Selection';
		for (const sel of nonEmptySelections) {
			ranges.push(selectionToFullLineRange(doc, sel));
		}
	} else {
		const nonEmptySelections = editor.selections.filter((s) => !s.isEmpty);
		if (nonEmptySelections.length > 0) {
			target = 'Selection';
			for (const sel of nonEmptySelections) {
				ranges.push(selectionToFullLineRange(doc, sel));
			}
		} else {
			ranges.push(fullDocRange);
		}
	}

	if (ranges.length === 0) {
		return 'Nothing to transform.';
	}

	const merged = mergeLineRanges(ranges).sort((a, b) => b.start.line - a.start.line);
	const applied = await editor.edit((editBuilder) => {
		for (const range of merged) {
			editBuilder.replace(range, transform(doc.getText(range)));
		}
	});
	return applied ? target : 'Edit was rejected.';
}
