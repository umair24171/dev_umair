function normalize(text: string) {
  return text.normalize('NFKD').toLowerCase().replace(/[\p{M}'’]/gu, '');
}

export function words(text: string) {
  return normalize(text).match(/[\p{L}\p{N}]+/gu) ?? [];
}

function matchesWord(word: string, term: string) {
  // Keep short searches like "AI" from matching the middle of "email".
  return term.length <= 2 ? word.startsWith(term) : word.includes(term) || word + 's' === term;
}

export function matchesTerm(tokens: string[], term: string) {
  return tokens.some(word => matchesWord(word, term));
}

export function keywordParts(text: string, terms: string[]) {
  // Collect matches on the original text so overlapping terms share a single mark.
  const marked = new Uint8Array(text.length);
  for (const match of text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:['’][\p{L}\p{N}\p{M}]+)*/gu)) {
    const raw = match[0];
    const word = normalize(raw);
    const start = match.index;
    for (const term of terms) {
      if (!matchesWord(word, term)) continue;
      // Preserve complete characters if normalization changed the original offsets.
      if (word.length !== raw.length || word + 's' === term) {
        marked.fill(1, start, start + raw.length);
        break;
      }
      for (let at = word.indexOf(term); at >= 0; at = word.indexOf(term, at + 1)) {
        marked.fill(1, start + at, start + at + term.length);
        if (term.length <= 2) break;
      }
    }
  }

  const parts: { text: string; match: boolean; start: number }[] = [];
  for (let start = 0; start < text.length;) {
    let end = start + 1;
    while (end < text.length && marked[end] === marked[start]) end++;
    parts.push({ text: text.slice(start, end), match: Boolean(marked[start]), start });
    start = end;
  }
  return parts;
}

export function highlight(text: string, terms: string[]) {
  if (!terms.length) return text;
  return keywordParts(text, terms).map(part =>
    part.match ? <mark key={part.start}>{part.text}</mark> : part.text);
}
