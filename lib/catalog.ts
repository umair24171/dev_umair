import { products } from './products';

export type Listing = {
  href: string; name: string; art: string; price: number; task: string; text: string; keywords: string;
};

const [invoice, crm] = products;
const downloads = [
  { ...invoice, art: 'invoice', task: 'Invoices', text: 'Flag duplicate invoices, missing IDs and totals that don’t add up.', keywords: 'csv taxes suppliers accounting excel' },
  { ...crm, art: 'contacts', task: 'CRM', text: 'Compare contact lists to spot duplicates and conflicting record IDs before import.', keywords: 'hubspot sales csv contacts spreadsheet' },
].map(({ slug, name, art, price, task, text, keywords }) => ({
  href: '/products/' + slug, name, art, price, task, text, keywords,
}));

export const catalog: Listing[] = [
  { href: '/tools/csv-column-mapper', name: 'AI CSV Column Mapper', art: 'mapper', price: 0, task: 'CRM', text: 'Match messy CSV headers to CRM fields and download a mapping plan.', keywords: 'hubspot contacts machine learning email spreadsheet' },
  ...downloads,
  { href: '/tools/form-delivery-check', name: 'Form Delivery Check', art: 'form', price: 0, task: 'Lead tracking', text: 'Find missing and repeated submissions by comparing form and tracker IDs.', keywords: 'n8n webhook crm leads sync' },
  { href: '/tools/meta-lead-delivery-audit', name: 'Meta Lead Delivery Audit', art: 'leads', price: 0, task: 'Lead tracking', text: 'Compare Meta leads with your CRM or Google Sheets log to find late and missing entries.', keywords: 'facebook ads marketing forms sync' },
];
