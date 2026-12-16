'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { PostMeta } from '@/lib/posts';
import ArticleRow, { articleTopic } from './ArticleRow';
import { matchesTerm, words } from './keywords';

type SearchPost = PostMeta & { bodyText: string };
const pageSize = 12;

function indexArticle({ bodyText, ...post }: SearchPost) {
  const topic = articleTopic(post);
  const text = [post.title, post.excerpt, topic, ...post.tags].join(' ').toLowerCase();
  const metadata = words([text, post.slug, ...post.keywords].join(' '));
  const body = bodyText.split(' ').map(raw => ({ raw, tokens: words(raw) }));
  return { post, topic, text, metadata, body };
}

function searchArticles(index: ReturnType<typeof indexArticle>[], terms: string[], topic: string) {
  const direct: PostMeta[] = [];
  const passages: PostMeta[] = [];
  for (const entry of index) {
    const { post, text, metadata, body } = entry;
    const matchTopic = !topic || topic === entry.topic ||
      (topic === 'AI' && /\bai\b|agent|model/.test(text)) ||
      (topic === 'Automation' && /automation|workflow|integration/.test(text));
    if (!matchTopic) continue;
    const remaining = terms.filter(term => !matchesTerm(metadata, term));
    if (!remaining.length) {
      direct.push(post);
      continue;
    }
    const hits = remaining.map(term => body.findIndex(word => matchesTerm(word.tokens, term)));
    if (hits.includes(-1)) continue;
    const start = Math.max(0, Math.min(...hits) - 8);
    const end = start + 28;
    const passage = body.slice(start, end).map(word => word.raw).join(' ');
    const excerpt = (start ? '… ' : '') + passage + (end < body.length ? ' …' : '');
    passages.push({ ...post, excerpt });
  }
  return [...direct, ...passages];
}

function resultsUrl(query: string, topic: string, page = 1) {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (topic) params.set('topic', topic);
  if (page > 1) params.set('page', String(page));
  return params.size ? `/blog?${params}` : '/blog';
}

export default function ArticleIndex({ posts, blogUrl }: { posts: SearchPost[]; blogUrl: string }) {
  // Back can restore a cached route from before the visitor typed their search.
  // Initialize from the current URL, including changes made with replaceState.
  const params = useSearchParams();
  function param(name: string) {
    const values = params.getAll(name);
    return values.length === 1 ? values[0] : '';
  }
  const index = useMemo(() => posts.map(indexArticle), [posts]);
  const options = Array.from(new Set(index.map(entry => entry.topic))).sort();
  // Preserve older links to the two broad topic collections.
  const topics = [...new Set([...options, 'AI', 'Automation'])];
  const [query, setQuery] = useState(() => param('q').slice(0, 200).trim());
  const [topic, setTopic] = useState(() => topics.includes(param('topic')) ? param('topic') : '');
  const [requestedPage, setPage] = useState(() => {
    const value = param('page');
    return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Math.max(1, Number(value)) : 1;
  });
  const terms = [...new Set(words(query))];
  const matches = searchArticles(index, terms, topic);
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(requestedPage, pages);
  const canonical = page > 1 && !query.trim() && !topic ? `${blogUrl}?page=${page}` : blogUrl;
  function filter(nextQuery: string, nextTopic: string) {
    setQuery(nextQuery);
    setTopic(nextTopic);
    setPage(1);
    window.history.replaceState(null, '', resultsUrl(nextQuery, nextTopic));
  }
  return (
    <section className="jn-library" aria-labelledby="jn-library">
      {/* React hoists these into the head on the server and keeps them in sync with local filters. */}
      <link rel="canonical" href={canonical}/>
      <meta property="og:url" content={canonical}/>
      <div className="jn-controls"><h2 id="jn-library">Article index</h2>
        <form className="jn-inputs" action="/blog" method="get" role="search" onSubmit={e => e.preventDefault()}>
          <label><span className="jn-sr">Search articles</span><input name="q" type="search" maxLength={200} placeholder="Search by keyword" value={query} autoComplete="off" onChange={e => filter(e.target.value, topic)}/></label>
          <label><span className="jn-sr">Filter by topic</span><select name="topic" value={topic} onChange={e => filter(query, e.target.value)}>
            <option value="">All topics</option>{topics.map(item => <option key={item}>{item}</option>)}
          </select></label><noscript><button type="submit">Find notes</button></noscript>
        </form>
      </div>
      <div>{matches.length ? matches.slice((page - 1) * pageSize, page * pageSize).map(post => <ArticleRow key={post.slug} post={post} terms={terms} query={query.trim()}/>) :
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
