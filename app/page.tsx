import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getAllPosts } from '@/lib/posts';
import HomeHero from './components/HomeHero';
import TrackedLink from './components/TrackedLink';

export const metadata: Metadata = {
  title: 'BuildZn: AI Agents & Business Automation',
  description: 'AI agents and automation for service businesses and small operations teams. Capture inquiries, prepare support replies, process documents and connect business tools.',
  alternates: { canonical: 'https://www.buildzn.com' },
  openGraph: { title: 'BuildZn: Automate repetitive business work', description: 'AI agents, workflow automation, API integrations and repair. Work directly with Umair Bilal.', url: 'https://www.buildzn.com' },
};

const featured = [
  ['ai-workflow-scope-human-review', 'AI agents'],
  ['automation-operating-costs', 'Pricing'],
  ['n8n-webhook-not-working', 'Troubleshooting'],
];

export default function Home() {
  const posts = getAllPosts();
  return <main id="main-content">
    <HomeHero />
    <section className="founder" id="contact">
      <div className="wrap founder-in">
        <figure>
          <Image src="/umair-bilal.webp" width={960} height={960} alt="Umair Bilal, founder and developer at BuildZn"
            sizes="(max-width:580px) 92vw, 40vw" />
        </figure>
        <div>
          <p className="kicker">Behind BuildZn</p>
          <h2>Work directly with <em>Umair.</em></h2>
          <p>I’m Umair Bilal, the developer behind BuildZn. Show me a task your team repeats. I’ll map the steps, build a working version and test it with you, including the cases that need a person’s judgment.</p>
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
