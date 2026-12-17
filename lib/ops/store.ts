import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { STATE_MAX_BYTES } from './capacity';
import { initialState, OpsError, type State } from './core';
function encryptionKey() { const value = process.env.OPS_DATA_KEY; if (!value || !/^[a-f0-9]{64}$/.test(value))
    throw new OpsError('Private storage encryption is not configured.', 503); return Buffer.from(value, 'hex'); }
export function encrypt(state: State) { const iv = crypto.randomBytes(12), cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv); return JSON.stringify({ v: 1, iv: iv.toString('base64'), tag: (() => { const data = Buffer.concat([cipher.update(JSON.stringify(state)), cipher.final()]); return { data: data.toString('base64'), tag: cipher.getAuthTag().toString('base64') }; })() }); }
export function decrypt(raw: string): State { const p = JSON.parse(raw); if (p.v !== 1)
    throw new OpsError('Unsupported storage format.', 503); const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(p.iv, 'base64')); decipher.setAuthTag(Buffer.from(p.tag.tag, 'base64')); const s = JSON.parse(Buffer.concat([decipher.update(Buffer.from(p.tag.data, 'base64')), decipher.final()]).toString()); if (s.version !== 1 || !Array.isArray(s.leads) || !Array.isArray(s.audit))
    throw new OpsError('Storage is invalid. Restore a verified backup.', 503); return s; }
function repo() { const r = process.env.OPS_STORE_REPO; if (!r || !/^[-\w]+\/[-\w]+$/.test(r) || r === 'umair24171/dev_umair')
    throw new OpsError('A separate private storage repository is required.', 503); return r; }
