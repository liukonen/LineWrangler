# LineWrangler

LineWrangler is a small VS Code extension and a local MCP server. It helps you transform text in the editor: clean up lists, cut and append text around delimiters, trim lines, change case, clean XML namespaces, and encode/decode Base64 and URL strings. The same transform code powers the sidebar, command palette, editor context menu, and MCP tools.

No settings are required. Select a region of text; if the selection is not empty, LineWrangler uses the selected lines. Otherwise it uses the whole document. Each transform is applied in one undo step.

For a technical view, see [architecture.md](architecture.md). For build, test, and MCP setup, see [engineer.md](engineer.md).

## Sidebar groups

The sidebar uses collapsible groups in this order:

1. Cut & Affix
2. Encoding
3. Lists
4. XML

Under Cut & Affix there is one parameter field for the shared delimiter, prefix, or suffix, plus a “Line Tools” subsection.

## Examples per button

Each button shows a concrete input and the resulting output (parameters are shown in the Input column).

### Cut & Affix

| Button | Description | Input (parameter) | Result |
| --- | --- | --- | --- |
| Cut at first delimiter, keep left | Removes the delimiter and everything after the first delimiter. | `a=b=c` (delimiter `=`) | `a` |
| Cut at first delimiter, keep right | Removes the delimiter and everything before the first delimiter. | `a=b=c` (delimiter `=`) | `b=c` |
| Cut at last delimiter, keep left | Removes the delimiter and everything after the last delimiter. | `a=b=c` (delimiter `=`) | `a=b` |
| Cut at last delimiter, keep right | Removes the delimiter and everything before the last delimiter. | `a=b=c` (delimiter `=`) | `c` |
| Append Start | Prepends the shared value to each line. | `a<br>b` (prefix `-`) | `-a<br>-b` |
| Append End | Appends the shared value to each line. | `a<br>b` (suffix `;`) | `a;<br>b;` |
| Split to Lines | Replaces delimiter occurrences with line breaks; delimiters are preserved on each line except possibly the last. | `a,b,c` (delimiter `,`) | `a,<br>b,<br>c` |

### Line Tools

| Button | Description | Input | Result |
| --- | --- | --- | --- |
| Trim Both | Removes leading and trailing whitespace from every line. | `  a  <br>\tb\t` | `a<br>b` |
| Trim Left | Removes leading whitespace only. | `  a  <br>\tb\t` | `a  <br>b\t` |
| Trim Right | Removes trailing whitespace only. | `  a  <br>\tb\t` | `  a<br>\tb` |
| Single Line | Joins lines into one line without adding a space. | `a<br>b` | `ab` |
| Collapse Whitespace | Replaces every run of whitespace with one space and trims the ends. | `  a   b<br><br>\tc  ` | `a b c` |
| To Upper | Converts the selected text or document to uppercase. | `the cat` | `THE CAT` |
| To Lower | Converts the selected text or document to lowercase. | `THE CAT` | `the cat` |

### Encoding

| Button | Description | Input | Result |
| --- | --- | --- | --- |
| Base64 Encode | Encodes the selected text or document as Base64. | `the cat` | `dGhlIGNhdA==` |
| Base64 Decode | Decodes Base64 text in the selection or document. | `dGhlIGNhdA==` | `the cat` |
| URL Encode | Percent-encodes the selected text or document for use in a URL. | `the cat` | `the%20cat` |
| URL Decode | Decodes percent-encoded URL text in the selection or document. | `the%20cat` | `the cat` |

### Lists

| Button | Description | Input | Result |
| --- | --- | --- | --- |
| Distinct | Keeps the first occurrence of each line. | `a<br>b<br>a` | `a<br>b` |
| Duplicate | Keeps only lines that appear more than once. | `a<br>b<br>a` | `a` |
| Matching | Keeps items common to all newline-separated lists (lists separated by a blank line). | `cat<br>hat<br><br>cat` | `cat` |
| Sort A–Z | Sorts lines from A to Z. | `b<br>a` | `a<br>b` |
| Sort Z–A | Sorts lines from Z to A. | `b<br>a` | `b<br>a` |

### XML

| Button | Description | Input | Result |
| --- | --- | --- | --- |
| Remove XML Namespaces | Removes namespace declarations and prefixes from XML elements and attributes. | `<ns:root xmlns:ns="http://x"><ns:child attr="ns:foo"/></ns:root>` | `<root><child attr="ns:foo"/></root>` |

## MCP

The same tools are available through the bundled MCP stdio server. See [engineer.md](engineer.md) for client setup.



