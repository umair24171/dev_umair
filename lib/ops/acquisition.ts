// The same deterministic, transport-free review workflow powers the private workspace and offline preview.
export const segments = { startup: 'Startups', saas: 'SaaS founders', agency: 'Agencies' } as const;
export const kinds = { brief: 'Project request', partner: 'Partner invitation', watch: 'Research only' } as const;
export const statusNames = {
  review: 'Review',
  approved: 'Approved draft',
  waiting: 'Awaiting reply',
  replied: 'Replied',
  qualified: 'Discovery',
  closed: 'Closed',
  blocked: 'Do not contact',
} as const;
export type Segment = keyof typeof segments;
export type Candidate = {
  priority?: boolean;
  company: string;
  segment: Segment;
  kind: keyof typeof kinds;
  url: string;
  signal: string;
  channel: string;
  offer: string;
  caution: string;
  draft: string;
  date: string;
  checked: string;
  deadline: string;
};
export type Prospect = Candidate & {
  id: string;
  version: number;
  stage: keyof typeof statusNames;
  approved?: number;
  first?: string;
  due?: string;
  second?: string;
  reply?: string;
  follow?: string;
  leadId?: string;
  log: { at: string; action: string }[];
};
export type MaterialMeta = {
  id: string;
  version: number;
  title: string;
  price: string;
  days: number;
  language: string;
  summary: string;
};
export type MaterialPack = MaterialMeta & {
  pdf: string;
  pages: [string, string];
  demo: string;
  video: string;
};
export type Campaign = {
  records: Prospect[];
  planAt?: string;
  materials?: Record<string, MaterialMeta>;
};
export function businessDay(at = Date.now()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Karachi' }).format(new Date(at));
}
export function plusDays(day: string, days: number, weekdays = false) {
  const d = new Date(day + 'T12:00:00Z');
  while (days > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (!weekdays || (d.getUTCDay() > 0 && d.getUTCDay() < 6)) days--;
  }
  return d.toISOString().slice(0, 10);
}
function field(value: unknown, name: string, max = 800, required = true) {
  if (!required && value == null) return '';
  if (typeof value !== 'string' || value.length > max || (required && !value.trim()))
    throw Error('Check ' + name + ' (up to ' + max + ' characters).');
  if (
    /\b(?:(?:re_|sk-|gh[pousr]_|github_pat_|AIza)[\w-]{18,}|-----BEGIN .*PRIVATE KEY)|[\u0000-\u0008]/.test(value)
  )
    throw Error('Remove secrets or control characters.');
  return value.trim();
}
function day(value: unknown, label: string) {
  const d = field(value, label, 10, false);
  if (
    d &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(d) ||
      !Number.isFinite(Date.parse(d)) ||
      new Date(d).toISOString().slice(0, 10) !== d)
  )
    throw Error('Invalid ' + label + '.');
  return d;
}
function publicPage(raw: unknown) {
  const link = field(raw, 'source URL', 600);
  let u: URL;
  try {
    u = new URL(link);
  } catch {
    throw Error('Use the full HTTPS source link.');
  }
  if (
    u.protocol !== 'https:' ||
    u.username ||
    u.password ||
    u.port ||
    !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) ||
    /\.(?:local|internal|localhost|test)$/.test(u.hostname) ||
    /(?:auth|key|token|signature|session|password)=/i.test(link)
  )
    throw Error('Use a public HTTPS source link without credentials.');
  return u.href;
}
export function org(value: string) {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}
export function candidate(input: unknown, today: string): Candidate {
  if (!input || typeof input !== 'object') throw Error('Check the prospect format.');
  const x = input as Record<string, unknown>;
  const segment = field(x.segment, 'audience', 12) as Segment,
    kind = field(x.kind, 'opportunity type', 12) as Candidate['kind'];
  if (
    !Object.prototype.hasOwnProperty.call(segments, segment) ||
    !Object.prototype.hasOwnProperty.call(kinds, kind)
  )
    throw Error('Select a supported audience and opportunity type.');
  const checked = day(x.checked, 'research date'),
    date = day(x.date, 'source date'),
    deadline = day(x.deadline, 'deadline');
  if (!checked || checked > today || date > checked || (date && deadline && deadline < date))
    throw Error('Check research, publication and closing dates.');
  const company = field(x.company, 'organization', 110);
  if (!org(company)) throw Error('Provide the organization or named project.');
  return {
    ...(kind === 'brief' && x.priority === true ? { priority: true } : {}),
    company,
    segment,
    kind,
    checked,
    date,
    deadline,
    url: publicPage(x.url),
    signal: field(x.signal, 'evidence'),
    channel: field(x.channel, 'submission route', 400),
    offer: field(x.offer, 'offer', 550),
    caution: field(x.caution, 'open question', 700, false),
    draft: field(x.draft, 'draft', 2000, false),
  };
}
export function holdReason(p: Candidate, today: string, message = p.draft) {
  if (p.kind === 'watch') return 'Research only. Verify an invitation before moving this into review.';
  if (p.deadline && p.deadline < today) return 'The listed deadline has passed.';
  if (plusDays(p.checked, 7) < today) return 'Revisit the source and update the check date before approval.';
  if (/^(n8n|make|bubble) · \d+ ·/i.test(p.company))
    return 'Verify and name the buyer or project before approval.';
  if (message.trim().length < 30 || /[\[\]{}]|\b(?:TBD|TODO)\b/i.test(message))
    return 'Finish the message and remove placeholders first.';
  return '';
}
export function reviewText(p: Prospect) {
  return p.first ? p.follow || '' : p.draft;
}
export function canExport(c: Campaign, p: Prospect, today: string) {
  return Boolean(
    c.planAt && p.stage === 'approved' && p.approved === p.version && !holdReason(p, today, reviewText(p)),
  );
}
export function nextStep(p: Prospect, today: string) {
  if (p.stage === 'blocked' || p.stage === 'closed') return statusNames[p.stage];
  if (p.stage === 'qualified') return p.leadId ? 'In pipeline' : 'Plan discovery';
  if (p.stage === 'replied') return 'Qualify reply';
  if (p.stage === 'waiting')
    return p.due ? (p.due <= today ? 'Follow-up due' : 'Review ' + p.due) : 'Wait for reply';
  if (p.kind === 'watch') return 'Research only';
  if (p.deadline && p.deadline < today) return 'Past deadline';
  if (plusDays(p.checked, 7) < today) return 'Recheck source';
  if (p.approved === p.version) return 'Approved draft';
  if (holdReason(p, today, reviewText(p))) return 'Needs details';
  return p.first ? 'Review follow-up' : 'Review draft';
}
export type ActionData = Record<string, unknown>;
function sameSource(url: string) {
  const u = new URL(url);
  const listing = u.pathname.match(/^\/t\/(?:[^/]+\/)?(\d+)(?:\/|$)/);
  if (listing && ['community.make.com', 'community.n8n.io', 'forum.bubble.io'].includes(u.hostname))
    return u.hostname + '/t/' + listing[1];
  return u.host.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '') + u.search;
}
export function sameProspect(a: Candidate, b: Candidate) {
  return org(a.company) === org(b.company) || sameSource(a.url) === sameSource(b.url);
}
export function updateCampaign(
  current: Campaign,
  op: string,
  data: ActionData,
  now: number,
  makeId: () => string,
) {
  const today = businessDay(now),
    at = new Date(now).toISOString();
  const campaign = { ...current, records: [...current.records] };
  const rows = campaign.records;
  if (op === 'plan') {
    if (data.confirm !== true) throw Error('Review the campaign plan before approval.');
    campaign.planAt = at;
    return campaign;
  }
  function unique(p: Candidate, id = '') {
    if (p.priority && rows.filter((r) => r.id !== id && r.priority).length >= 3)
      throw Error('Three projects are already shortlisted. Remove one from the shortlist first.');
    if (rows.some((r) => r.id !== id && sameProspect(r, p)))
      throw Error('Already tracked or suppressed. Review the existing record for ' + p.company + '.');
  }
  if (op === 'add') {
    if (
      !Array.isArray(data.items) ||
      !data.items.length ||
      data.items.length > 15 ||
      rows.length + data.items.length > 80
    )
      throw Error('Import 1–15 records at a time. This pilot holds up to 80.');
    for (const item of data.items) {
      const p = candidate(item, today);
      unique(p);
      rows.push({ ...p, id: makeId(), stage: 'review', version: 1, log: [{ at, action: 'Added for review' }] });
    }
    return campaign;
  }
  const index = rows.findIndex((p) => p.id === data.id);
  if (index < 0) throw Error('Select an existing prospect.');
  const prior = rows[index];
  if (data.version !== prior.version) throw Error('This record changed. Refresh and review the latest version.');
  if (prior.stage === 'closed' && op !== 'block') throw Error('This opportunity is closed.');
  if (prior.stage === 'blocked') throw Error('This organization is on the do-not-contact list.');
  const p: Prospect = { ...prior, version: prior.version + 1, approved: undefined };
  let action = '';
  switch (op) {
    case 'edit': {
      if (!['review', 'approved'].includes(prior.stage)) throw Error('Only unsent drafts can be edited.');
      const changed = candidate(data.item, today);
      if (p.first) {
        if (
          changed.company !== p.company ||
          changed.url !== p.url ||
          changed.channel !== p.channel ||
          changed.kind !== p.kind
        )
          throw Error('Keep the same organization and channel for a follow-up.');
        p.follow = changed.draft;
        p.checked = changed.checked;
      } else {
        unique(changed, p.id);
        delete p.priority;
        Object.assign(p, changed);
      }
      p.stage = 'review';
      action = 'Changed draft or evidence. Review again.';
      break;
    }
    case 'approve': {
      if (
        !current.planAt ||
        prior.stage !== 'review' ||
        data.confirm !== true ||
        data.reviewedText !== reviewText(p)
      )
        throw Error('Approve the plan, then review this exact saved message, fit and channel.');
      const reason = holdReason(p, today, reviewText(p));
      if (reason) throw Error(reason);
      p.approved = p.version;
      p.stage = 'approved';
      action = 'Approved this version for manual use';
      break;
    }
    case 'record': {
      if (!canExport(current, prior, today) || data.confirm !== true)
        throw Error('Confirm a real external submission of the approved version.');
      const when = day(data.when, 'submission date');
      if (
        !when ||
        when > today ||
        when < p.checked ||
        when < businessDay(Date.parse(prior.log[prior.log.length - 1].at))
      )
        throw Error('Choose the actual date on or after approval, through today.');
      if (p.first) {
        p.second = when;
        p.due = undefined;
        action = 'Recorded one external follow-up';
      } else {
        p.first = when;
        p.due = p.kind === 'brief' && data.allowFollow === true ? plusDays(when, 5, true) : undefined;
        action = 'Recorded an external submission';
      }
      p.stage = 'waiting';
      break;
    }
    case 'follow': {
      if (prior.stage !== 'waiting' || !p.first || p.kind !== 'brief' || p.second || !p.due || p.due > today)
        throw Error('A follow-up is not due or is unavailable for this channel.');
      p.follow = field(data.body, 'follow-up', 1600);
      p.due = undefined;
      p.stage = 'review';
      action = 'Prepared follow-up for separate review';
      break;
    }
    case 'reply': {
      if (!p.first || !['waiting', 'review', 'approved'].includes(prior.stage) || data.confirm !== true)
        throw Error('Confirm an actual reply to a logged submission.');
      p.reply = field(data.note, 'reply summary', 600);
      p.stage = 'replied';
      p.due = undefined;
      action = 'Reply recorded. Reminders stopped.';
      break;
    }
    case 'qualify': {
      if (prior.stage !== 'replied' || data.confirm !== true)
        throw Error('Confirm an interested buyer, defined scope and next step first.');
      delete p.priority;
      p.stage = 'qualified';
      action = 'Qualified for discovery';
      break;
    }
    case 'close':
    case 'block': {
      if (prior.leadId) throw Error('Manage this contact in Pipeline.');
      delete p.priority;
      p.stage = op === 'block' ? 'blocked' : 'closed';
      p.due = undefined;
      action = op === 'block' ? 'Do not contact' : 'Closed without reminders';
      break;
    }
    default:
      throw Error('Unknown review action. This workspace cannot send messages.');
  }
  p.log = [...prior.log.slice(-19), { at, action }];
  rows[index] = p;
  return campaign;
}