async function api(endpoint: string, method = 'GET', body?: unknown, accept = 'application/vnd.github+json') { const token = process.env.OPS_STORE_TOKEN; if (!token)
    throw new OpsError('Private storage access is not configured.', 503); let response: Response | undefined; for (let i = 0; i < 3; i++) {
    try {
        response = await fetch(`https://api.github.com/repos/${repo()}${endpoint}`, { method, headers: { Authorization: `Bearer ${token}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}), cache: 'no-store', signal: AbortSignal.timeout(10000) });
    }
    catch {
        if (i === 2)
            throw new OpsError('Private storage timed out. Retry with the same operation ID.', 503);
        continue;
    }
    // A research write may have succeeded despite a gateway failure. Let
    // the owner check the saved revision before making another change.
    if (endpoint === '/contents/linkedin.enc' && method === 'PUT') {
        const after = Number(response.headers.get('retry-after'));
        if (response.status === 429 || (response.status === 403 &&
            (response.headers.get('x-ratelimit-remaining') === '0' || after > 0))) {
            const reset = Number(response.headers.get('x-ratelimit-reset')) - Date.now() / 1000;
            const seconds = after > 0 ? after : response.headers.get('x-ratelimit-remaining') === '0' && reset > 0 ? reset : 60;
            throw new OpsError('Private storage rate limit. Wait at least ' + Math.ceil(seconds) + ' seconds, then refresh to check your changes.', 429);
        }
        if (response.status >= 500)
            throw new OpsError('Storage provider returned ' + response.status + '. Refresh to check the saved revision before retrying.', 503);
    }
    if (![429, 500, 502, 503, 504].includes(response.status))
        return response;
    await new Promise(r => setTimeout(r, 250 * 2 ** i));
} throw new OpsError('Private storage unavailable. Retry with the same operation ID.', 503); }
async function requirePrivateRepo() {
    const metadata = await api('');
    if (!metadata.ok || (await metadata.json()).private !== true)
        throw new OpsError('Storage must be a private repository. Access is blocked.', 503);
}
async function readRemote() {
    await requirePrivateRepo();
    const r = await api('/contents/state.enc?ref=main'); if (r.status === 404)
    return { state: initialState(), sha: undefined }; if (!r.ok)
    throw new OpsError('Cannot read private storage.', 503); const d = await r.json(); return { state: decrypt(Buffer.from(d.content, 'base64').toString()), sha: d.sha as string }; }
function localFile() { if (process.env.VERCEL || process.env.NODE_ENV === 'production' && !process.env.OPS_LOCAL_STORE)
    throw new OpsError('Durable private storage is required in production.', 503); return process.env.OPS_LOCAL_STORE || path.join(process.cwd(), 'work/private-ops/state.enc'); }
export function storageMode() { return process.env.OPS_STORE_REPO ? 'Encrypted private GitHub repository · live durable storage' : 'Encrypted local file · development only'; }
export async function readState() { if (process.env.OPS_STORE_REPO)
    return (await readRemote()).state; const file = localFile(); try {
    return decrypt(await fs.readFile(file, 'utf8'));
}
catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT')
        return initialState();
    throw e;
} }
// The callback must be deterministic and side-effect free: CAS conflicts can replay it.
export async function transaction<T>(fn: (s: State) => T): Promise<T> {
    if (process.env.OPS_STORE_REPO) {
        for (let i = 0; i < 5; i++) {
            const { state, sha } = await readRemote();
            const result = fn(state);
            state.revision++;
            const content = encrypt(state);
            if (Buffer.byteLength(content) > STATE_MAX_BYTES)
                throw new OpsError('Storage limit reached. Export and migrate before continuing.', 503);
            const r = await api('/contents/state.enc', 'PUT', { message: 'Update encrypted operations state', content: Buffer.from(content).toString('base64'), branch: 'main', ...(sha ? { sha } : {}) });
            if (r.ok)
                return result;
            if ([409, 422].includes(r.status)) {
                await new Promise(r => setTimeout(r, 100 * (i + 1)));
                continue;
            }
            throw new OpsError('Cannot save private storage. Retry the same operation ID.', 503);
        }
        throw new OpsError('Concurrent update conflict. Retry the same operation ID.', 409);
    }
    const file = localFile();
    await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    const lock = file + '.lock';
    let acquired = false;
    for (let i = 0; i < 50; i++) {
        try {
            await fs.mkdir(lock);
            acquired = true;
            break;
        }
        catch (e) {
            if ((e as NodeJS.ErrnoException).code !== 'EEXIST')
                throw e;
            await new Promise(r => setTimeout(r, 20));
        }
    }
    if (!acquired)
        throw new OpsError('Storage lock busy. Verify no active writer before removing a stale .lock directory.', 503);
    try {
        const state = await readState();
        const result = fn(state);
        state.revision++;
        const tmp = file + '.' + crypto.randomUUID();
        await fs.writeFile(tmp, encrypt(state), { mode: 0o600 });
        await fs.rename(tmp, file);
        return result;
    }
    finally {
        await fs.rmdir(lock);
    }
}

// Attachments are immutable and encrypted separately. The state file holds only
// the review index. Neither the filename nor commit message contains a lead ID.
function materialFile(id: string, version: number) {
    const aad = Buffer.from(`acquisition-materials/v1/${id}/${version}`);
    const key = Buffer.from(crypto.hkdfSync('sha256', encryptionKey(), aad, 'file', 32));
    const name = crypto.createHmac('sha256', encryptionKey()).update(aad).digest('hex') + '.enc';
    return { aad, key, name };
}

export async function readMaterialFile(id: string, version: number) {
    const { aad, key, name } = materialFile(id, version);
    let bytes: Buffer;
    if (process.env.OPS_STORE_REPO) {
        await requirePrivateRepo();
        // GitHub omits inline base64 for files above 1 MB. Request raw bytes.
        const result = await api('/contents/materials/' + name + '?ref=main', 'GET', undefined, 'application/vnd.github.raw+json');
        if (!result.ok) throw new OpsError('Cannot read private materials. Retry shortly.', 503);
        bytes = Buffer.from(await result.arrayBuffer());
    } else {
        bytes = await fs.readFile(path.join(localFile() + '.materials', name));
    }
    if (bytes.length <= 28 || bytes.length > 4000028)
        throw new OpsError('Invalid private materials file.', 503);
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
    decipher.setAAD(aad);
    decipher.setAuthTag(bytes.subarray(12, 28));
    return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]);
}

export async function createMaterialFile(id: string, version: number, content: Buffer) {
    const { aad, key, name } = materialFile(id, version);
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(aad);
    const encrypted = Buffer.concat([cipher.update(content), cipher.final()]);
    const bytes = Buffer.concat([iv, cipher.getAuthTag(), encrypted]);
    if (process.env.OPS_STORE_REPO) {
        await requirePrivateRepo();
        // Missing sha deliberately allows creation only. A previous attempt may
        // have committed the object but failed to update the index.
        const result = await api('/contents/materials/' + name, 'PUT', {
            branch: 'main', message: 'Add encrypted review materials', content: bytes.toString('base64')
        });
        if (!result.ok && ![409, 422].includes(result.status))
            throw new OpsError('Cannot store private materials.', 503);
    } else {
        const dir = localFile() + '.materials';
        await fs.mkdir(dir, { recursive: true, mode: 0o700 });
        const tmp = path.join(dir, crypto.randomUUID());
        await fs.writeFile(tmp, bytes, { mode: 0o600, flag: 'wx' });
        try {
            await fs.link(tmp, path.join(dir, name));
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
        } finally {
            await fs.unlink(tmp);
        }
    }
    // Never link a missing, corrupted or conflicting file to a prospect.
    if (!(await readMaterialFile(id, version)).equals(content))
        throw new OpsError('A different package already exists for this version.', 409);
}

// LinkedIn has a dedicated encrypted document. It never enters the operations
// state, which is also serialized into the owner workspace and its exports.
export async function readLinkedInDocument() {
    let bytes: Buffer, revision: string;
    if (process.env.OPS_STORE_REPO) {
        await requirePrivateRepo();
        const response = await api('/contents/linkedin.enc?ref=main');
        if (response.status === 404) return null;
        if (!response.ok) throw new OpsError('Unable to read private research.', 503);
        const data = await response.json();
        revision = data.sha;
        if (!/^[a-f0-9]{40}$/.test(revision) || !Number.isSafeInteger(data.size) || data.size < 28 || data.size > 700028)
            throw new OpsError('Invalid private research metadata.', 503);
        // Contents may transcode small binary files as text. Check the Git object
        // ID and, if needed, read the immutable blob at this exact same revision.
        const matches = (raw: Buffer) => raw.length === data.size &&
            crypto.createHash('sha1').update('blob ' + raw.length + '\0').update(raw).digest('hex') === revision;
        bytes = Buffer.from(data.content || '', 'base64');
        if (!matches(bytes)) {
            const result = await api('/git/blobs/' + revision);
            if (!result.ok) throw new OpsError('Unable to read encrypted research.', 503);
            const blob = await result.json();
            if (blob.encoding !== 'base64' || blob.sha !== revision || typeof blob.content !== 'string')
                throw new OpsError('Invalid private research file.', 503);
            bytes = Buffer.from(blob.content, 'base64');
            if (!matches(bytes)) throw new OpsError('Private research file mismatch.', 503);
        }
    } else {
        try {
            bytes = await fs.readFile(localFile() + '.linkedin.enc');
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
            throw error;
        }
        revision = crypto.hash('sha256', bytes);
    }
    const key = Buffer.from(crypto.hkdfSync('sha256', encryptionKey(), '', 'linkedin/v1', 32));
    const cipher = crypto.createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
    cipher.setAuthTag(bytes.subarray(12, 28));
    const content = Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString();
    return { content, revision };
}

// Compare-and-swap. Only the caller's local transformation can be retried.
// A provider lookup must never execute from inside a storage retry.
export async function writeLinkedInDocument(content: string, revision?: string) {
    if (Buffer.byteLength(content) > 700000)
        throw new OpsError('Research storage is full. Remove a saved profile before adding more.', 409);
    const key = Buffer.from(crypto.hkdfSync('sha256', encryptionKey(), '', 'linkedin/v1', 32));
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const data = Buffer.concat([cipher.update(content), cipher.final()]);
    const bytes = Buffer.concat([iv, cipher.getAuthTag(), data]);
    if (process.env.OPS_STORE_REPO) {
        await requirePrivateRepo();
        const r = await api('/contents/linkedin.enc', 'PUT', {
            message: 'Update encrypted research', branch: 'main', content: bytes.toString('base64'),
            ...(revision ? { sha: revision } : {}),
        });
        if (r.ok) return true;
        if ([409, 422].includes(r.status)) return false;
        throw new OpsError('Could not save private research.', 503);
    }
    const file = localFile() + '.linkedin.enc';
    const lock = file + '.lock';
    await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    try {
        await fs.mkdir(lock);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
        throw error;
    }
    try {
        if ((await readLinkedInDocument())?.revision !== revision) return false;
        const tmp = file + '.' + crypto.randomUUID();
        await fs.writeFile(tmp, bytes, { mode: 0o600 });
        await fs.rename(tmp, file);
        return true;
    } finally {
        await fs.rmdir(lock);
    }
}
