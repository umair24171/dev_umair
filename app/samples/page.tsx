import type { Metadata } from 'next';
import Link from 'next/link';
import { StudioPage, StudioIntro, StudioCallout } from '@/app/components/StudioPage';
import { site } from '@/lib/site';

const title = 'Inquiry pilot sample documents';
const description = 'Read a sample scope and acceptance document and operating notes for a focused inquiry workflow pilot.';
export const metadata: Metadata = {
  title, description, alternates: { canonical: site.url + '/samples' },
  openGraph: { title, description, url: site.url + '/samples', images: [{ url: '/samples/opengraph-image', width: 1200, height: 630, alt: 'BuildZn inquiry pilot documents' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/samples/opengraph-image'] },
};
const documents = [
  { slug: 'inquiry-pilot-scope', title: 'Scope and acceptance', summary: 'Inputs, field ownership, approval points, deliverables and the checks used to accept the pilot.' },
  { slug: 'inquiry-pilot-operating-notes', title: 'Operating notes', summary: 'Daily checks, run history, recovery and the responsibilities of the operator who owns the workflow.' },
];

export default function Samples() {
  return <StudioPage>
    <StudioIntro label="Sample documents" title="Inside an inquiry pilot." summary="See how a pilot is scoped, tested and handed over to the person who runs it."/>
    <section aria-label="Sample documents" className="st-offerings st-documents">
      {documents.map(doc => <article key={doc.slug} className="st-doc-row"><Link href={`/samples/${doc.slug}`} className="st-offering"><div><h2>{doc.title}</h2><p>{doc.summary}</p></div></Link><a className="st-textlink" href={`/samples/${doc.slug}.pdf`} download>Download {doc.title.toLowerCase()} PDF</a></article>)}
    </section>
    <StudioCallout title="Scope your own pilot." summary="Start with a single intake source, destination and human reviewer." href="/pricing#inquiry-pilot" action="Pricing and scope"/>
    <p className="st-further"><Link className="st-textlink" href="/security">Check data handling before sharing a brief</Link></p>
  </StudioPage>;
}
