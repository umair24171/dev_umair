function parse(raw: string, label: string) {
  if (!raw.trim()) return [];
  const lines = raw.trim().split(/\r\n|\n|\r/).map(line => line.trim());
  if (lines[0].toLowerCase() === 'submission_id') lines.shift();
  if (lines.length > 1000) throw Error(label + ' exceeds 1,000 rows. Compare a smaller time window.');
  // Keep exported cells safe as plain CSV, with no formula prefixes or delimiters.
  const invalid = lines.findIndex(id => !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,79}$/.test(id));
  if (invalid !== -1) throw Error(label + ', data row ' + (invalid + 1) + ' needs one ID, up to 80 characters. Start with a letter or number. Only periods, underscores, colons and hyphens are allowed as punctuation.');
  return lines;
}

function count(ids: string[]) {
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

function finding(form: number, tracker: number) {
  if (form > 1) return 'Repeated source ID';
  if (form === 0) return 'Tracker only';
  if (tracker === 0) return 'Absent from tracker';
  if (tracker > 1) return 'Repeated in tracker';
  return 'One match';
}

export function compare(source: string, destination: string, confirmEmpty = false) {
  try {
    const form = parse(source, 'Form submissions');
    if (!form.length) throw Error('Add eligible form submission IDs before comparing.');
    const tracker = parse(destination, 'Tracker events');
    if (!tracker.length && !confirmEmpty) return { state: 'confirm' } as const;
    const from = count(form);
    const to = count(tracker);
    const ids = new Set([...from.keys(), ...to.keys()]);
    const rows = Array.from(ids, id => {
      const left = from.get(id) ?? 0;
      const right = to.get(id) ?? 0;
      return { id, left, right, finding: finding(left, right) };
    });
    const exceptions = rows.filter(row => row.finding !== 'One match').length;
    return { state: 'ready', rows, exceptions, formCount: form.length, trackerCount: tracker.length } as const;
  } catch (error) {
    return { state: 'error', message: error instanceof Error ? error.message : 'Please check your lists.' } as const;
  }
}

export type Report = Extract<ReturnType<typeof compare>, { state: 'ready' }>;

export function reportCsv(report: Report) {
  return ['submission_id,source_count,tracker_count,finding',
    ...report.rows.map(row => [row.id, row.left, row.right, row.finding].join(',')),
  ].join('\r\n') + '\r\n';
}
