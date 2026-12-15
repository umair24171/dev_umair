import type { Metadata } from 'next';
import Link from 'next/link';
import { StudioIntro, StudioPage } from '@/app/components/StudioPage';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Product refunds',
  description: 'Get help with a missing download, duplicate charge or refund request for a BuildZn offline tool.',
  alternates: { canonical: site.url + '/refunds' },
};
export default function Refunds() {
  return <StudioPage>
    <StudioIntro label="BuildZn products" title="Refund policy." summary="If a charge looks wrong or you can’t download your purchase, please contact us before paying again." />
    <article className="st-reading st-longform">
      <h2>Orders through Paddle</h2>
      <p>Use the link in your receipt or <a href="https://paddle.net/">contact Paddle</a> to request a refund. Include your order reference and what went wrong. The <a href="https://www.paddle.com/legal/refund-policy">Paddle refund policy</a> explains which purchases qualify, the deadlines in your country and when Paddle can make an exception. A refund ends access to the product.</p>
      <h2>Email orders and download help</h2>
      <p>Email Umair Bilal at <a href={'mailto:' + site.email}>{site.email}</a> with the product name, order date, receipt reference and a short description. For a direct purchase, I’ll review your refund request and reply by email. For download issues, I’ll help you retrieve the file. Keep card details and confidential data out of your message.</p>
      <p>This policy does not limit your rights under applicable law.</p>
      <p><Link href="/product-terms">Product terms</Link> · <Link href="/products">Browse tools</Link></p>
    </article>
  </StudioPage>;
}
