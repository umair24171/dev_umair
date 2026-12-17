import Link from 'next/link';
import { site } from '@/lib/site';
import { PrivacySettings } from './Analytics';
import Logo from './Logo';

export default function SiteFooter() {
  return <footer className="site-footer">
    <div className="wrap">
      <div className="foot-in">
        <div className="brand-summary">
          <Link href="/" aria-label="BuildZn home"><Logo /></Link>
          <p>AI tools and automations<br /> by Umair Bilal.</p>
        </div>
        <div>
          <b>Store</b>
          <Link href="/products">All products</Link>
          <Link href="/tools">Free tools</Link>
          <Link href="/blog">Guides</Link>
          <Link href="/about">About BuildZn</Link>
        </div>
        <div>
          <b>Custom work</b>
          <Link href="/services">Services</Link>
          <Link href="/work">Portfolio</Link>
          <Link href="/pricing">Service pricing</Link>
          <Link href="/samples">Sample documents</Link>
          <Link href="/evidence">Project evidence</Link>
        </div>
        <div>
          <b>Get in touch</b>
          <Link href="/contact">Contact Umair</Link>
          <a href={site.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href={site.github} target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </div>
      <div className="foot-small">
        <span>© {new Date().getFullYear()} BuildZn</span>
        <Link href="/privacy">Privacy</Link>
        <Link href="/product-terms">Product terms</Link>
        <Link href="/refunds">Refunds</Link>
        <Link href="/security">Security</Link>
        <PrivacySettings />
      </div>
    </div>
  </footer>;
}
