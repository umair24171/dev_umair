import type { Metadata } from 'next';
import SiteHeader from './components/SiteHeader';
import SiteFooter from './components/SiteFooter';
import Analytics from './components/Analytics';
import './globals.css';
import PublicChrome from './components/PublicChrome';
export const metadata: Metadata = {
  metadataBase: new URL('https://www.buildzn.com'),
  title: { default: 'BuildZn: AI Product & Automation Studio', template: '%s | BuildZn' },
  description: 'BuildZn builds, launches and maintains AI products, MVPs, agents and automations for founders and growing teams.',
  authors: [{ name: 'Umair Bilal', url: 'https://www.buildzn.com/about' }],
  creator: 'Umair Bilal',
  openGraph: { type: 'website', locale: 'en_US', siteName: 'BuildZn', title: 'BuildZn: AI Product & Automation Studio', description: 'Work directly with Umair Bilal on an AI product, a first release or ongoing support.', images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'BuildZn: AI products and automation' }] },
  twitter: { card: 'summary_large_image', title: 'BuildZn: AI Product & Automation Studio', description: 'AI products and automation with Umair Bilal.', images: ['/opengraph-image'] },
  robots: { index: true, follow: true },
  verification: { google: 'DxcZGz0CMVtxATKxT5aQgk2uyzSkSqBXDcKhbV7lu6U' },
};
const schema = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'Organization', '@id': 'https://www.buildzn.com/#organization', name: 'BuildZn', url: 'https://www.buildzn.com', logo: 'https://www.buildzn.com/logo.svg', founder: { '@id': 'https://www.buildzn.com/#person' } },
  { '@type': 'Person', '@id': 'https://www.buildzn.com/#person', name: 'Umair Bilal', jobTitle: 'AI product and automation developer', sameAs: ['https://www.linkedin.com/in/umair-bilal-/', 'https://github.com/umair24171'], url: 'https://www.buildzn.com/about', worksFor: { '@id': 'https://www.buildzn.com/#organization' }, knowsAbout: ['AI product development', 'AI agents', 'Business automation', 'API integrations', 'Workflow evaluation'] },
  { '@type': 'WebSite', '@id': 'https://www.buildzn.com/#website', name: 'BuildZn', url: 'https://www.buildzn.com', publisher: { '@id': 'https://www.buildzn.com/#organization' } },
] };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en">
    <head>
      <meta name="theme-color" content="#deeeff" />
      <link rel="icon" href="/logo-icon.svg?v=3" type="image/svg+xml" />
      <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
      <link rel="preload" as="font" href="/flight/geist.woff2" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" as="font" href="/flight/serif.woff2" type="font/woff2" crossOrigin="anonymous" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    </head>
    <body>
      <a className="skip" href="#main-content">Skip to content</a>
      <PublicChrome header={<SiteHeader />} footer={<SiteFooter />} analytics={<Analytics />}>
        {children}
      </PublicChrome>
    </body>
  </html>;
}
