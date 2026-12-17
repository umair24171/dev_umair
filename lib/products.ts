export type SampleRow = {
  record: string;
  key: string;
  group: 'Review' | 'Clear' | 'New' | 'Match';
  reason: string;
};

export type Product = {
  slug: string;
  name: string;
  category: string;
  price: number;
  summary: string;
  details: [string, string][];
  limit: string;
  articles: string[];
  samples: [string, string][];
  columns: [string, string];
  rows: SampleRow[];
};

export const products: Product[] = [
  {
    slug: 'invoice-batch-checker',
    name: 'Invoice Batch Checker',
    category: 'Accounts payable',
    price: 29,
    summary: 'Find repeat invoices, missing references and totals that don’t add up. Export the rows your team needs to check.',
    details: [
      ['Load one invoice per row', 'Map your supplier, invoice ID, subtotal, tax and total columns. Choose the decimal mark that matches your export.'],
      ['See both sides of a duplicate', 'The checker groups repeated supplier and invoice ID pairs. It also flags missing fields, invalid amounts and arithmetic differences.'],
      ['Hand off the exceptions', 'Filter flagged rows and export a report with the reasons. Keep the original file intact for comparison.'],
    ],
    limit: 'Use one currency per batch and up to two decimal places. The total rule assumes subtotal plus tax. Discounts, freight and line-item exports may need preparation. This tool cannot check past payments or approve an invoice.',
    articles: ['find-duplicate-invoices-in-excel', 'invoice-total-does-not-match-csv'],
    samples: [['Invoice CSV', 'sample-invoices.csv']],
    columns: ['Supplier', 'Invoice ID'],
    rows: [
      {record: 'Acorn Paper, Ltd', key: 'AP-1001', group: 'Clear', reason: '120.00 + 12.00 = 132.00'},
      {record: 'Juniper Studio', key: 'JS-103', group: 'Review', reason: 'Same supplier and ID as row 3'},
      {record: 'juniper  studio', key: 'js-103', group: 'Review', reason: 'Same supplier and ID as row 2'},
      {record: 'Birch Logistics', key: 'BL-19', group: 'Review', reason: 'Expected 88.00, found 90.00'},
      {record: 'Harbor Print', key: '—', group: 'Review', reason: 'Invoice ID missing'},
      {record: 'Cedar Labs', key: 'CL-42', group: 'Review', reason: 'Tax is “TBD”'},
      {record: 'Oak Books', key: 'JS-103', group: 'Clear', reason: 'Different supplier, valid total'},
      {record: 'Tide Supplies', key: 'TS-008', group: 'Clear', reason: '840.00 + 0.00 = 840.00'},
    ],
  },
  {
    slug: 'crm-import-preflight',
    name: 'CRM Import Preflight',
    category: 'Sales operations',
    price: 19,
    summary: 'Compare an incoming contact list with your CRM export. Separate new contacts from existing matches and conflicting records before import.',
    details: [
      ['Compare two CSVs', 'Load a current contact export and the incoming list. Map the email columns and, when available, the record IDs from the same CRM.'],
      ['Spot ambiguous matches', 'Check for duplicate addresses, missing or invalid emails and record IDs that disagree with the email match.'],
      ['Split the work', 'Export new candidates separately and keep a review report for the rest. You decide which records to create or update.'],
    ],
    limit: 'The comparison only knows the rows in your export. It cannot verify a mailbox, detect every alias, merge contacts or write to a CRM. Use IDs from the same system and treat new contacts as candidates for review.',
    articles: ['check-csv-before-hubspot-import', 'crm-record-id-email-conflict', 'hubspot-import-blank-column-header', 'hubspot-import-multiple-email-addresses'],
    samples: [['Fictional CRM export (offline only)', 'existing-contacts.csv'], ['Incoming list (offline only)', 'incoming-contacts.csv']],
    columns: ['Contact', 'Email'],
    rows: [
      {record: 'Noor Khan', key: 'noor@example.com', group: 'New', reason: 'No match in this export'},
      {record: 'Maya Chen', key: 'MAYA@example.com', group: 'Match', reason: 'Email and ID agree on 10001'},
      {record: 'Imani Reed', key: 'imani@example.com', group: 'Review', reason: 'Email repeats in row 4'},
      {record: 'Imani R', key: 'imani@example.com', group: 'Review', reason: 'Email repeats in row 3'},
      {record: 'Tessa Fox', key: '—', group: 'Review', reason: 'Missing email'},
      {record: 'Eli Park', key: 'eli@', group: 'Review', reason: 'Incomplete email'},
      {record: 'Luis Hart', key: 'luis@example.com', group: 'Review', reason: 'Email points to 10002, ID to 10001'},
      {record: 'Sam Liu', key: 'sam@example.com', group: 'Match', reason: 'Email matches 10003'},
    ],
  },
];
