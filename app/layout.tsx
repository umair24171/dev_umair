import { getAllPosts } from '@/lib/posts';
import sitemap from './sitemap';
import type { Metadata } from 'next';
import SiteHeader from './components/SiteHeader';
import SiteFooter from './components/SiteFooter';
import Analytics from './components/Analytics';
import './globals.css';
import './storefront.css';
import PublicChrome from './components/PublicChrome';
export const metadata: Metadata = {
  metadataBase: new URL('https://www.buildzn.com'),
  title: { default: 'BuildZn | AI Tools & Automation for Small Teams', template: '%s | BuildZn' },
  description: 'Free AI and automation tools, offline downloads and practical guides for CRM imports, invoices and lead tracking.',
  authors: [{ name: 'Umair Bilal', url: 'https://www.buildzn.com/about' }],
  creator: 'Umair Bilal',
  openGraph: { type: 'website', locale: 'en_US', siteName: 'BuildZn', title: 'BuildZn | AI Tools & Automation for Small Teams', description: 'Try free tools and offline downloads for CRM imports, invoice batches and lead tracking.', images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'BuildZn: AI products and automation' }] },
  twitter: { card: 'summary_large_image', title: 'BuildZn | AI Tools & Automation for Small Teams', description: 'AI products and automation with Umair Bilal.', images: ['/opengraph-image'] },
  robots: { index: true, follow: true },
  verification: { google: 'DxcZGz0CMVtxATKxT5aQgk2uyzSkSqBXDcKhbV7lu6U' },
};
const schema = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'Organization', '@id': 'https://www.buildzn.com/#organization', name: 'BuildZn', url: 'https://www.buildzn.com', logo: 'https://www.buildzn.com/logo.svg', founder: { '@id': 'https://www.buildzn.com/#person' } },
  { '@type': 'Person', '@id': 'https://www.buildzn.com/#person', name: 'Umair Bilal', jobTitle: 'AI product and automation developer', sameAs: ['https://www.linkedin.com/in/umair-bilal-/', 'https://github.com/umair24171'], url: 'https://www.buildzn.com/about', worksFor: { '@id': 'https://www.buildzn.com/#organization' }, knowsAbout: ['AI product development', 'AI agents', 'Business automation', 'API integrations', 'Workflow evaluation'] },
  { '@type': 'WebSite', '@id': 'https://www.buildzn.com/#website', name: 'BuildZn', url: 'https://www.buildzn.com', publisher: { '@id': 'https://www.buildzn.com/#organization' } },
] };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  const guides = getAllPosts().map(post => ({
    name: post.title, href: '/blog/' + post.slug, keywords: post.tags.join(' '),
  }));
  const publicPaths = sitemap().map(({ url }) => new URL(url).pathname);
  return <html lang="en">
    <head>
      <meta name="theme-color" content="#ffffff" />
      <link rel="icon" href="/logo-icon.svg?v=3" type="image/svg+xml" />
      <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
      <link rel="preload" as="font" href="/flight/geist.woff2" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" as="font" href="/flight/serif.woff2" type="font/woff2" crossOrigin="anonymous" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    </head>
    <body>
      <a className="skip" href="#main-content">Skip to content</a>
      <PublicChrome
        header={<SiteHeader key="header" guides={guides}/>}
        footer={<SiteFooter key="footer"/>}
        analytics={<Analytics key="analytics" publicPaths={publicPaths}/>}
      >
        {children}
      </PublicChrome>
    </body>
  </html>;
}
