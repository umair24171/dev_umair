import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import manifest from '../lib/store/archive-manifest.json' with { type: 'json' };

const source = process.argv[2];
if (!source) throw new Error('Usage: node scripts/pack-products.mjs <directory-of-approved-zips>');
const root = join(import.meta.dirname, '..');
const destination = join(root, 'private-products');
const local = join(root, 'work', 'checkout');
const keyFile = join(local, 'release.env.local');

// Check every input before changing either archive or creating the local key.
const archives = manifest.map(({ slug, filename, sha256 }) => {
  const bytes = readFileSync(join(source, filename));
  if (createHash('sha256').update(bytes).digest('hex') !== sha256) {
    throw new Error(`Unexpected SHA-256 for ${filename}`);
  }
  return { slug, bytes };
});

mkdirSync(local, { recursive: true, mode: 0o700 });
if (!existsSync(keyFile)) {
  const secret = randomBytes(32).toString('hex');
  writeFileSync(keyFile, `BUILDZN_DOWNLOAD_KEY=${secret}\n`, { flag: 'wx', mode: 0o600 });
}
chmodSync(keyFile, 0o600);
const key = parseEnv(readFileSync(keyFile, 'utf8')).BUILDZN_DOWNLOAD_KEY;
if (!key || !/^[a-f0-9]{64}$/.test(key)) throw new Error('Missing or invalid BUILDZN_DOWNLOAD_KEY');

mkdirSync(destination, { recursive: true });
for (const { slug, bytes } of archives) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), nonce);
  cipher.setAAD(Buffer.from(slug));
  const ciphertext = Buffer.concat([cipher.update(bytes), cipher.final()]);
  const encrypted = Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]);
  writeFileSync(join(destination, `${slug}.enc`), encrypted);
  console.log(`Packed ${slug}`);
}
