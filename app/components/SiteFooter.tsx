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
          <p>AI product and automation studio<br /> by Umair Bilal.</p>
        </div>
        <div>
          <b>Studio</b>
          <Link href="/services">Services</Link>
          <Link href="/services/ai-product-development">AI products</Link>
          <Link href="/services/maintenance-support">Ongoing support</Link>
          <Link href="/work">Work</Link>
          <Link href="/products">Products</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/about">About</Link>
        </div>
        <div>
          <b>Resources</b>
          <Link href="/blog">Insights</Link>
          <Link href="/tools/form-delivery-check">Form Delivery Check</Link>
          <Link href="/samples">Sample documents</Link>
          <Link href="/evidence">Project evidence</Link>
        </div>
        <div>
          <b>Get in touch</b>
          <Link href="/contact">Discuss a project</Link>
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
