import * as assert from 'assert';
import {
	distinctLines,
	duplicateLines,
	matchingLines,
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
	toUpper,
	toLower,
	removeXmlNamespaces,
	base64Encode,
	base64Decode,
	urlEncode,
	urlDecode,
} from './transforms';

describe('transforms', () => {
	it('preserves empty-input behavior across every transform', () => {
		assert.strictEqual(distinctLines(''), '');
		assert.strictEqual(duplicateLines(''), '');
		assert.strictEqual(matchingLines('', 'a'), '');
		assert.throws(() => matchingLists(''), /two lists/);
		assert.strictEqual(sortLines('', 'asc'), '');
		assert.strictEqual(parseList('', { mode: 'linesToDelimited', delimiter: ',' }), '');
		assert.strictEqual(parseList('', { mode: 'delimitedToLines', delimiter: ',' }), '');
		assert.strictEqual(cutAtFirstLeft('', ':'), '');
		assert.strictEqual(cutAtFirstRight('', ':'), '');
		assert.strictEqual(cutAtLastLeft('', ':'), '');
		assert.strictEqual(cutAtLastRight('', ':'), '');
		assert.strictEqual(appendStart('', 'x'), '');
		assert.strictEqual(appendEnd('', 'x'), '');
		assert.strictEqual(trimLines(''), '');
		assert.strictEqual(trimLinesLeft(''), '');
		assert.strictEqual(trimLinesRight(''), '');
		assert.strictEqual(singleLine(''), '');
		assert.strictEqual(minifyText(''), '');
		assert.strictEqual(toUpper(''), '');
		assert.strictEqual(toLower(''), '');
		assert.strictEqual(removeXmlNamespaces(''), '');
		assert.strictEqual(base64Encode(''), '');
		assert.strictEqual(base64Decode(''), '');
		assert.strictEqual(urlEncode(''), '');
		assert.strictEqual(urlDecode(''), '');
	});

	describe('distinctLines', () => {
		it('keeps first occurrence and preserves order (LF)', () => {
			assert.strictEqual(distinctLines('a\nb\na\nc\nb'), 'a\nb\nc');
		});

		it('preserves CRLF line endings', () => {
			assert.strictEqual(distinctLines('a\r\nb\r\na'), 'a\r\nb');
		});

		it('returns empty input unchanged', () => {
			assert.strictEqual(distinctLines(''), '');
		});

		it('retains a trailing empty line and mixed non-CRLF newlines', () => {
			assert.strictEqual(distinctLines('a\na\n'), 'a\n');
			assert.strictEqual(distinctLines('a\rb\na'), 'a\rb\na');
		});
	});

	describe('duplicateLines', () => {
		it('returns only duplicated lines once', () => {
			assert.strictEqual(duplicateLines('a\nb\na\nc\nb\na'), 'a\nb');
		});

		it('returns empty when nothing is duplicated', () => {
			assert.strictEqual(duplicateLines('a\nb\nc'), '');
		});

		it('handles duplicate blank lines and a trailing newline', () => {
			assert.strictEqual(duplicateLines('a\n\na\n'), 'a\n');
		});
	});

	describe('matchingLines', () => {
		it('returns lines in A that appear in B without duplicates', () => {
			assert.strictEqual(matchingLines('a\nb\nc\nb', 'b\nd'), 'b');
		});

		it('returns empty when one list is empty', () => {
			assert.strictEqual(matchingLines('a', ''), '');
		});
	});

	describe('matchingLists', () => {
		it('finds shared items in lists separated by a blank line', () => {
			assert.strictEqual(matchingLists('red\ngreen\nblue\n\ngreen\nyellow'), 'green');
		});

		it('supports CRLF, whitespace-only separators, and more than two lists', () => {
			assert.strictEqual(matchingLists(' red\r\nblue\r\n  \r\nblue\r\ngreen\r\n\r\nblue\r\nred'), 'blue');
		});

		it('requires at least two non-empty lists', () => {
			assert.throws(() => matchingLists('red\ngreen'), /two lists/);
		});
	});

	describe('sortLines', () => {
		it('sorts ascending alphabetically', () => {
			assert.strictEqual(sortLines('b\na\nc', 'asc'), 'a\nb\nc');
		});

		it('sorts descending alphabetically', () => {
			assert.strictEqual(sortLines('a\nc\nb', 'desc'), 'c\nb\na');
		});

		it('sorts numerically when requested', () => {
			assert.strictEqual(sortLines('10\n2\n1', 'asc', true), '1\n2\n10');
		});

		it('preserves CRLF', () => {
			assert.strictEqual(sortLines('b\r\na', 'asc'), 'a\r\nb');
		});
	});

	describe('parseList', () => {
		it('converts lines to delimited with quotes', () => {
			assert.strictEqual(
				parseList('a\nb', { mode: 'linesToDelimited', delimiter: ',', quote: '"' }),
				'"a", "b"'
			);
		});

		it('skips empty lines when requested', () => {
			assert.strictEqual(
				parseList('a\n\nb', { mode: 'linesToDelimited', delimiter: ',', skipEmpty: true }),
				'a, b'
			);
		});

		it('splits delimited text into lines and strips quotes', () => {
			assert.strictEqual(
				parseList('"a", "b"', { mode: 'delimitedToLines', delimiter: ',', quote: '"' }),
				'a\nb'
			);
		});

		it('uses a period delimiter exactly when splitting into lines', () => {
			assert.strictEqual(parseList('first.second.third', { mode: 'delimitedToLines', delimiter: '.' }), 'first\nsecond\nthird');
		});

		it('preserves delimiter when splitting into lines', () => {
			assert.strictEqual(
				parseList('first.second.third.', { mode: 'delimitedToLines', delimiter: '.', preserveDelimiter: true }),
				'first.\nsecond.\nthird.'
			);
		});

		it('supports doubled and escaped quotes/delimiters and empty-item policy', () => {
			assert.strictEqual(parseList('"a""b",c\\,d', { mode: 'delimitedToLines', delimiter: ',', quote: '"' }), 'a"b\nc,d');
			assert.strictEqual(parseList('a,,b', { mode: 'delimitedToLines', delimiter: ',', skipEmpty: false }), 'a\n\nb');
			assert.strictEqual(parseList('a,,b', { mode: 'delimitedToLines', delimiter: ',' }), 'a\nb');
			assert.throws(() => parseList('"unterminated', { mode: 'delimitedToLines', delimiter: ',', quote: '"' }), /unterminated/);
		assert.strictEqual(parseList('a\\"b', { mode: 'delimitedToLines', delimiter: ',', quote: '"' }), 'a"b');
		});

		it('returns input when delimiter is empty for delimitedToLines', () => {
			assert.strictEqual(parseList('a,b', { mode: 'delimitedToLines', delimiter: '' }), 'a,b');
		});
	});

	describe('cutAtFirst* and cutAtLast*', () => {
		const input = 'left=mid=right\nno-delimiter';

		it('cutAtFirstLeft keeps left of first delimiter', () => {
			assert.strictEqual(cutAtFirstLeft(input, '='), 'left\nno-delimiter');
		});

		it('cutAtFirstRight keeps right of first delimiter', () => {
			assert.strictEqual(cutAtFirstRight(input, '='), 'mid=right\nno-delimiter');
		});

		it('cutAtLastLeft keeps left of last delimiter', () => {
			assert.strictEqual(cutAtLastLeft(input, '='), 'left=mid\nno-delimiter');
		});

		it('cutAtLastRight keeps right of last delimiter', () => {
			assert.strictEqual(cutAtLastRight(input, '='), 'right\nno-delimiter');
		});

		it('returns lines unchanged when delimiter missing or empty', () => {
			assert.strictEqual(cutAtFirstLeft('abc', ''), 'abc');
			assert.strictEqual(cutAtFirstLeft('abc', 'x'), 'abc');
			assert.strictEqual(cutAtFirstRight('abc', 'x'), 'abc');
			assert.strictEqual(cutAtLastLeft('abc', ''), 'abc');
			assert.strictEqual(cutAtLastRight('abc', 'x'), 'abc');
			assert.strictEqual(cutAtLastRight('a::b::c', '::'), 'c');
		});
	});

	describe('appendStart/appendEnd', () => {
		it('prepends prefix to each line', () => {
			assert.strictEqual(appendStart('a\nb', '- '), '- a\n- b');
		});

		it('appends suffix to each line', () => {
			assert.strictEqual(appendEnd('a\nb', ';'), 'a;\nb;');
		});

		it('skips empty lines when requested', () => {
			assert.strictEqual(appendStart('a\n\nb', '- ', true), '- a\n\n- b');
			assert.strictEqual(appendEnd('a\n\nb', ';', true), 'a;\n\nb;');
		});
	});

	describe('trimLines', () => {
		it('trims each line', () => {
			assert.strictEqual(trimLines('  a  \n\tb\t'), 'a\nb');
		});
	});

	describe('trimLinesLeft and trimLinesRight', () => {
		it('trims only leading whitespace on each line', () => {
			assert.strictEqual(trimLinesLeft('  a  \n\tb\t'), 'a  \nb\t');
		});

		it('trims only trailing whitespace on each line and preserves CRLF', () => {
			assert.strictEqual(trimLinesRight('  a  \r\n\tb\t'), '  a\r\n\tb');
		});
	});

	describe('singleLine', () => {
		it('joins with no separator by default', () => {
			assert.strictEqual(singleLine('a\nb\nc'), 'abc');
		});

		it('joins with a custom separator', () => {
			assert.strictEqual(singleLine('a\nb', ','), 'a,b');
		});

		it('matches reference whitespace/newline collapse and handles CRLF', () => {
			assert.strictEqual(singleLine('  a  \r\n\t\r\n b  '), 'ab');
			assert.strictEqual(singleLine('a\n\nb', '|'), 'a|b');
		});
	});

	describe('minifyText', () => {
		it('collapses whitespace', () => {
			assert.strictEqual(minifyText('  a   b\n\n\tc  '), 'a b c');
		});
	});

	describe('toUpper and toLower', () => {
		it('changes case without altering punctuation or line breaks', () => {
			assert.strictEqual(toUpper('Hello, World!\nline 2'), 'HELLO, WORLD!\nLINE 2');
			assert.strictEqual(toLower('Hello, World!\nLINE 2'), 'hello, world!\nline 2');
		});
	});

	describe('removeXmlNamespaces', () => {
		it('removes default xmlns declarations', () => {
			assert.strictEqual(
				removeXmlNamespaces('<root xmlns="http://example.com">x</root>'),
				'<root>x</root>'
			);
		});

		it('removes prefixed xmlns declarations and tag prefixes', () => {
			assert.strictEqual(
				removeXmlNamespaces('<ns:root xmlns:ns="http://example.com"><ns:child>y</ns:child></ns:root>'),
				'<root><child>y</child></root>'
			);
		});

		it('removes namespace prefixes from attributes', () => {
			assert.strictEqual(
				removeXmlNamespaces('<ns:root xmlns:ns="u" ns:attr="v">z</ns:root>'),
				'<root attr="v">z</root>'
			);
		});

		it('leaves element text untouched', () => {
			assert.strictEqual(
				removeXmlNamespaces('<ns:a xmlns:ns="u">ns:value stays</ns:a>'),
				'<a>ns:value stays</a>'
			);
		});

		it('preserves CDATA, comments, quoted > characters, and namespace-like text', () => {
			const xml = `<ns:root xmlns:ns='urn:x' attr=\"a>b\"><![CDATA[<ns:literal>xmlns:x='v'</ns:literal>]]><!-- <ns:comment/> --><ns:child ns:value='x'>ns:text</ns:child></ns:root>`;
			assert.strictEqual(
				removeXmlNamespaces(xml),
				`<root attr=\"a>b\"><![CDATA[<ns:literal>xmlns:x='v'</ns:literal>]]><!-- <ns:comment/> --><child value='x'>ns:text</child></root>`
			);
		});

		it('does not remove namespace-like text inside attribute values', () => {
			const xml = `<root note="literal xmlns='not-a-declaration'" other='text xmlns:ns="also-not-a-declaration"' xmlns:real="urn:x" ns:actual="kept-name"/>`;
			assert.strictEqual(
				removeXmlNamespaces(xml),
				`<root note="literal xmlns='not-a-declaration'" other='text xmlns:ns="also-not-a-declaration"' actual="kept-name"/>`
			);
		});

		it('strips Unicode namespace prefixes from names and attributes', () => {
			assert.strictEqual(
				removeXmlNamespaces('<δοκιμή:根 xmlns:δοκιμή="urn:x" δοκιμή:属性="v"/>'),
				'<根 属性="v"/>'
			);
		});

		it('rejects namespace removal that would create duplicate attribute names', () => {
			assert.throws(
				() => removeXmlNamespaces('<root xmlns:a="u" xmlns:b="v" a:id="1" b:id="2"/>'),
				/duplicate attribute "id"/
			);
		});
	});

	describe('xml-edge-cases', () => {
		it('preserves XML processing instructions', () => {
			assert.strictEqual(removeXmlNamespaces('<?xml version="1.0"?><root>x</root>'), '<?xml version="1.0"?><root>x</root>');
		});

		it('preserves XML comments', () => {
			assert.strictEqual(removeXmlNamespaces('<!-- a comment --><root>x</root>'), '<!-- a comment --><root>x</root>');
		});

		it('handles unterminated tag gracefully', () => {
			assert.strictEqual(removeXmlNamespaces('<bad tag'), '<bad tag');
		});

		it('parses malformed attribute without name', () => {
			assert.strictEqual(removeXmlNamespaces('<root =>>x</root>'), '<root =>>x</root>');
		});

		it('parses unquoted attribute values', () => {
			assert.strictEqual(removeXmlNamespaces('<root xmlns=x>x</root>'), '<root>x</root>');
		});

		it('handles tag with unquoted attribute trailing into content', () => {
			assert.strictEqual(removeXmlNamespaces('<root attr=value>x</root>'), '<root attr=value>x</root>');
		});

		it('preserves CDATA without closing tag', () => {
			assert.strictEqual(removeXmlNamespaces('<![CDATA[unclosed tag>'), '<![CDATA[unclosed tag>');
		});

		it('preserves comment without closing tag', () => {
			assert.strictEqual(removeXmlNamespaces('<!-- unclosed comment'), '<!-- unclosed comment');
		});

		it('preserves tag without closing', () => {
			assert.strictEqual(removeXmlNamespaces('<root x="value">'), '<root x="value">');
		});

		it('preserves multiple spaces in attribute', () => {
			assert.strictEqual(removeXmlNamespaces('<root attr   =   "value" >'), '<root attr   =   "value" >');
		});
	});

		describe('parseList edge cases', () => {
			it('uses preserveDelimiter with non-empty value', () => {
				assert.strictEqual(parseList('a b c', { mode: 'delimitedToLines', delimiter: ' ', preserveDelimiter: true }), 'a\nb\nc');
			});

			it('preserveDelimiter skips empty value', () => {
				assert.strictEqual(parseList('a  c', { mode: 'delimitedToLines', delimiter: ' ', preserveDelimiter: true }), 'a\nc');
			});
		});

		describe('base64', () => {
		it('encodes and decodes UTF-8 text', () => {
			const encoded = base64Encode('héllo');
			assert.strictEqual(encoded, Buffer.from('héllo', 'utf8').toString('base64'));
			assert.strictEqual(base64Decode(encoded), 'héllo');
		});

		it('encodes per line', () => {
			assert.strictEqual(
				base64Encode('a\nb', true),
				`${Buffer.from('a').toString('base64')}\n${Buffer.from('b').toString('base64')}`
			);
		});

		it('throws on invalid base64', () => {
			assert.throws(() => base64Decode('***not-base64***'), /Invalid Base64/);
			assert.throws(() => base64Decode('A'), /Invalid Base64/);
			assert.throws(() => base64Decode('/w=='), /valid UTF-8/);
		});

		it('throws on base64 strings with misplaced padding', () => {
			assert.throws(() => base64Decode('A=='), /Invalid Base64/);
			assert.throws(() => base64Decode('AAAAA='), /Invalid Base64/);
		});

		it('throws on non-canonical padding bits', () => {
			assert.throws(() => base64Decode('QR=='), /non-canonical padding bits/);
		});

		it('decodes per-line payloads with CRLF preserved', () => {
			assert.strictEqual(base64Decode('YQ==\r\nYg==', true), 'a\r\nb');
		});

		it('returns empty input unchanged', () => {
			assert.strictEqual(base64Encode(''), '');
			assert.strictEqual(base64Decode(''), '');
		});

		it('decodes empty per-line payload', () => {
			assert.strictEqual(base64Decode('\n', true), '\n');
		});
	});

	describe('url', () => {
		it('encodes and decodes', () => {
			const encoded = urlEncode('a b&c');
			assert.strictEqual(encoded, 'a%20b%26c');
			assert.strictEqual(urlDecode(encoded), 'a b&c');
		});

		it('decodes per line', () => {
			assert.strictEqual(urlDecode('a%20b\nc%20d', true), 'a b\nc d');
			assert.strictEqual(urlDecode('a b\r\nc%20d', false), 'a b\r\nc d');
		});

		it('encodes per line', () => {
			assert.strictEqual(urlEncode('a b\nc d', true), 'a%20b\nc%20d');
		});

		it('preserves empty lines when decoding per line', () => {
			assert.strictEqual(urlDecode('a%20b\n\nc', true), 'a b\n\nc');
		});

		it('throws on malformed percent-encoding in per-line decoding', () => {
			assert.throws(() => urlDecode('a%20b\n%ZZ', true), /Invalid URL/);
		});

		it('throws on malformed percent-encoding', () => {
			assert.throws(() => urlDecode('%E0%A4%A'), /Invalid URL/);
			assert.throws(() => urlDecode('%ZZ'), /Invalid URL/);
		});

		it('returns empty input unchanged', () => {
			assert.strictEqual(urlEncode(''), '');
			assert.strictEqual(urlDecode(''), '');
		});
	});
});
