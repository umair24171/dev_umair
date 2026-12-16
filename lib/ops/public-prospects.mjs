// Manually initiated, read-only scan. No sign-in, private messages, profile or address collection.
const feeds = [
  ['https://community.n8n.io', 'jobs/13'],
  ['https://community.make.com', 'hire-a-pro/hire-help/74'],
  ['https://forum.bubble.io', 'jobs-freelance/13'],
];
function cleanTitle(title) {
  return title
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]+/gi, '[address omitted]')
    .replace(/https?:\/\/\S+/gi, '[link omitted]')
    .replace(/\+?\d[\d ()-]{8,}\d/g, '[number omitted]')
    .replace(/\s+/g, ' ')
    .trim();
}
export function shortlist(topics, site, now = Date.now()) {
  const checked = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Karachi' }).format(now);
  return topics.flatMap((t) => {
    if (
      !Number.isSafeInteger(t.id) ||
      t.id <= 0 ||
      t.archived ||
      t.pinned ||
      (t.closed && site !== 'https://community.n8n.io') ||
      !t.visible ||
      typeof t.title !== 'string'
    )
      return [];
    const age = now - Date.parse(t.created_at);
    if (!(age >= 0 && age <= 30 * 864e5)) return [];
    const title = cleanTitle(t.title);
    if (
      /\b(for hire|i offer|offering|i can|i build|available for|available to|open to work|looking for work|looking for (?:small |paid |remote )?(?:n8n |ai |automation )*(?:projects|clients|freelance work)|commission.only|full.time|co.founder|unpaid|no agencies|equity.only|position filled|closed|job filled)\b/i.test(
        title,
      )
    )
      return [];
    if (
      !/\b(hiring|hire|seeking|need|needed|wanted|looking|seeks|paid|request|help with|rfp)\b/i.test(title) ||
      !/\b(ai|llm|gpt|n8n|saas|mvp|automation|agents?|integration|ai.voice|chatbot|rag|openai|prototype)\b/i.test(
        title,
      )
    )
      return [];
    const segment = /agency|white.label|studio|agencies|subcontract/i.test(title)
      ? 'agency'
      : /saas|subscription|multi.tenant|integration/i.test(title)
        ? 'saas'
        : 'startup';
    return [
      {
        company: site.split('.')[1] + ' · ' + t.id + ' · ' + title.slice(0, 78),
        segment,
        kind: 'watch',
        url: site + '/t/' + t.id,
        date: new Date(t.created_at).toISOString().slice(0, 10),
        checked,
        deadline: '',
        signal: title.slice(0, 210),
        channel: t.closed
          ? 'Replies closed. Check whether the author explicitly invites applications elsewhere.'
          : 'Unknown. Check the original post and forum rules.',
        offer: 'Identify a small deliverable after reading the brief.',
        caution:
          'Title match only. Confirm the buyer, audience, terms, eligibility, open status and permitted channel. Replace the placeholder project name before review.',
        draft: '',
      },
    ];
  });
}
export async function scan(status = []) {
  const lists = [];
  for (const [site, category] of feeds) {
    try {
      const response = await fetch(site + '/c/' + category + '.json?order=created', {
        headers: { Accept: 'application/json', 'User-Agent': 'BuildZnPublicResearch/1.0' },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const items = shortlist((await response.json()).topic_list.topics.slice(0, 40), site);
      status.push(new URL(site).host + ' · ' + items.length + ' matches');
      lists.push(items);
    } catch {
      status.push(new URL(site).host + ' · unavailable');
    }
  }
  if (!lists.length) throw Error('No public feeds responded. Try again later.');
  const seen = new Set();
  return lists
    .flat()
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((x) => {
      const k = x.signal.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 15);
}
