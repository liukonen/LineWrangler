function getEol(text: string): string {
	return text.includes('\r\n') ? '\r\n' : '\n';
}

function splitLines(text: string): string[] {
	return text.split(/\r?\n/);
}

function joinLines(lines: string[], eol: string): string {
	return lines.join(eol);
}

export function distinctLines(text: string): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const seen = new Set<string>();
	const result: string[] = [];
	for (const line of lines) {
		if (!seen.has(line)) {
			seen.add(line);
			result.push(line);
		}
	}
	return joinLines(result, eol);
}

export function duplicateLines(text: string): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const counts = new Map<string, number>();
	for (const line of lines) {
		counts.set(line, (counts.get(line) ?? 0) + 1);
	}
	const seen = new Set<string>();
	const result: string[] = [];
	for (const line of lines) {
		if (counts.get(line)! > 1 && !seen.has(line)) {
			seen.add(line);
			result.push(line);
		}
	}
	return joinLines(result, eol);
}

export function matchingLines(listA: string, listB: string): string {
	if (!listA || !listB) {return '';}
	const eol = getEol(listA);
	const linesA = splitLines(listA);
	const setB = new Set(splitLines(listB));
	const seen = new Set<string>();
	const result: string[] = [];
	for (const line of linesA) {
		if (setB.has(line) && !seen.has(line)) {
			seen.add(line);
			result.push(line);
		}
	}
	return joinLines(result, eol);
}

export function matchingLists(text: string): string {
	const lists = text
		.split(/(?:\r?\n[ \t]*){2,}/)
	.map((list) => splitLines(list).filter((line) => line.trim() !== ''))
	.filter((list) => list.length > 0);
	if (lists.length < 2) {
		throw new Error('Enter at least two lists separated by a blank line.');
	}

	const otherLists = lists.slice(1).map((list) => new Set(list));
	const common = lists[0].filter((item) => otherLists.every((list) => list.has(item)));
	return joinLines(common, getEol(text));
}

export function sortLines(text: string, direction: 'asc' | 'desc', numeric = false): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const collator = new Intl.Collator(undefined, { numeric });
	lines.sort((a, b) => {
		const comparison = collator.compare(a, b);
		return direction === 'asc' ? comparison : -comparison;
	});
	return joinLines(lines, eol);
}

export interface ParseListOptions {
	mode: 'linesToDelimited' | 'delimitedToLines';
	delimiter: string;
	quote?: string;
	skipEmpty?: boolean;
	preserveDelimiter?: boolean;
}

export function parseList(text: string, options: ParseListOptions): string {
	if (!text) {return text;}
	const { mode, delimiter, quote = '', skipEmpty = true, preserveDelimiter = false } = options;
	if (!delimiter) {
		return text;
	}
	if (mode === 'linesToDelimited') {
		const items = splitLines(text).map((line) => line.trim()).filter((line) => !skipEmpty || line !== '');
		const encoded = quote
			? items.map((item) => `${quote}${item.split(quote).join(quote + quote)}${quote}`)
			: items;
		return encoded.join(`${delimiter} `);
	}
	const items = parseDelimitedItems(text, delimiter, quote, preserveDelimiter);
	const output = items.map((item) => item.trim()).filter((item) => !skipEmpty || item !== '');
	return joinLines(output, getEol(text));
}

function parseDelimitedItems(text: string, delimiter: string, quote: string, preserveDelimiter: boolean): string[] {
	const items: string[] = [];
	let item = '';
	let inQuote = false;
	for (let i = 0; i < text.length;) {
		if (quote && text.startsWith(quote, i)) {
			if (inQuote && text.startsWith(quote + quote, i)) {
				item += quote;
				i += quote.length * 2;
				continue;
			}
			inQuote = !inQuote;
			i += quote.length;
			continue;
		}
		if (text[i] === '\\' && i + 1 < text.length) {
			if (quote && text.startsWith(quote, i + 1)) {
				item += quote;
				i += quote.length + 1;
				continue;
			}
			if (text.startsWith(delimiter, i + 1)) {
				item += delimiter;
				i += delimiter.length + 1;
				continue;
			}
		}
		if (!inQuote && text.startsWith(delimiter, i)) {
			if (preserveDelimiter) {
				const value = item.trim();
				if (value !== '') {
					items.push(`${value}${delimiter}`);
				}
			} else {
				items.push(item);
			}
			item = '';
			i += delimiter.length;
			continue;
		}
		item += text[i];
		i += 1;
	}
	if (inQuote) {
		throw new Error('Invalid delimited list: unterminated quoted item.');
	}
	if (preserveDelimiter) {
		const value = item.trim();
		if (value !== '') {
			items.push(value);
		}
	} else {
		items.push(item);
	}
	return items;
}

