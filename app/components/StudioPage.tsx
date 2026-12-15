import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import './StudioPage.css';

export function StudioPage({ children }: { children: ReactNode }) {
  return <main id="main-content" className="studio-page"><div className="wrap st-wrap">{children}</div></main>;
}

export function StudioIntro({ label, title, summary, children }: {
  label: string;
  title: ReactNode;
  summary: string;
  children?: ReactNode;
}) {
  return <header className="st-intro">
    <p className="kicker">{label}</p>
    <h1>{title}</h1>
    <p className="st-lead">{summary}</p>
    {children}
  </header>;
}

export function StudioPhoto({ src, alt, title, caption }: {
  src: string;
  alt: string;
  title: string;
  caption: string;
}) {
  return <figure className="st-photo">
    <Image src={src} alt={alt} fill sizes="(max-width: 800px) 90vw, 34vw" priority />
    <figcaption><b>{title}</b><span>{caption}</span></figcaption>
  </figure>;
}

export function StudioCallout({ title, summary, href, action }: {
  title: string;
  summary: string;
  href: string;
  action: string;
}) {
  return <aside className="st-cta"><div><h2>{title}</h2><p>{summary}</p></div><Link className="btn" href={href}>{action}</Link></aside>;
}
