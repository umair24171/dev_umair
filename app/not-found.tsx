import Link from 'next/link';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Page not found', robots: { index: false, follow: false } };
export default function NotFound() { return <main id="main-content" className="shell page-hero" style={{minHeight:'60vh'}}><h1>This page isn’t available.</h1><p className="section-copy">The address may have changed, or the content may be under review. Browse tools and guides to find what you need.</p><div className="hero-actions"><Link href="/products" className="button">Browse products</Link><Link href="/blog" className="button button-secondary">Read guides</Link></div></main>; }
