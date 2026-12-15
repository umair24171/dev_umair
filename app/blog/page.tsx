import Image from 'next/image';
import Link from 'next/link';
import ArticleIndex from './ArticleIndex';
import { ArticleMeta } from './ArticleRow';
import { getAllPosts } from '@/lib/posts';
import type { Metadata } from 'next';
export const metadata: Metadata = {
  "title": "Insights: Business automation",
  "description": "Practical fixes and implementation notes for webhooks, AI agents, document workflows and content systems. Sources, verification steps and clear boundaries.",
  "alternates": {
    "canonical": "https://www.buildzn.com/blog"
  },
  "openGraph": {
    "title": "Insights: Business automation | BuildZn",
    "description": "Practical fixes and implementation notes for webhooks, AI agents, document workflows and content systems. Sources, verification steps and clear boundaries.",
    "url": "https://www.buildzn.com/blog",
    "type": "website",
    "images": [
      {
        "url": "/opengraph-image",
        "width": 1200,
        "height": 630,
        "alt": "BuildZn: AI agents and business automation"
      }
    ]
  },
  "twitter": {
    "card": "summary_large_image",
    "title": "Insights: Business automation | BuildZn",
    "description": "Practical fixes and implementation notes for webhooks, AI agents, document workflows and content systems. Sources, verification steps and clear boundaries.",
    "images": [
      "/opengraph-image"
    ]
  }
};

export default async function Blog({ searchParams }: { searchParams: Promise<{ q?: string; topic?: string; page?: string }> }) {
  const params = await searchParams;
  const query = typeof params.q === 'string' ? params.q.slice(0, 200).trim() : '';
  const topic = typeof params.topic === 'string' ? params.topic : '';
  const page = Math.max(1, Number.parseInt(params.page || '1', 10) || 1);
  const posts = getAllPosts();
  const feature = posts.find(post => post.slug === 'ai-workflow-scope-human-review') || posts[0];

  return <main id="main-content" className="wrap jn-index">
    <header className="jn-intro"><p className="kicker">BuildZn Insights</p>
      <h1>Field <em>notes.</em></h1><p>Practical notes on the tools, trade-offs and decisions behind business automation.</p>
    </header>
    {feature && <article className="jn-feature">
      <div className="jn-feature-copy"><ArticleMeta post={feature}/>
        <h2><Link href={`/blog/${feature.slug}`}>{feature.title}</Link></h2>
        <p>{feature.excerpt}</p><span className="jn-read" aria-hidden="true">Read the field note</span>
      </div>
      <div className="jn-feature-art"><Image src="/home-studio/workflow-planning.webp" width={900} height={600}
        sizes="(max-width: 760px) 88vw, 42vw" alt="A hand drawing a workflow from field checks to a draft reply and human review on a glass board"/></div>
    </article>}
    <ArticleIndex key={JSON.stringify([query, topic, page])} posts={posts} initialQuery={query} initialTopic={topic} initialPage={page}/>
  </main>;
}
