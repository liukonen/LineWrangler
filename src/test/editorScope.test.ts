import * as assert from 'assert';
import * as vscode from 'vscode';
import {
  getStoredInputs,
  storeInputs,
  mergeLineRanges,
  selectionToFullLineRange,
  applyEdit,
} from '../vscode/editorScope';
import { trimLines } from '../core/transforms';

suite('editorScope', () => {
  const storedInputs: Record<string, unknown> = {};

  const mockContext = {
    extensionUri: vscode.Uri.file(''),
    workspaceState: {
      get: (key: string) => (key in storedInputs ? (storedInputs[key] as never) : undefined),
      update: async (key: string, value: unknown) => { storedInputs[key] = value; },
    },
    globalState: {
      get: () => undefined,
      update: async () => {},
    },
    subscriptions: [],
  } as unknown as vscode.ExtensionContext;

  test('getStoredInputs returns empty when nothing stored', () => {
    assert.deepStrictEqual(getStoredInputs(mockContext), {});
  });

  test('storeInputs merges with existing inputs', async () => {
    await storeInputs(mockContext, { delimiter: ',' });
    assert.strictEqual(getStoredInputs(mockContext).delimiter, ',');
    await storeInputs(mockContext, { prefix: '> ' });
    assert.strictEqual(getStoredInputs(mockContext).delimiter, ',');
    assert.strictEqual(getStoredInputs(mockContext).prefix, '> ');
  });

  test('mergeLineRanges merges overlapping ranges', () => {
    const result = mergeLineRanges([
      new vscode.Range(0, 0, 2, 0),
      new vscode.Range(1, 0, 3, 0),
    ]);
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].start.line, 0);
    assert.strictEqual(result[0].end.line, 3);
  });

  test('mergeLineRanges keeps separate ranges when not overlapping', () => {
    const result = mergeLineRanges([
      new vscode.Range(0, 0, 1, 0),
      new vscode.Range(3, 0, 4, 0),
    ]);
    assert.strictEqual(result.length, 2);
  });

  test('selectionToFullLineRange selects full lines for a selection', async () => {
    const doc = await vscode.workspace.openTextDocument({
      language: 'plaintext',
      content: 'line1\nline2\nline3',
    });
    const sel = new vscode.Selection(1, 1, 1, 3);
    const result = selectionToFullLineRange(doc, sel);
    assert.strictEqual(result.start.line, 1);
    assert.strictEqual(result.end.line, 1);
    assert.strictEqual(result.start.character, 0);
    assert.strictEqual(result.end.character, doc.lineAt(1).range.end.character);
  });

  test('selectionToFullLineRange preserves CRLF', async () => {
    const doc = await vscode.workspace.openTextDocument({
      language: 'plaintext',
      content: 'line1\r\nline2\r\nline3',
    });
    const sel = new vscode.Selection(1, 1, 1, 3);
    const result = selectionToFullLineRange(doc, sel);
    assert.strictEqual(result.start.line, 1);
    assert.strictEqual(result.end.line, 1);
  });

  test('applyEdit with document scope transforms entire document', async () => {
    const doc = await vscode.workspace.openTextDocument({
      language: 'plaintext',
      content: '  a  \n  b  ',
    });
    const editor = await vscode.window.showTextDocument(doc);
    const result = await applyEdit(mockContext, editor, 'document', trimLines);
    assert.strictEqual(result, 'Document');
    assert.strictEqual(doc.getText(), 'a\nb');
  });

  test('applyEdit with selection scope transforms only selected lines', async () => {
    const doc = await vscode.workspace.openTextDocument({
      language: 'plaintext',
      content: '  a  \n  b  \n  c  ',
    });
    const editor = await vscode.window.showTextDocument(doc);
    editor.selection = new vscode.Selection(1, 0, 1, 5);
    const result = await applyEdit(mockContext, editor, 'selection', trimLines);
    assert.strictEqual(result, 'Selection');
    assert.strictEqual(doc.getText(), '  a  \nb\n  c  ');
  });

  test('applyEdit with auto scope falls back to document when no selection', async () => {
    const doc = await vscode.workspace.openTextDocument({
      language: 'plaintext',
      content: '  a  \n  b  ',
    });
    const editor = await vscode.window.showTextDocument(doc);
    editor.selection = new vscode.Selection(0, 0, 0, 0);
    const result = await applyEdit(mockContext, editor, 'auto', trimLines);
    assert.strictEqual(result, 'Document');
    assert.strictEqual(doc.getText(), 'a\nb');
  });

  test('applyEdit with auto scope uses selection when non-empty', async () => {
    const doc = await vscode.workspace.openTextDocument({
      language: 'plaintext',
      content: '  a  \n  b  ',
    });
    const editor = await vscode.window.showTextDocument(doc);
    editor.selection = new vscode.Selection(0, 0, 0, 5);
    const result = await applyEdit(mockContext, editor, 'auto', trimLines);
    assert.strictEqual(result, 'Selection');
    assert.strictEqual(doc.getText(), 'a\n  b  ');
  });

  test('applyEdit with selection mode and empty selections returns No text selected', async () => {
    const doc = await vscode.workspace.openTextDocument({
      language: 'plaintext',
      content: 'a\nb',
    });
    const editor = await vscode.window.showTextDocument(doc);
    editor.selection = new vscode.Selection(0, 0, 0, 0);
    const result = await applyEdit(mockContext, editor, 'selection', trimLines);
    assert.strictEqual(result, 'No text selected.');
  });
});