function cutLine(line: string, delimiter: string, atFirst: boolean, fromLeft: boolean): string {
	if (!delimiter) {return line;}
	const idx = atFirst ? line.indexOf(delimiter) : line.lastIndexOf(delimiter);
	if (idx === -1) {return line;}
	return fromLeft ? line.slice(0, idx) : line.slice(idx + delimiter.length);
}

export function cutAtFirstLeft(text: string, delimiter: string): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const result = lines.map((line) => cutLine(line, delimiter, true, true));
	return joinLines(result, eol);
}

export function cutAtFirstRight(text: string, delimiter: string): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const result = lines.map((line) => cutLine(line, delimiter, true, false));
	return joinLines(result, eol);
}

export function cutAtLastLeft(text: string, delimiter: string): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const result = lines.map((line) => cutLine(line, delimiter, false, true));
	return joinLines(result, eol);
}

export function cutAtLastRight(text: string, delimiter: string): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const result = lines.map((line) => cutLine(line, delimiter, false, false));
	return joinLines(result, eol);
}

export function appendStart(text: string, prefix: string, skipEmpty = false): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const result = lines.map((line) => (skipEmpty && line === '' ? line : prefix + line));
	return joinLines(result, eol);
}

export function appendEnd(text: string, suffix: string, skipEmpty = false): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const result = lines.map((line) => (skipEmpty && line === '' ? line : line + suffix));
	return joinLines(result, eol);
}

export function trimLines(text: string): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const result = lines.map((line) => line.trim());
	return joinLines(result, eol);
}

export function trimLinesLeft(text: string): string {
	if (!text) {return text;}
	const eol = getEol(text);
	return joinLines(splitLines(text).map((line) => line.trimStart()), eol);
}

export function trimLinesRight(text: string): string {
	if (!text) {return text;}
	const eol = getEol(text);
	return joinLines(splitLines(text).map((line) => line.trimEnd()), eol);
}

export function singleLine(text: string, separator = ''): string {
	if (!text) {return text;}
	return text.replace(/\s*\r?\n+\s*/g, separator).trim();
}

export function minifyText(text: string): string {
	if (!text) {return text;}
	return text.replace(/\s+/g, ' ').trim();
}

export function toUpper(text: string): string {
	return text.toUpperCase();
}

export function toLower(text: string): string {
	return text.toLowerCase();
}

export function removeXmlNamespaces(text: string): string {
	if (!text) {return text;}
	let result = '';
	for (let i = 0; i < text.length;) {
		if (text.startsWith('<![CDATA[', i)) {
			const end = text.indexOf(']]>', i + 9);
			const next = end < 0 ? text.length : end + 3;
			result += text.slice(i, next);
			i = next;
			continue;
		}
		if (text.startsWith('<!--', i)) {
			const end = text.indexOf('-->', i + 4);
			const next = end < 0 ? text.length : end + 3;
			result += text.slice(i, next);
			i = next;
			continue;
		}
		if (text[i] !== '<') {
			result += text[i++];
			continue;
		}
		const end = findXmlTagEnd(text, i + 1);
		if (end < 0) {
			result += text.slice(i);
			break;
		}
		const token = text.slice(i, end + 1);
		if (token.startsWith('<?') || token.startsWith('<!')) {
			result += token;
		} else {
			result += stripNamespaceTag(token);
		}
		i = end + 1;
	}
	return result;
}

