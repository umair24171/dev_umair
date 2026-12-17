import Image from 'next/image';
import Link from 'next/link';
import ArticleIndex from './ArticleIndex';
import { ArticleMeta } from './ArticleRow';
import { getPublishedPosts } from '@/lib/posts';
import { site } from '@/lib/site';
import { articleSearchText } from '@/lib/markdown';
import type { Metadata } from 'next';
export const metadata: Metadata = {
  "title": "Practical guides to CRM imports, invoices and automation",
  "description": "Fix CSV import problems, check duplicate invoices and trace missing leads with worked examples and free browser tools.",
  "openGraph": {
    "title": "Practical guides to CRM imports, invoices and automation | BuildZn",
    "description": "Fix CSV import problems, check duplicate invoices and trace missing leads with worked examples and free browser tools.",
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
    "title": "Practical guides to CRM imports, invoices and automation | BuildZn",
    "description": "Fix CSV import problems, check duplicate invoices and trace missing leads with worked examples and free browser tools.",
    "images": [
      "/opengraph-image"
    ]
  }
};

export default async function Blog({ searchParams }: { searchParams: Promise<{ q?: string; topic?: string; page?: string }> }) {
  const params = await searchParams;
  const posts = getPublishedPosts().map(({ content, ...post }) => ({
    ...post, bodyText: articleSearchText(content),
  }));
  const feature = posts.find(post => post.slug === 'hubspot-import-multiple-email-addresses') || posts[0];

  return <main id="main-content" className="wrap jn-index">
    <header className="jn-intro">
      <h1>Practical guides</h1><p>Step-by-step help for CRM imports, invoice checks and lead delivery.</p>
    </header>
    {feature && <article className="jn-feature">
      <div className="jn-feature-copy"><ArticleMeta post={feature}/>
        <h2><Link href={`/blog/${feature.slug}`}>{feature.title}</Link></h2>
        <p>{feature.excerpt}</p><span className="jn-read" aria-hidden="true">Read the guide</span>
      </div>
      <div className="jn-feature-art art-mapper"><Image src="/shop/mapper.svg" width={400} height={216} unoptimized
        sizes="(max-width: 760px) 88vw, 42vw" alt=""/></div>
    </article>}
    <ArticleIndex key={JSON.stringify([params.q, params.topic, params.page])} posts={posts} blogUrl={site.url + '/blog'}/>
  </main>;
}
