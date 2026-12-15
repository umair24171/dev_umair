import type { Metadata } from 'next';
import Link from 'next/link';
import { StudioIntro, StudioPage } from '@/app/components/StudioPage';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Product terms and license',
  description: 'How the single-business license, offline files, checkout and download access work for BuildZn products.',
  alternates: { canonical: site.url + '/product-terms' },
};

export default function Terms() {
  return <StudioPage>
    <StudioIntro label="BuildZn products" title="Product terms." summary="These terms cover Invoice Batch Checker and CRM Import Preflight, the two offline tools sold by Umair Bilal through BuildZn." />
    <article className="st-reading st-longform">
      <h2>One business per license</h2>
      <p>Your business pays once for the version you buy. People working within the business can use the tool internally, keep backup copies and share the reports they generate. You may not resell, publish or distribute the app or its ZIP. Third-party fonts retain their own licenses.</p>
      <h2>Check compatibility</h2>
      <p>Each ZIP contains an HTML tool, a guide and sample files. Use a current desktop browser. Check the supported CSV formats and limits on the <Link href="/products">product page</Link> before buying. Keep your original data and review the results before acting on them.</p>
      <h2>Payment and delivery</h2>
      <p>The listed prices are in US dollars for a single purchase. Where online checkout is available, Paddle acts as the reseller and shows the final price with applicable taxes before you pay. See <a href="https://www.paddle.com/legal/buyer-terms">Paddle’s buyer terms</a>.</p>
      <p>After Paddle confirms payment, download the ZIP from the same product page. This browser can retrieve it for seven days from starting checkout if you retain the order cookie. Save a backup. Your license continues after that window closes.</p>
      <p>If you order by email, I’ll send payment instructions and deliver the ZIP by email after payment. Contact <a href={'mailto:' + site.email}>{site.email}</a> for help with a purchase.</p>
      <p><Link href="/refunds">Refund policy</Link> · <Link href="/privacy">Privacy policy</Link></p>
    </article>
  </StudioPage>;
}