function stripNamespaceTag(token: string): string {
	const nameStart = token.startsWith('</') ? 2 : 1;
	let nameEnd = nameStart;
	while (nameEnd < token.length && !/[\s/>]/.test(token[nameEnd])) {nameEnd += 1;}

	const tagName = token.slice(nameStart, nameEnd);
	let result = token.slice(0, nameStart) + stripQNamePrefix(tagName);
	let cursor = nameEnd;
	const seenAttributes = new Set<string>();

	while (cursor < token.length) {
		const segmentStart = cursor;
		while (cursor < token.length && /\s/.test(token[cursor])) {cursor += 1;}
		if (token[cursor] === '>' || token[cursor] === '/') {
			result += token.slice(segmentStart);
			break;
		}

		const attributeStart = cursor;
		while (cursor < token.length && !/[\s=/>]/.test(token[cursor])) {cursor += 1;}
		if (cursor === attributeStart) {
			result += token.slice(segmentStart);
			break;
		}

		const attributeName = token.slice(attributeStart, cursor);
		while (cursor < token.length && /\s/.test(token[cursor])) {cursor += 1;}
		if (token[cursor] === '=') {
			cursor += 1;
			while (cursor < token.length && /\s/.test(token[cursor])) {cursor += 1;}
			const quote = token[cursor];
			if (quote === '"' || quote === "'") {
				cursor += 1;
				while (cursor < token.length && token[cursor] !== quote) {cursor += 1;}
				if (cursor < token.length) {cursor += 1;}
			} else {
				while (cursor < token.length && !/[\s/>]/.test(token[cursor])) {cursor += 1;}
			}
		}

		if (attributeName !== 'xmlns' && !attributeName.startsWith('xmlns:')) {
			const localName = stripQNamePrefix(attributeName);
			if (seenAttributes.has(localName)) {
				throw new Error(`Removing XML namespaces would create duplicate attribute "${localName}".`);
			}
			seenAttributes.add(localName);
			const nameOffset = attributeStart - segmentStart;
			const segment = token.slice(segmentStart, cursor);
			result += segment.slice(0, nameOffset)
				+ localName
				+ segment.slice(nameOffset + attributeName.length);
		}
	}

	return result;
}

function stripQNamePrefix(name: string): string {
	const colon = name.indexOf(':');
	return colon === -1 ? name : name.slice(colon + 1);
}

function findXmlTagEnd(text: string, start: number): number {
	let quote = '';
	for (let i = start; i < text.length; i++) {
		const char = text[i];
		if (quote) {
			if (char === quote) {quote = '';}
		} else if (char === '"' || char === "'") {
			quote = char;
		} else if (char === '>') {
			return i;
		}
	}
	return -1;
}

export function base64Encode(text: string, perLine = false): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const result = perLine
		? lines.map((line) => Buffer.from(line, 'utf8').toString('base64'))
		: [Buffer.from(text, 'utf8').toString('base64')];
	return joinLines(result, eol);
}

function decodeBase64Line(line: string): string {
	const normalized = line.replace(/\s+/g, '');
	if (normalized === '') {return '';}
	if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalized) || normalized.length % 4 === 1) {
		throw new Error('Invalid Base64 input');
	}
	const paddingIndex = normalized.indexOf('=');
	if (paddingIndex !== -1 && normalized.length % 4 !== 0) {
		throw new Error('Invalid Base64 input');
	}
	const bytes = Buffer.from(normalized, 'base64');
	if (bytes.toString('base64').replace(/=+$/, '') !== normalized.replace(/=+$/, '')) {
		throw new Error('Invalid Base64 input: non-canonical padding bits.');
	}
	try {
		return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
	} catch {
		throw new Error('Invalid Base64 input: payload is not valid UTF-8.');
	}
}

export function base64Decode(text: string, perLine = false): string {
	if (!text) {return text;}
	const eol = getEol(text);
	if (!perLine) {
		return decodeBase64Line(text);
	}
	const lines = splitLines(text);
	const result = lines.map((line) => decodeBase64Line(line));
	return joinLines(result, eol);
}

export function urlEncode(text: string, perLine = false): string {
	if (!text) {return text;}
	const eol = getEol(text);
	const lines = splitLines(text);
	const result = perLine
		? lines.map((line) => encodeURIComponent(line))
		: [encodeURIComponent(text)];
	return joinLines(result, eol);
}

export function urlDecode(text: string, perLine = false): string {
	if (!text) {return text;}
	const eol = getEol(text);
	if (!perLine) {
		try {
			return decodeURIComponent(text);
		} catch {
			throw new Error('Invalid URL encoding');
		}
	}
	const lines = splitLines(text);
	const result: string[] = [];
	for (const line of lines) {
		if (line === '') {
			result.push('');
			continue;
		}
		try {
			const decoded = decodeURIComponent(line);
			result.push(decoded);
		} catch {
			throw new Error('Invalid URL encoding');
		}
	}
	return joinLines(result, eol);
}
