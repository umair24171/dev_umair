// Supervised nearest-centroid classifier. Only these hand-labelled English
// examples train the model. A visitor's headers are used for inference only.
const examples = {
  'First name': ['first name', 'first', 'given name', 'firstname', 'fname', 'forename', 'contact first name', 'given', 'first nm', 'lead first'],
  'Last name': ['last name', 'last', 'surname', 'lastname', 'lname', 'family name', 'contact last name', 'family', 'last nm', 'lead last'],
  'Email': ['email', 'email address', 'e mail', 'emailaddress', 'contact email', 'work email', 'primary email', 'email 1', 'email addr', 'business e mail'],
  'Phone': ['phone', 'phone number', 'contact phone', 'telephone', 'business telephone', 'phone no', 'tel', 'phone 1', 'work phone', 'direct phone'],
  'Mobile phone': ['mobile', 'mobile phone', 'cell', 'cellphone', 'mobile number', 'cell phone', 'mobile no', 'cell number', 'mobile tel', 'contact mobile'],
  'Company': ['company', 'company name', 'employer', 'organization', 'organisation', 'business name', 'account name', 'contact company', 'firm', 'organization name'],
  'Job title': ['job title', 'job', 'job role', 'position', 'designation', 'jobtitle', 'title', 'role', 'position title', 'contact job title'],
  'Website': ['website', 'site url', 'company website', 'homepage', 'web address', 'url', 'web page', 'website url', 'business website', 'web site'],
  'City': ['city', 'town', 'city name', 'contact city', 'locality', 'town city', 'home city', 'billing city', 'town name', 'mailing city'],
  'Country': ['country', 'country name', 'nation', 'country region', 'contact country', 'home country', 'billing country', 'country code', 'mailing country', 'country iso'],
  'Postal code': ['postal code', 'zip', 'zip code', 'postal', 'postcode', 'zip postal code', 'zipcode', 'post code', 'contact zip', 'mailing zip'],
};
type Label = keyof typeof examples;
const labels = Object.keys(examples) as Label[];
export const fields = [...labels, 'Additional email addresses', 'Record ID', 'Skip'] as const;
export type Field = typeof fields[number] | 'Review';

export const samples = {
  'Two emails': 'Given Name,Surname,Work Email,Personal Email,External ID',
  'Changed export': 'Company Name,Contact Email,,Contact Email,Job Title',
};

