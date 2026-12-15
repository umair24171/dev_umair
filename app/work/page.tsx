import PageContext from '@/app/components/PageContext';
import Link from 'next/link';
import type { Metadata } from 'next';
import { projects } from '@/lib/site';
import ProjectCard from '../components/ProjectCard';
import Image from 'next/image';
import { agentProjects, agentProjectPath } from '@/lib/agent-portfolio';
export const metadata: Metadata = { title: 'Work: AI systems and automation', description: 'Explore browser workflows built by BuildZn and evidence-backed technical case studies: agent operations, content systems, media workflows and the studio platform.', alternates: { canonical: 'https://www.buildzn.com/work' }, openGraph: { title: 'Work and technical evidence | BuildZn', description: 'Inspect working browser workflows, public-source walkthroughs and recorded agent runs.', url: 'https://www.buildzn.com/work', images: ['/work/opengraph-image'] }, twitter: { card: 'summary_large_image', title: 'Work and technical evidence | BuildZn', description: 'Inspect working browser workflows, public-source walkthroughs and recorded agent runs.', images: ['/work/opengraph-image'] } };

const filters = [
  ['all', 'All work'],
  ['demo', 'Browser workflows'],
  ['build', 'Source walkthroughs'],
  ['agent', 'Database agents'],
] as const;

export default async function Work({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const filter = filters.find(([key]) => key === type)?.[0] ?? 'all';
  return <main id="main-content" className="work-page">
    <PageContext path="/work" name="Work" type="CollectionPage"/>
    <div className="wrap work-content">
      <header className="work-page-head">
        <p className="kicker">Work</p><h1>Inside the <em>workflows.</em></h1>
        <p>Try three systems with sample data, then explore the source and engineering decisions behind nine more builds.</p>
      </header>
      <nav className="work-tabs" aria-label="Filter work">
        {filters.map(([key, title]) => <Link key={key} href={key === 'all' ? '/work' : `/work?type=${key}`} aria-current={filter === key ? 'page' : undefined}>{title}</Link>)}
      </nav>
      {(['demo', 'build'] as const).filter(kind => filter === 'all' || filter === kind).map(kind =>
        <section key={kind} className="work-group" aria-labelledby={`group-${kind}`}>
          <div className="work-group-head"><h2 id={`group-${kind}`}>{kind === 'demo' ? 'Browser workflows' : 'Source walkthroughs'}</h2></div>
          <div className={kind === 'demo' ? 'work-sample-grid' : 'work-rows'}>
            {projects.filter(p => p.kind === kind).map(project => <ProjectCard key={project.slug} project={project}/>)}
          </div>
        </section>
      )}
      {(filter === 'all' || filter === 'agent') && <section className="work-group" aria-label="Agents with database workflows.">
        <div className="work-group-head"><h2 id="agent-projects-title">Database agents</h2></div>
        <p className="work-group-intro">Four command line projects with public source, PostgreSQL tests and recorded Docker runs.</p>
        <div className="work-rows">{agentProjects.map(p =>
          <article key={p.slug} className="work-agent-row agent-portfolio-card">
            <Image src={p.image.src} alt={p.image.alt} width={p.image.width} height={p.image.height} sizes="110px"/>
            <div><p className="work-kind">PostgreSQL · recorded run</p><h3><Link href={agentProjectPath(p.slug)}>{p.name}</Link></h3></div>
            <p>{p.summary}</p>
          </article>
        )}</div>
      </section>}
      <nav className="work-related" aria-label="More about the work"><Link href="/evidence">How to read the evidence</Link><Link href="/blog/ai-workflow-scope-human-review">Human review boundaries</Link><Link href="/contact">Discuss your workflow</Link></nav>
    </div>
  </main>;
}
