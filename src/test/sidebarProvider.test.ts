import * as assert from 'assert';
import * as vscode from 'vscode';
import { escapeHtmlAttribute } from '../vscode/sidebarProvider';
import { LineWranglerSidebarProvider } from '../vscode/sidebarProvider';

suite('sidebarProvider', () => {
  test('escapeHtmlAttribute works correctly', () => {
    assert.strictEqual(escapeHtmlAttribute('&"<>'), '&amp;&quot;&lt;&gt;');
  });

  test('_getHtml generates correct HTML', () => {
    const context = {
      extensionUri: vscode.Uri.file(''),
      workspaceState: {
        get: () => undefined,
        update: async () => {},
      },
      globalState: {
        get: () => undefined,
        update: async () => {},
      },
      subscriptions: [],
    } as unknown as vscode.ExtensionContext;

    const provider = new LineWranglerSidebarProvider(vscode.Uri.file(''), context);
    const html = (provider as any)['_getHtml'](); // Access private method
    
    // Check that the HTML contains expected elements
    assert.match(html, /<h1>LineWrangler<\/h1>/);
    assert.match(html, /<button data-command="linewrangler.trimLines"/);
    assert.match(html, /<button data-command="linewrangler.removeXmlNamespaces"/);
    assert.match(html, /<details class="section" open>/);
  });
});