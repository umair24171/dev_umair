import { createDecipheriv, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import manifest from './archive-manifest.json';

// Call only after the server has verified payment for this product.
export function readArchive(slug: string, key: string): { filename: string; bytes: Buffer } {
  const product = manifest.find((entry) => entry.slug === slug);
  if (!product || typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) {
    throw new Error('Product download unavailable');
  }

  // Each file contains a 12-byte nonce, a 16-byte authentication tag, then the ciphertext.
  const encrypted = readFileSync(join(process.cwd(), 'private-products', `${product.slug}.enc`));
  if (encrypted.length <= 28) throw new Error('Incomplete product archive');
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), encrypted.subarray(0, 12));
  decipher.setAAD(Buffer.from(product.slug));
  decipher.setAuthTag(encrypted.subarray(12, 28));
  const bytes = Buffer.concat([decipher.update(encrypted.subarray(28)), decipher.final()]);
  if (createHash('sha256').update(bytes).digest('hex') !== product.sha256) {
    throw new Error('Unexpected product archive');
  }
  return { filename: product.filename, bytes };
}
