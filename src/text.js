// Small text helpers. Vietnamese letters are kept composed, so the same word is always the same text.

// A problem the page can show as a sentence.
export class Problem extends Error { constructor(message) { super(message); this.name = 'Problem'; } }

export const clean = (s) => String(s ?? '').normalize('NFC').replace(/\r\n?/g, '\n').trim();

// For comparing quotes: case, quotation marks, dashes, spaces and marks at the ends do not matter. Accents do.
export const loose = (s) => clean(s).toLowerCase().replace(/[‘’´`]/g, "'").replace(/["“”„«»]/g, '').replace(/[‐-―]/g, '-').replace(/…/g, '...').replace(/\s+/g, ' ')
  .replace(/^[\s.,;:!?'-]+|[\s.,;:!?'-]+$/g, '');

const inWord = (c) => c !== undefined && /[\p{L}\p{N}]/u.test(c);

// Is the quote in the text, word for word?
export function holds(text, quote) {
  const all = loose(text), part = loose(quote);
  if (!part) return false;
  for (let at = all.indexOf(part); at >= 0; at = all.indexOf(part, at + 1)) if (!inWord(all[at - 1]) && !inWord(all[at + part.length])) return true;
  return false;
}

export const wordsIn = (s) => (loose(s).match(/[\p{L}\p{N}]+/gu) ?? []).length;
export const unquote = (s) => clean(s).replace(/^["“”„«»'‘’*_`]+|["“”„«»'‘’*_`]+$/g, '').trim();
export const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

const two = (n) => String(n).padStart(2, '0');
export const day = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const clock = (d) => `${day(d)} ${two(d.getHours())}:${two(d.getMinutes())}`;
