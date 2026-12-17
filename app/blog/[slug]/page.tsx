import { catalog } from '@/lib/catalog';
import PageContext from '@/app/components/PageContext';
import { Suspense } from 'react';
import ArticleHighlights from './ArticleHighlights';
import Link from 'next/link';
import ArticleRow, { ArticleMeta } from '../ArticleRow';
import { getPostBySlug, getAllPosts, getRelatedPosts } from '@/lib/posts';
import { renderMarkdown } from '@/lib/markdown';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
export function generateStaticParams() { return getAllPosts().map(({slug}) => ({slug})); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata> {
  const {slug}=await params; const post=getPostBySlug(slug); if(!post) return {robots:{index:false,follow:false}};
  const url=`https://www.buildzn.com/blog/${slug}`;
  return {title:post.title,description:post.excerpt,alternates:{canonical:url},openGraph:{title:post.title,description:post.excerpt,url,type:'article',publishedTime:post.date,modifiedTime:post.updated||post.date,authors:['Umair Bilal'],images:[{url:`${url}/opengraph-image`,width:1200,height:630,alt:post.title}]},twitter:{card:'summary_large_image',title:post.title,description:post.excerpt,images:[`${url}/opengraph-image`]}};
}

export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();
  const recommendation: Record<string, string> = {
    'check-csv-before-hubspot-import': 'mapper', 'hubspot-import-blank-column-header': 'mapper',
    'hubspot-import-multiple-email-addresses': 'mapper', 'crm-record-id-email-conflict': 'contacts',
    'find-duplicate-invoices-in-excel': 'invoice', 'invoice-total-does-not-match-csv': 'invoice',
    'meta-leads-not-showing-in-google-sheets': 'leads', 'meta-leads-not-showing-in-crm': 'leads',
    'n8n-success-missing-lead': 'form', 'n8n-webhook-not-working': 'form',
  };
  const tool = catalog.find(item => item.art === recommendation[slug]);
  const related = getRelatedPosts(slug, post.tags, 2);
  const url = `https://www.buildzn.com/blog/${slug}`;
  const schema = {
    '@context': 'https://schema.org', '@type': 'Article', headline: post.title,
    description: post.excerpt, datePublished: post.date, dateModified: post.updated || post.date,
    url, author: { '@id': 'https://www.buildzn.com/#person' },
    publisher: { '@id': 'https://www.buildzn.com/#organization' },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url }, image: `${url}/opengraph-image`,
  };
  const headings: { id: string; title: string }[] = [];
  const html = renderMarkdown(post.content).replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inline: string) => {
    const id = `jn-section-${headings.length}`;
    headings.push({ id, title: inline.replace(/<[^>]+>/g, '') });
    return `<h2 tabindex="-1" id="${id}">${inline}</h2>`;
  });
  const date = (value: string) => new Date(value).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });

  return <main id="main-content" className="wrap jn-reader">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}/>
    <article>
      <Suspense fallback={null}><ArticleHighlights/></Suspense>
      <header className="jn-reader-head">
        <div className="jn-context"><PageContext path={`/blog/${slug}`} name={post.title} parent={{ name: 'Guides', path: '/blog' }}/></div>
        <ArticleMeta post={post}/><h1>{post.title}</h1><p className="jn-deck">{post.excerpt}</p>
        <div className="jn-byline"><Link href="/about">Umair Bilal</Link><i aria-hidden="true"/>
          <time dateTime={post.date}>{date(post.date)}</time>
          {post.updated && <span>Updated <time dateTime={post.updated}>{date(post.updated)}</time></span>}
        </div>
      </header>
      <div className="jn-reading-layout">
        {headings.length > 0 && <aside aria-label="Contents"><h2>In this article</h2>
          {headings.map(heading => <a key={heading.id} href={`#${heading.id}`} dangerouslySetInnerHTML={{ __html: heading.title }}/>)}
          {tool && <Link className="read-try" href={tool.href + (tool.price ? '#sample-report' : '')}>
            {tool.price ? 'Try the sample' : 'Free tool'}<strong>{tool.name} →</strong>
          </Link>}
        </aside>}
        <div className="jn-body" dangerouslySetInnerHTML={{ __html: html }}/>
      </div>
    </article>
    {tool && <section className={'article-tool art-' + tool.art}>
      <div><h2>{tool.name}</h2><p>{tool.text}</p></div>
      <Link className="btn" href={tool.href + (tool.price ? '#sample-report' : '')}>{tool.price ? 'Try the sample report' : 'Open free tool'} →</Link>
    </section>}
    {related.length > 0 && <section className="jn-library" aria-labelledby="jn-related">
      <h2 id="jn-related">Related notes</h2>{related.map(item => <ArticleRow key={item.slug} post={item}/>)}
    </section>}
  </main>;
}