function words(input: string) {
  return input.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

type Vector = Map<string, number>;

function normalize(vector: Vector) {
  let sum = 0;
  for (const weight of vector.values()) sum += weight ** 2;
  const length = Math.sqrt(sum) || 1;
  for (const [term, weight] of vector) vector.set(term, weight / length);
  return vector;
}

function features(input: string) {
  const vector: Vector = new Map();
  for (const word of words(input).split(' ')) {
    vector.set('word:' + word, 1.5);
    const padded = '^' + word + '$';
    for (let i = 0; i + 2 < padded.length; i++) vector.set(padded.slice(i, i + 3), 1);
  }
  return normalize(vector);
}

const model = labels.map(label => {
  const centroid: Vector = new Map();
  for (const value of examples[label]) {
    for (const [term, weight] of features(value)) {
      centroid.set(term, (centroid.get(term) || 0) + weight);
    }
  }
  return { label, centroid: normalize(centroid) };
});

export function predict(header: string): Label | null {
  const input = features(header);
  const [first, second] = model.map(({ label, centroid }) => {
    let similarity = 0;
    for (const [term, weight] of input) similarity += weight * (centroid.get(term) || 0);
    return { label, similarity };
  }).sort((a, b) => b.similarity - a.similarity);
  // Similarity and margin are abstention thresholds, not probabilities.
  return first.similarity >= 0.32 && first.similarity - second.similarity >= 0.09 ? first.label : null;
}

function unsafe(value: string) {
  return /^[=+\-]|@|[\p{Cc}\p{Cf}]/u.test(value.normalize('NFKC').trim());
}

function parseRow(input: string) {
  if (input.length > 4096) throw new Error('Use at most 4,096 characters in the header row.');
  const row = input.replace(/^\uFEFF/, '').replace(/\r?\n$/, '');
  if (!row.trim()) throw new Error('Paste the first row of your contact file.');
  if (/[\r\n]/.test(row)) throw new Error('Paste one header row only. Remove all contact rows.');
  // Spreadsheet pastes use tabs, so an embedded comma in a cell is literal.
  const separator = row.includes('\t') ? '\t' : ',';
  const headers: string[] = [];
  let cell = '';
  let quoted = false;
  let closed = false;
  const quoteError = 'Check the double quotes. Wrap a header containing a comma in double quotes.';
  for (let i = 0; i <= row.length; i++) {
    const char = row[i];
    if (quoted) {
      if (char === '"' && row[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else if (!char) throw new Error(quoteError);
      else cell += char;
    } else if (char === separator || !char) {
      const value = cell.trim();
      if (value.length > 96) throw new Error('Use headers of 96 characters or fewer.');
      if (unsafe(value))
        throw new Error('Remove email addresses, hidden characters and headers starting with formula symbols.');
      headers.push(value);
      if (headers.length > 64) throw new Error('Map up to 64 columns at a time.');
      cell = '';
      closed = false;
    } else if (char === '"' && !cell.trim() && !closed) {
      cell = '';
      quoted = true;
    } else if (char === '"' || (closed && char.trim())) throw new Error(quoteError);
    else cell += char;
  }
  if (!headers.some(Boolean)) throw new Error('Add at least one named column.');
  if (headers.length === 1 && /[;|]/.test(row)) throw new Error('Separate headers with commas or tabs.');
  return headers;
}

export type Mapping = { header: string; field: Field; reason: string };

export function mapHeaders(input: string): Mapping[] {
  const headers = parseRow(input);
  const guesses = headers.map(predict);
  const keys = headers.map(header => words(header).replace(/ /g, ''));
  return headers.map((header, index) => {
    const guess = guesses[index];
    const key = keys[index];
    // These checks are explicit review rules, separate from the classifier.
    const review = (reason: string): Mapping => ({ header, field: 'Review', reason });
    if (!header) return review('Blank header. Check the column for values before skipping.');
    if (/\b(id|ids|identifier|key|uuid|ref)\b/.test(words(header)) || key.endsWith('id'))
      return review('Check the source. An external ID is unsafe as a CRM Record ID.');
    if (keys.filter(k => k === key).length > 1) return review('Repeated header. Compare the columns by position.');
    if (/(owner|manager|assistant|billing|admin|agent|repemail|salesrep|supervisor|emergency)/.test(key))
      return review('Check whose details these are before assigning a contact field.');
    if (/(optin|optout|unsubscribe|consent|permission|valid|status|verified|marketing|bounc|domain|mailingaddress|donot|blocked|score|type|date|count$)/.test(key) ||
        /\b(or|and)\b/.test(words(header)) || key === 'title' || key === 'mail')
      return review('Check the meaning of this header before mapping it.');
    if (!guess) return review('No clear match. Inspect the source column.');
    if (guesses.filter(g => g === guess).length > 1)
      return review(guess === 'Email' ? 'Multiple email columns. Choose one primary Email.' : 'More than one possible match for ' + guess + '.');
    if (guess === 'Email' && /(secondary|additional|alternate|other|backup|personal|2)/.test(key))
      return review('Confirm whether this is the primary email.');
    return { header, field: guess, reason: '' };
  });
}

export function planIssue(plan: Mapping[]) {
  const chosen = plan.map(item => item.field).filter(field => field !== 'Skip' && field !== 'Review');
  if (new Set(chosen).size !== chosen.length) return 'Use each CRM field once. Skip extra columns or revise the mapping.';
  if (plan.some(item => !item.header && item.field !== 'Skip' && item.field !== 'Review'))
    return 'Name any blank column you want to keep, then map the headers again.';
  if (plan.some(item => item.field === 'Review')) return 'Choose a field or Skip for every column marked Review.';
  if (!chosen.length) return 'Choose at least one CRM field.';
  if (chosen.includes('Additional email addresses') && !chosen.includes('Email') && !chosen.includes('Record ID'))
    return 'Choose the primary Email or a verified CRM Record ID before adding other addresses.';
  return '';
}

export function planCSV(plan: Mapping[]) {
  const issue = planIssue(plan);
  if (issue) throw new Error(issue);
  if (plan.some(item => unsafe(item.header))) throw new Error('Unsafe header. Check the source column.');
  const rows = [
    ['Column', 'Source header', 'CRM field', 'Review note'],
    ...plan.map((item, i) => [String(i + 1), item.header, item.field, item.reason]),
  ];
  return '\uFEFF' + rows.map(row => row.map(value => '"' + value.replace(/"/g, '""') + '"').join(',')).join('\r\n') + '\r\n';
}
