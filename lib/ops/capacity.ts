// Keep the encrypted file below the 1 MB inline GitHub Contents read limit.
// LinkedIn research and attachments live in separate files with their own limits.
export const STATE_MAX_BYTES = 900_000;
export const LEAD_LIMIT = 500;

// AES-GCM ciphertext has the plaintext byte count. v1 stores its 12-byte IV,
// 16-byte tag and ciphertext as separate Base64 strings inside an ASCII envelope.
const overhead = JSON.stringify({
    v: 1, iv: 'x'.repeat(16), tag: { data: '', tag: 'x'.repeat(24) }
}).length;

export function encryptedStateBytes(state: object) {
    const bytes = new TextEncoder().encode(JSON.stringify(state)).length;
    return overhead + 4 * Math.ceil(bytes / 3);
}
