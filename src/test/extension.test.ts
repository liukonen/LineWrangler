import * as assert from 'assert';

// You can import and use all API from the 'vscode' module
// as well as import your extension to test it
import * as vscode from 'vscode';
// import * as myExtension from '../../extension';

suite('Extension Test Suite', () => {
	test('line-based command expands a partial-line selection and undoes in one step', async () => {
		const document = await vscode.workspace.openTextDocument({
			language: 'plaintext',
			content: '  one  \n  two  \n  three  ',
		});
		const editor = await vscode.window.showTextDocument(document);
		editor.selection = new vscode.Selection(new vscode.Position(1, 3), new vscode.Position(1, 5));

		await vscode.commands.executeCommand('linewrangler.trimLines');
		assert.strictEqual(document.getText(), '  one  \ntwo\n  three  ');

		await vscode.commands.executeCommand('undo');
		assert.strictEqual(document.getText(), '  one  \n  two  \n  three  ');
	});

	test('auto scope transforms multi-cursor line ranges once and falls back to the document', async () => {
		const document = await vscode.workspace.openTextDocument({
			language: 'plaintext',
			content: '  one  \n  two  \n  three  \n  four  ',
		});
		const editor = await vscode.window.showTextDocument(document);
		editor.selections = [
			new vscode.Selection(new vscode.Position(0, 2), new vscode.Position(0, 4)),
			new vscode.Selection(new vscode.Position(2, 2), new vscode.Position(2, 4)),
		];
		await vscode.commands.executeCommand('linewrangler.trimLines');
		assert.strictEqual(document.getText(), 'one\n  two  \nthree\n  four  ');

		editor.selections = [
			new vscode.Selection(new vscode.Position(1, 1), new vscode.Position(1, 3)),
			new vscode.Selection(new vscode.Position(1, 2), new vscode.Position(1, 4)),
		];
		await vscode.commands.executeCommand('linewrangler.trimLines');
		assert.strictEqual(document.getText(), 'one\ntwo\nthree\n  four  ');

		editor.selection = new vscode.Selection(new vscode.Position(0, 0), new vscode.Position(0, 0));
		await vscode.commands.executeCommand('linewrangler.trimLines');
		assert.strictEqual(document.getText(), 'one\ntwo\nthree\nfour');
	});

	test('sidebar-compatible commands accept parameters and apply automatically', async () => {
		const document = await vscode.workspace.openTextDocument({
			language: 'plaintext',
			content: 'one,two\n\nthree,four',
		});
		await vscode.window.showTextDocument(document);

		await vscode.commands.executeCommand('linewrangler.cutAtFirstLeft', ',');
		assert.strictEqual(document.getText(), 'one\n\nthree');

		await vscode.commands.executeCommand('linewrangler.appendStart', '> ', true);
		assert.strictEqual(document.getText(), '> one\n\n> three');
	});

	test('matching command reads multiple newline-separated lists divided by a blank line', async () => {
		const document = await vscode.workspace.openTextDocument({
			language: 'plaintext',
			content: 'alpha\nbeta\ngamma\n\ngamma\nalpha',
		});
		await vscode.window.showTextDocument(document);

		await vscode.commands.executeCommand('linewrangler.matchingLines');
		assert.strictEqual(document.getText(), 'alpha\ngamma');
	});

	test('Split to Lines uses its delimiter argument and preserves document line endings', async () => {
		const document = await vscode.workspace.openTextDocument({
			language: 'plaintext',
			content: 'first.second.third.',
		});
		await vscode.window.showTextDocument(document);

		await vscode.commands.executeCommand('linewrangler.splitToLines', { delimiter: '.' });
		const eol = document.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n';
		assert.strictEqual(document.getText(), ['first.', 'second.', 'third.'].join(eol));
	});

	test('trim-left and trim-right commands remove whitespace from only one edge', async () => {
		const document = await vscode.workspace.openTextDocument({
			language: 'plaintext',
			content: '  alpha  \n  beta  ',
		});
		await vscode.window.showTextDocument(document);

		await vscode.commands.executeCommand('linewrangler.trimLeft');
		assert.strictEqual(document.getText(), 'alpha  \nbeta  ');
		await vscode.commands.executeCommand('linewrangler.trimRight');
		assert.strictEqual(document.getText(), 'alpha\nbeta');
	});

	test('To Upper and To Lower are available as native commands', async () => {
		const document = await vscode.workspace.openTextDocument({
			language: 'plaintext',
			content: 'Mixed Case\nSecond Line',
		});
		await vscode.window.showTextDocument(document);

		await vscode.commands.executeCommand('linewrangler.toUpper');
		assert.strictEqual(document.getText(), 'MIXED CASE\nSECOND LINE');
		await vscode.commands.executeCommand('linewrangler.toLower');
		assert.strictEqual(document.getText(), 'mixed case\nsecond line');
	});
});
