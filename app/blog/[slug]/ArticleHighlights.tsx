'use client';

import { useLayoutEffect, useRef, useState } from 'react';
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
  const params = useSearchParams();
  const query = params.getAll('q').length === 1 ? params.get('q') : null;
  const position = useRef<{ block: Element; top: number } | null>(null);

  function clearHighlights(event: React.MouseEvent<HTMLButtonElement>) {
    // The reader may have scrolled far from the active match.
    const article = event.currentTarget.closest('article');
    if (article) {
      const blocks = article.querySelectorAll('h1, .jn-deck, .jn-body > *');
      const block = Array.from(blocks).find(el => el.getBoundingClientRect().bottom >= window.innerHeight / 2)
        ?? blocks[blocks.length - 1];
      if (block) position.current = { block, top: block.getBoundingClientRect().top };
    }
    const url = new URL(window.location.href);
    url.searchParams.delete('q');
    window.history.replaceState(null, '', url);
  }

  useLayoutEffect(() => {
    if (query || !position.current) return;
    // Compensate before paint for any shift left after browser scroll anchoring.
    const { block, top } = position.current;
    position.current = null;
    window.scrollBy({ top: block.getBoundingClientRect().top - top, behavior: 'instant' });
  }, [query]);

  return query ? <MatchNavigator key={query} query={query} onClear={clearHighlights}/> : null;
}

function MatchNavigator({ query, onClear }: { query: string; onClear: React.MouseEventHandler<HTMLButtonElement> }) {
  const ref = useRef<HTMLElement>(null);
  const [matches, setMatches] = useState<HTMLElement[]>([]);
  const [index, setIndex] = useState(0);
  const navigated = useRef(false);
  useLayoutEffect(() => {
    const article = ref.current?.closest('article');
    if (!article) return;
    const terms = [...new Set(words(query.slice(0, 200)))];
    if (!terms.length) return;

    const restore: Array<() => void> = [];
    for (const root of article.querySelectorAll('h1, .jn-deck, .jn-body')) {
      markText(root, terms, restore);
    }
    // Keep the first passage as match 1, then wrap through the title and deck.
    // Wait for Next's route scroll before positioning the reader.
    const frame = requestAnimationFrame(() => {
      setMatches([
        ...article.querySelectorAll<HTMLElement>('.jn-body mark'),
        ...article.querySelectorAll<HTMLElement>('h1 mark, .jn-deck mark'),
      ]);
    });
    return () => {
      cancelAnimationFrame(frame);
      for (const undo of restore) undo();
    };
  }, [query]);

  const current = matches[index];
  useLayoutEffect(() => {
    if (!current) return;
    current.setAttribute('aria-current', 'true');
    if (navigated.current || !window.location.hash) {
      current.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    }
    return () => current.removeAttribute('aria-current');
  }, [current]);

  function move(direction: number) {
    navigated.current = true;
    setIndex(previous => (previous + direction + matches.length) % matches.length);
  }

  return <nav ref={ref} className="jn-matches" aria-label="Search matches" hidden={!matches.length}>
    <span role="status" aria-atomic="true">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 5 5"/>
      </svg>
      <span><span className="jn-match-label">Match </span>{index + 1} of {matches.length}</span>
    </span>
    <button type="button" aria-label="Previous match" disabled={matches.length < 2} onClick={() => move(-1)}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="m3 10 5-5 5 5"/></svg>
      Previous
    </button>
    <button type="button" aria-label="Next match" disabled={matches.length < 2} onClick={() => move(1)}>
      Next
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="m3 6 5 5 5-5"/></svg>
    </button>
    <button type="button" className="jn-clear" aria-label="Clear highlights" onClick={onClear}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="m4 4 8 8M12 4l-8 8"/></svg>
      <span>Clear<span className="jn-match-label"> highlights</span></span>
    </button>
  </nav>;
}
