# BuildZn software checkout

The storefront uses Paddle Billing. Only the two licensed software downloads are in scope. Consulting and custom projects continue through inquiries. When the checkout configuration is incomplete, both product pages show the original email request form. Checkout runs only after a buyer clicks the payment button.

## Activation

1. Review the customer-facing license, refunds and privacy pages with the owner. Deploy them in manual ordering mode before submitting www.buildzn.com for [Paddle domain review](https://www.paddle.com/help/start/account-verification/what-is-domain-verification). Keep the existing manual Vercel release policy.
2. The owner completes Paddle identity, business and payout verification and selects the approved transfer method. [Paddle lists Payoneer](https://www.paddle.com/help/manage/get-paid/when-and-how-do-i-get-paid) and pays monthly once the payout threshold is met.
3. Set up separate [sandbox](https://developer.paddle.com/sdks/sandbox/) and live catalogs. Use one fixed one-time price per product, quantity one, USD, with tax added at checkout. Keep automatic currency conversion, discounts and regional price overrides off for this catalog. The verification code checks the exact USD subtotal and full payment. Select the appropriate software tax category in the account.
4. Use [Paddle’s default payment link setting](https://developer.paddle.com/build/transactions/default-payment-link/) with the approved host and path `/products/checkout`. Do not send generated payment links to customers. Checkout starts on the product page, creates the server-bound transaction, then opens a Paddle overlay. The return route recognizes the buyer’s order cookie, removes the transaction parameter, and returns to the product page. An unknown browser goes to the catalog.
5. Use a [restricted backend API key](https://developer.paddle.com/api-reference/about/permissions/) with transaction read/write and adjustment read access. Keep it in the relevant Vercel environment only. Never put keys in chat, client components, command arguments, logs or Git.
6. Configure sandbox on a dedicated preview only. Test completed payment, cancellation, payment failure, blocked cookies, reload and refunds using Paddle’s test methods. The sandbox serves a test text file and cannot decrypt products. Verify live product and price settings separately. Configure production after account approval and owner sign-off, then make a manual release. The product pages use the configuration when built.

| Vercel name | Value |
| --- | --- |
| BUILDZN_CHECKOUT_MODE | Unset until ready. Use sandbox for a preview and live for production. |
| PADDLE_API_KEY | Secret for the appropriate Paddle environment |
| PADDLE_CLIENT_TOKEN | Paddle client token starting with test_ or live_ |
| PADDLE_INVOICE_PRICE | Invoice Batch Checker · USD 29 once · Paddle price ID |
| PADDLE_CRM_PRICE | CRM Import Preflight · USD 19 once · Paddle price ID |
| BUILDZN_DOWNLOAD_KEY | Production-only secret matching the two encrypted archives. Never set this on a preview. |

## Delivery and recovery

- POST requests use a same-origin check and a required custom header. Only a server-created draft gets a signed, HTTP-only, product-specific cookie. The overlay is withheld if the cookie fails to persist. A draft is reused when the buyer retries.
- The browser checks payment status after the checkout event and on a return visit. Each download rechecks the transaction with Paddle, including adjustments. Completed status, matching product and USD price, one item, zero balance and captured payment are required. Refunds and disputes block subsequent downloads. A downloaded copy cannot be recalled.
- There is no webhook, email attachment or public ZIP URL. A closed tab can resume on that product page in the same browser for seven days from starting checkout. If cookies were cleared, the browser changed or the window expired, verify the customer's receipt and email against the payment in Paddle before arranging recovery. Never ask for card details.
- A missing or unreadable release blocks new purchases. On a Paddle outage, ask the buyer to retry verification without paying again. Removing checkout configuration and redeploying restores manual orders but also pauses self-service downloads. Preserve access for existing orders during a rollback.
- With analytics consent, GA4 receives product views, checkout starts and verified purchases with a pseudonymous transaction digest. Paddle is the financial record. A buyer who closes the tab and never returns may never trigger a purchase event. Refunds are not synchronized to GA4.

## Archive maintenance

The server route alone needs the encrypted files under `private-products/`. No original ZIP belongs in Git. The manifest records approved names and SHA-256 digests. The packing helper reads and verifies both originals before writing encrypted files. Run `node scripts/pack-products.mjs /absolute/path/to/approved-zips` only while preparing a new release. It reuses the ignored local key in `work/checkout/release.env.local` or creates a new key if that file is absent. On another machine this can require rotating the matching production secret. Changing it also invalidates outstanding signed cookies.

Run lint, type checks, tests, a production build and browser checks before release. Verify both archive hashes locally with the matching release key. Never accept a test purchase as proof of live settlement.
