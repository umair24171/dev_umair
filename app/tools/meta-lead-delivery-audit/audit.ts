// Keep every field as text. In particular, Meta lead IDs may exceed the range
// where JavaScript numbers or a spreadsheet can represent every digit.
export function parseFile(raw: string) {
  const text = raw.replace(/^\uFEFF/, '');
  if (text.includes('\uFFFD') || text.includes('\0')) {
    throw Error('Check the file encoding. Save a UTF-8 CSV or TSV and try again.');
  }
  let delimiter = '';
  let record: string[] = [];
  const headers: string[] = [];
  const rows: string[][] = [];
  let value = '';
  let quoted = false;
  let closed = false;
  for (let index = 0; index <= text.length; index++) {
    const char = text[index];
    if (quoted) {
      if (char === undefined) throw Error('A quoted field is missing its closing quote.');
      if (char !== '"') value += char;
      else if (text[index + 1] === '"') { value += '"'; index++; }
      else { quoted = false; closed = true; }
      continue;
    }
    // Detect the separator in the header, outside any quoted fields.
    if (!headers.length && !delimiter && (char === ',' || char === '\t')) delimiter = char;
    const end = char === undefined || char === '\r' || char === '\n';
    if (end || char === delimiter) {
      if (end && !value && !record.length && !closed) continue;
      record.push(value);
      value = '';
      closed = false;
      if (record.length > 256) throw Error('Keep at most 256 columns. Only IDs and optional timestamps are needed.');
      if (!end) continue;
      if (!headers.length) {
        headers.push(...record.map(name => name.trim()));
        if (headers.some(name => !name) || new Set(headers.map(name => name.toLowerCase())).size !== headers.length) {
          throw Error('Give each column a unique, nonempty header.');
        }
        if (!delimiter) delimiter = ',';
      } else {
        if (record.length !== headers.length) throw Error('Data row ' + (rows.length + 1) + ' has a different number of columns from the header.');
        if (rows.length >= 10000) throw Error('Compare a smaller time window of up to 10,000 rows per file.');
        rows.push(record);
      }
      record = [];
    } else if (closed || (char === '"' && value)) {
      throw Error('Check the quotation marks in the file. Double any quotes inside a quoted field.');
    } else if (char === '"') {
      quoted = true;
    } else {
      value += char;
    }
  }
  if (!headers.length) throw Error('Choose a CSV or TSV with a header row.');
  return { headers, rows };
}

export type Input = { file: ReturnType<typeof parseFile>; id: number; time: number };
export type Row = {
  id: string;
  source: number;
  destination: number;
  delay: number | null;
  status: 'Missing' | 'Repeated' | 'Late' | 'Matched' | 'Source repeat' | 'Destination only' | 'Check time';
};

function events({ file, id, time }: Input, label: string) {
  if (!Number.isInteger(id) || !file.headers[id]) throw Error('Choose the lead ID column for ' + label + '.');
  if (time !== -1 && (!Number.isInteger(time) || !file.headers[time] || time === id)) {
    throw Error('Choose a separate timestamp column for ' + label + '.');
  }
  const map = new Map<string, { count: number; timestamp: string }>();
  file.rows.forEach((row, index) => {
    const key = row[id];
    // Without spaces, separators or formula prefixes, IDs are safe to export
    // as plain CSV cells. Leave any l: prefix intact on both sides.
    if (!key || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(key) || /^\d+(?:\.\d+)?e[+-]?\d+$/i.test(key)) {
      throw Error('Check the lead ID in ' + label + ' data row ' + (index + 1) + '. Use the original text ID, up to 128 characters. Start with a letter or digit. Only periods, underscores, colons and hyphens are allowed as punctuation.');
    }
    const entry = map.get(key);
    if (entry) entry.count++;
    else map.set(key, { count: 1, timestamp: time === -1 ? '' : row[time] });
  });
  return map;
}

function instant(value: string) {
  // Never infer the viewer's timezone. Reject impossible calendar dates that
  // Date.parse can otherwise silently normalize into the following month.
  const parts = /^(\d{4}-\d\d-\d\d)[T ]((?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?)(Z|[+-](?:(?:0\d|1[0-3]):?[0-5]\d|14:?00))$/.exec(value.trim());
  if (!parts) return NaN;
  const day = new Date(parts[1]);
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== parts[1]) return NaN;
  const zone = parts[3].replace(/(\d\d)(\d\d)$/, '$1:$2');
  return Date.parse(parts[1] + 'T' + parts[2] + zone);
}

export function audit(source: Input, destination: Input, limit: number) {
  if (!source.file.rows.length) throw Error('Include at least one Meta lead below the header.');
  if ((source.time === -1) !== (destination.time === -1)) {
    throw Error('Select timestamp columns in both files or skip timing in both.');
  }
  if (!Number.isFinite(limit) || limit < 0) throw Error('Use a nonnegative number of minutes for the delay limit.');
  const from = events(source, 'Meta');
  const to = events(destination, 'the destination');
  const ids = new Set([...from.keys(), ...to.keys()]);
  const rows = Array.from(ids, (id): Row => {
    const a = from.get(id);
    const b = to.get(id);
    const row: Row = { id, source: a?.count ?? 0, destination: b?.count ?? 0, delay: null, status: 'Matched' };
    if (!a) row.status = 'Destination only';
    else if (a.count > 1) row.status = 'Source repeat';
    else if (!b) row.status = 'Missing';
    else if (b.count > 1) row.status = 'Repeated';
    else if (source.time !== -1) {
      const delay = (instant(b.timestamp) - instant(a.timestamp)) / 60000;
      if (!Number.isFinite(delay) || delay < 0) row.status = 'Check time';
      else {
        row.delay = delay;
        if (delay > limit) row.status = 'Late';
      }
    }
    return row;
  });
  return { sourceCount: source.file.rows.length, destinationCount: destination.file.rows.length, rows };
}

export function reportCsv(rows: Row[]) {
  return ['lead_id,source_count,destination_count,delay_minutes,status',
    ...rows.map(row => [row.id, row.source, row.destination, row.delay, row.status].join(',')),
  ].join('\r\n') + '\r\n';
}
