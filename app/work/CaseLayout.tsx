import Link from 'next/link';
import type { ReactNode } from 'react';

export function CaseHeader({ name, label, summary, stack }: {
  name: string;
  label: string;
  summary: string;
  stack: string[];
}) {
  return <header className="work-page-head">
    <Link className="work-back" href="/work">All work</Link>
    <p className="kicker">{label}</p>
    <h1>{name}<span aria-hidden="true">.</span></h1>
    <p>{summary}</p>
    <ul className="work-tags">{stack.map(item => <li key={item}>{item}</li>)}</ul>
  </header>;
}

export function CaseSection({ title, children, id, className = '' }: {
  title: string;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return <section className={'case-section ' + className} id={id}>
    <h2>{title}</h2><div className="work-section-body">{children}</div>
  </section>;
}

export function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} className="work-reference" target="_blank" rel="noopener noreferrer">{children}</a>;
}
