import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Save } from '@/app/components/StoreControls';
import { products } from '@/lib/products';
import { getPostBySlug } from '@/lib/posts';
import { site } from '@/lib/site';
import PageContext from '@/app/components/PageContext';
import { checkoutConfig } from '@/lib/store/checkout';
import Checkout from '../Checkout';
import OrderRequest from '../OrderRequest';
import SampleReport from '../SampleReport';
import styles from '../products.module.css';

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return products.map(({ slug }) => ({ slug }));
}
async function resolveProduct({ params }: Props) {
  const { slug } = await params;
  const product = products.find(item => item.slug === slug);
  if (!product) notFound();
  return product;
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug, name, summary } = await resolveProduct(props);
  const url = site.url + '/products/' + slug;
  const title = name + ' for CSV files';
  const images = ['/products/' + slug + '-screen.png'];
  return {
    title, description: summary, alternates: { canonical: url },
    openGraph: { title, description: summary, url, images },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
export default async function ProductPage(props: Props) {
  const product = await resolveProduct(props);
  const { slug, name, price, summary, category, details, limit, articles, rows, columns, samples } = product;
  const url = site.url + '/products/' + slug;
  const art = slug === 'crm-import-preflight' ? 'contacts' : 'invoice';
  const picture = '/products/' + slug + '-screen.png';
  const mode = checkoutConfig()?.mode;
  const schema = {
    '@context': 'https://schema.org', '@type': 'Product', '@id': url + '#product',
    name, description: summary, url, image: site.url + picture, category,
    brand: { '@type': 'Brand', name: 'BuildZn' },
    offers: {
      '@type': 'Offer', url: url + '#order', price, priceCurrency: 'USD',
      seller: mode ? { '@type': 'Organization', name: 'Paddle', url: 'https://www.paddle.com' } : { '@id': site.url + '/#organization' },
      description: mode ? 'One-time license for one business. Download the ZIP here after payment confirmation.' : 'One-time license for one business. Request payment instructions by email. Digital delivery after payment.',
    },
  };
  const guides = articles.map(getPostBySlug).filter(post => post !== null);
  const lastSpace = name.lastIndexOf(' ');
  return <main id="main-content" className={'wrap ' + styles.store}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}/>
    <PageContext path={'/products/' + slug} name={name} parent={{ name: 'Products', path: '/products' }}/>
    <header className={styles.hero}>
      <div>
        <p className="kicker">{category} · Offline CSV tool</p>
        <h1>{name.slice(0, lastSpace)} <em>{name.slice(lastSpace + 1)}</em></h1>
        <p className={styles.lead}>{summary}</p>
        <div className={styles.actions}>
          <a href="#order" className="btn">{mode ? 'Buy now' : 'Request license'} · ${price}</a>
          <a href="#sample-report" className="btn secondary">See sample report</a>
        </div>
        <p className={styles.terms}>USD · Pay once for one business · {mode ? 'Download after payment' : 'Delivery by email'}</p>
      </div>
      <div className={styles.illustration + ' art-' + art}>
        <Image src={'/shop/' + art + '.svg'} alt="" width={400} height={216} unoptimized loading="eager"/>
        <Save art={art} name={name}/>
      </div>
    </header>
    <div id="sample"><SampleReport columns={columns} samples={samples} rows={rows} /></div>
    <section className={styles.explainer}>
      <div className={styles.guide}>
        <p className="kicker">Inside the download</p>
        <h2>How it <em>works.</em></h2>
        {details.map(([step, description]) => <div key={step}><h3>{step}</h3><p>{description}</p></div>)}
      </div>
      <a href={'/products/' + slug + '-screen.png'} className={styles.screen} target="_blank" rel="noopener noreferrer">
        <Image src={'/products/' + slug + '-screen.png'} alt={name + ' showing the sample results in the offline tool'} width={1440} height={950} sizes="(max-width: 860px) 92vw, 48vw"/>
        <span>Open full-size screenshot ↗</span>
      </a>
    </section>
    <div className={styles.notes}>
      <h2>Before you order</h2>
      <p>One license covers internal use by one business. <Link className="text-link" href="/product-terms">License terms</Link> · <Link className="text-link" href="/refunds">Refunds</Link></p>
      <p>Unzip the folder and open the HTML file in a current desktop browser. The guide and sample data are included. Your files stay on your device.</p>
      <p>{slug === 'invoice-batch-checker' ? 'UTF-8 CSV or TSV, up to 5 MB and 10,000 invoices.' : 'Two UTF-8 comma-separated CSVs, up to 5 MiB and 10,000 records each.'} {limit}</p>
    </div>
    {mode ? <Checkout key={slug} mode={mode} slug={slug} name={name} price={price} />
      : <OrderRequest slug={slug} name={name} price={price} />}
    {guides.length > 0 && <section className={styles.guides}><h2>Related guides</h2>
      {slug === 'crm-import-preflight' && <Link href="/tools/csv-column-mapper">Map your CSV headers for free <span aria-hidden="true">↗</span></Link>}
      {guides.map(post => <Link key={post.slug} href={'/blog/' + post.slug}>{post.title} <span aria-hidden="true">↗</span></Link>)}
    </section>}
  </main>;
}
