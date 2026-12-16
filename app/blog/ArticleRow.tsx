import Link from 'next/link';
import type { PostMeta } from '@/lib/posts';
import { highlight, matchesTerm, words } from './keywords';

const topics: Record<string, string> = {
  'ai-workflow-scope-human-review': 'AI agents',
  'agent-kill-boundary': 'AI agents',
  'n8n-webhook-not-working': 'Integrations',
  'automation-validation-before-export': 'Documents',
  'ai-blog-writer-duplicate-topics': 'Content',
  'automation-operating-costs': 'Planning',
};

export function articleTopic(post: PostMeta) {
  return topics[post.slug] || post.tags[0] || 'Automation';
}

export function ArticleMeta({ post }: { post: PostMeta }) {
  return <div className="jn-meta"><span>{articleTopic(post)}</span><i aria-hidden="true"/><span>{post.readTime}</span></div>;
}

export default function ArticleRow({ post, terms = [], query = '' }: { post: PostMeta; terms?: string[]; query?: string }) {
  const href = '/blog/' + post.slug + (terms.length ? '?' + new URLSearchParams({ q: query }) : '');
  const topic = articleTopic(post);
  // A keyword-only result otherwise has no visible explanation for the match.
  const hasMatch = (text: string) => {
    const tokens = words(text);
    return terms.some(term => matchesTerm(tokens, term));
  };
  const keyword = terms.length && !hasMatch([topic, post.title, post.excerpt].join(' '))
    ? [...post.keywords, ...post.tags, post.slug.replaceAll('-', ' ')].find(hasMatch)
    : undefined;
  return (
    <article className="jn-row">
      <div className="jn-row-meta"><span className="jn-topic">{highlight(topic, terms)}</span><small>{post.readTime}</small></div>
      <div>
        <h3><Link href={href} prefetch={terms.length ? false : undefined} aria-label={terms.length ? post.title : undefined}>{highlight(post.title, terms)}</Link></h3>
        <p>{highlight(post.excerpt, terms)}</p>
        {keyword && <small className="jn-keyword">Matches “{highlight(keyword, terms)}”</small>}
      </div>
      <span className="jn-arrow" aria-hidden="true">↗</span>
    </article>
  );
}
