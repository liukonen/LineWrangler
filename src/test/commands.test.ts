import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Commands', () => {
  test('all expected commands are registered', async () => {
    const commands = await vscode.commands.getCommands(true);
    const expected = [
      'linewrangler.distinctLines',
      'linewrangler.duplicateLines',
      'linewrangler.matchingLines',
      'linewrangler.sortAsc',
      'linewrangler.sortDesc',
      'linewrangler.parseList',
      'linewrangler.splitToLines',
      'linewrangler.trimLines',
      'linewrangler.trimLeft',
      'linewrangler.trimRight',
      'linewrangler.singleLine',
      'linewrangler.minifyText',
      'linewrangler.toUpper',
      'linewrangler.toLower',
      'linewrangler.cutAtFirstLeft',
      'linewrangler.cutAtFirstRight',
      'linewrangler.cutAtLastLeft',
      'linewrangler.cutAtLastRight',
      'linewrangler.appendStart',
      'linewrangler.appendEnd',
      'linewrangler.removeXmlNamespaces',
      'linewrangler.base64Encode',
      'linewrangler.base64Decode',
      'linewrangler.urlEncode',
      'linewrangler.urlDecode',
    ];
    for (const cmd of expected) {
      assert.ok(commands.includes(cmd), `Command ${cmd} should be registered`);
    }
  });
});