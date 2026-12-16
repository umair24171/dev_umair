'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { keywordParts, words } from '../keywords';

// Only split text nodes. Attributes, URLs, anchors and surrounding markup stay intact.
function markText(root: Element, terms: string[], restore: Array<() => void>) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  for (const node of nodes) {
    const parts = keywordParts(node.data, terms);
    if (!parts.some(part => part.match)) continue;
    const replacements = parts.map(({ text, match }) => {
      if (!match) return document.createTextNode(text);
      const mark = document.createElement('mark');
      mark.textContent = text;
      return mark;
    });
    node.replaceWith(...replacements);
    restore.push(() => {
      replacements[0].replaceWith(node);
      for (const part of replacements.slice(1)) part.remove();
    });
  }
}

export default function ArticleHighlights() {
  const ref = useRef<HTMLSpanElement>(null);
  const params = useSearchParams();
  const query = params.getAll('q').length === 1 ? params.get('q') : null;
  useEffect(() => {
    const article = ref.current?.closest('article');
    if (!article || !query) return;
    const terms = [...new Set(words(query.slice(0, 200)))];
    if (!terms.length) return;

    const restore: Array<() => void> = [];
    for (const root of article.querySelectorAll('h1, .jn-deck, .jn-body')) {
      markText(root, terms, restore);
    }
    // Prefer the actual passage over a repeated title or summary. Let explicit
    // section links win, and let Next finish its own route scroll first.
    const first = article.querySelector('.jn-body mark') ?? article.querySelector('mark');
    const frame = requestAnimationFrame(() => {
      if (!window.location.hash) first?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    });
    return () => {
      cancelAnimationFrame(frame);
      for (const undo of restore) undo();
    };
  }, [query]);

  return <span ref={ref} hidden />;
}
