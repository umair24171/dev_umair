import Link from 'next/link';
import type { PostMeta } from '@/lib/posts';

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

export default function ArticleRow({ post }: { post: PostMeta }) {
  return (
    <article className="jn-row">
      <div className="jn-row-meta"><span className="jn-topic">{articleTopic(post)}</span><small>{post.readTime}</small></div>
      <div><h3><Link href={`/blog/${post.slug}`}>{post.title}</Link></h3><p>{post.excerpt}</p></div>
      <span className="jn-arrow" aria-hidden="true">↗</span>
    </article>
  );
}
