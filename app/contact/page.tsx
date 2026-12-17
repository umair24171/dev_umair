import type { Metadata } from 'next';
import { StudioPage } from '@/app/components/StudioPage';
import PageContext from '@/app/components/PageContext';
import ContactForm from '@/app/components/ContactForm';
import { services, site } from '@/lib/site';

const title = 'Contact BuildZn for tool support or custom work';
const description = 'Ask Umair about a BuildZn tool, license or download, or describe a workflow you’d like to build or repair.';
const url = site.url + '/contact';
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: {
    title: title + ' | BuildZn', description, url, type: 'website',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'BuildZn tools and automations' }],
  },
  twitter: { card: 'summary_large_image', title: title + ' | BuildZn', description, images: ['/opengraph-image'] },
};

export default async function Contact({ searchParams }: { searchParams: Promise<{ service?: string | string[]; offer?: string | string[] }> }) {
  const { service, offer } = await searchParams;
  const selected = services.find(item => item.slug === service);
  const metaLeadAudit = selected?.slug === 'automation-repair' && offer === 'meta-lead-audit';
  return <StudioPage>
    <PageContext path="/contact" name="Contact" type="ContactPage"/>
    <ContactForm key={metaLeadAudit ? 'meta-lead-audit' : selected?.slug || 'general'} initialProjectType={selected?.name} metaLeadAudit={metaLeadAudit} standalone/>
  </StudioPage>;
}
