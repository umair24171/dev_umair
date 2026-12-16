'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { PostMeta } from '@/lib/posts';
import ArticleRow, { articleTopic } from './ArticleRow';

function words(text: string) {
  return text.normalize('NFKD').toLowerCase().replace(/[\p{M}'’]/gu, '').match(/[\p{L}\p{N}]+/gu) ?? [];
}

function matchesKeywords(text: string, terms: string[]) {
  if (!terms.length) return true;
  const tokens = words(text);
  // Keep short searches like "AI" from matching the middle of "email".
  return terms.every(term => tokens.some(word => term.length <= 2
    ? word.startsWith(term)
    : word.includes(term) || word + 's' === term));
}

function resultsUrl(query: string, topic: string, page = 1) {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (topic) params.set('topic', topic);
  if (page > 1) params.set('page', String(page));
  return params.size ? `/blog?${params}` : '/blog';
}

export default function ArticleIndex({ posts }: { posts: PostMeta[] }) {
  // Back can restore a cached route from before the visitor typed their search.
  // Initialize from the current URL, including changes made with replaceState.
  const params = useSearchParams();
  function param(name: string) {
    const values = params.getAll(name);
    return values.length === 1 ? values[0] : '';
  }
  const options = Array.from(new Set(posts.map(articleTopic))).sort();
  // Preserve older links to the two broad topic collections.
  const topics = [...new Set([...options, 'AI', 'Automation'])];
  const [query, setQuery] = useState(() => param('q').slice(0, 200).trim());
  const [topic, setTopic] = useState(() => topics.includes(param('topic')) ? param('topic') : '');
  const [requestedPage, setPage] = useState(() => Math.max(1, Number.parseInt(param('page'), 10) || 1));
  const terms = words(query);
  const matches = posts.filter(post => {
    const text = [post.title, post.excerpt, articleTopic(post), ...post.tags].join(' ').toLowerCase();
    const matchTopic = !topic || topic === articleTopic(post) ||
      (topic === 'AI' && /\bai\b|agent|model/.test(text)) ||
      (topic === 'Automation' && /automation|workflow|integration/.test(text));
    return matchTopic && matchesKeywords([text, post.slug, ...post.keywords].join(' '), terms);
  });
  const pages = Math.max(1, Math.ceil(matches.length / 12));
  const page = Math.min(requestedPage, pages);
  function filter(nextQuery: string, nextTopic: string) {
    setQuery(nextQuery);
    setTopic(nextTopic);
    setPage(1);
    window.history.replaceState(null, '', resultsUrl(nextQuery, nextTopic));
  }
  return (
    <section className="jn-library" aria-labelledby="jn-library">
      <div className="jn-controls"><h2 id="jn-library">Article index</h2>
        <form className="jn-inputs" action="/blog" method="get" role="search" onSubmit={e => e.preventDefault()}>
          <label><span className="jn-sr">Search articles</span><input name="q" type="search" maxLength={200} placeholder="Search by keyword" value={query} autoComplete="off" onChange={e => filter(e.target.value, topic)}/></label>
          <label><span className="jn-sr">Filter by topic</span><select name="topic" value={topic} onChange={e => filter(query, e.target.value)}>
            <option value="">All topics</option>{topics.map(item => <option key={item}>{item}</option>)}
          </select></label><noscript><button type="submit">Find notes</button></noscript>
        </form>
      </div>
      <div>{matches.length ? matches.slice((page - 1) * 12, page * 12).map(post => <ArticleRow key={post.slug} post={post}/>) :
        <div className="jn-empty"><h3>No matching articles</h3><p>Try fewer keywords or <Link href="/blog" onClick={e => {e.preventDefault(); filter('', '');}}>clear the filters</Link>.</p></div>}
      </div>
      <span className="jn-sr" aria-live="polite">{matches.length} {matches.length === 1 ? 'article' : 'articles'}</span>
      {pages > 1 && <nav className="jn-pagination" aria-label="Article pages">
        {page > 1 && <Link href={resultsUrl(query, topic, page - 1)}>Previous</Link>}<span>Page {page} of {pages}</span>
        {page < pages && <Link href={resultsUrl(query, topic, page + 1)}>Next</Link>}
      </nav>}
    </section>
  );
}
