// One hundred source events and one hundred destination rows. Equal totals hide four exceptions.
export function sampleFiles() {
  const leads = ['id,created_time'];
  const events = ['lead_id,received_at'];
  const start = Date.UTC(2026, 11, 14, 8);
  for (let n = 1; n <= 100; n++) {
    const id = 'ML-' + String(n).padStart(4, '0');
    const time = start + (n - 1) * 5 * 60000;
    leads.push([id, new Date(time).toISOString()].join(','));
    if (n === 17 || n === 63) continue;
    const delays = n === 42 ? [2, 4, 6] : n === 86 ? [47] : [n % 9 + 1];
    for (const delay of delays) events.push([id, new Date(time + delay * 60000).toISOString()].join(','));
  }
  return [leads.join('\r\n'), events.join('\r\n')];
}
