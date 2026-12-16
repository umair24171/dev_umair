// Manually initiated, read-only scan. No sign-in, private messages, profile or address collection.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { scan } from '../lib/ops/public-prospects.mjs';
export { scan, shortlist } from '../lib/ops/public-prospects.mjs';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const status = [];
  const rows = await scan(status);
  console.error(status.join(' / '));
  if (!rows.length) console.error('No matches. Check sources individually. Nothing imported.');
  else if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(rows, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  else console.log(JSON.stringify(rows, null, 2));
}
