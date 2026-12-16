import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getAllPosts } from '@/lib/posts';
import ServiceStages from './components/ServiceStages';
import HomeHero from './components/HomeHero';
import TrackedLink from './components/TrackedLink';

export const metadata: Metadata = {
  title: 'BuildZn: AI Product Development & Automation Studio',
  description: 'Build, launch and maintain custom AI products, MVPs and business automations. Work directly with Umair Bilal on a new idea or get an existing app back on track.',
  alternates: { canonical: 'https://www.buildzn.com' },
  openGraph: { title: 'BuildZn: AI Product & Automation Studio', description: 'Build, launch and maintain AI products and automations with Umair Bilal.', url: 'https://www.buildzn.com' },
};

const featured = [
  ['ai-workflow-scope-human-review', 'AI agents'],
  ['automation-operating-costs', 'Pricing'],
  ['n8n-webhook-not-working', 'Troubleshooting'],
];

export default function Home() {
  const posts = getAllPosts();
  return <main id="main-content">
    <HomeHero><ServiceStages /></HomeHero>
    <section className="founder" id="contact">
      <div className="wrap founder-in">
        <figure>
          <Image src="/umair-bilal.webp" width={960} height={960} alt="Umair Bilal, founder and developer at BuildZn"
            sizes="(max-width:580px) 92vw, 40vw" />
        </figure>
        <div>
          <p className="kicker">Behind BuildZn</p>
          <h2>Work directly with <em>Umair.</em></h2>
          <p>I’m Umair Bilal, the developer behind BuildZn. I’ll work with you from the first sketch to the live release. You’ll see working versions along the way and get the source code, deployment notes and a walkthrough. I can stay on for monthly support.</p>
          <div className="founder-actions">
            <TrackedLink className="btn" href="/contact" location="founder">Discuss a project</TrackedLink>
            <Link className="text-link" href="/pricing">How pricing works</Link>
          </div>
        </div>
      </div>
    </section>
    <section className="wrap reading">
      <div className="headline">
        <h2>Studio <em>insights.</em></h2>
        <Link href="/blog" className="text-link">All articles</Link>
      </div>
      {featured.map(([slug, group]) => {
        const post = posts.find(article => article.slug === slug);
        return post && <Link key={slug} className="reading-row" href={'/blog/' + slug}>
          <span>{group}</span><h3>{post.title}</h3>
        </Link>;
      })}
    </section>
  </main>;
}
