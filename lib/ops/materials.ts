import { hash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { Campaign, MaterialMeta, MaterialPack } from './acquisition';
import { audit, OpsError, text } from './core';
import { createMaterialFile, readMaterialFile, readState, transaction } from './store';

const limit = 4_000_000;
// Only the reviewed, self-contained demonstrations may run in the sandbox.
const demos = new Set([
  'cd86b349542716cb8d98485adc4720304e8b08bfbd37ade32b11c450654790ea',
  'f8e12fc3082669758fbbd5f61737d9dd392d7f937692765a44a534f56f73f40e',
  'd31db7834b5e5b9b92498247ee22873b078e69d9b05119428267e418ddf4a376',
]);

function invalid(): never {
  throw new OpsError('Invalid proposal materials.');
}

function identifier(id: unknown) {
  if (typeof id !== 'string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)) invalid();
  return id;
}

function file(value: unknown, type: 'pdf' | 'page' | 'video' | 'demo') {
  if (typeof value !== 'string' || !value.length || value.length > limit) invalid();
  const bytes = Buffer.from(value, 'base64');
  if (bytes.toString('base64') !== value) invalid();
  const magic = (offset: number, tag: string) => bytes.subarray(offset, offset + tag.length).equals(Buffer.from(tag));
  if (type === 'pdf' && !magic(0, '%PDF-')) invalid();
  if (type === 'video' && !magic(4, 'ftyp')) invalid();
  if (type === 'page' && (!magic(0, 'RIFF') || !magic(8, 'WEBP'))) invalid();
  if (type === 'demo' && !demos.has(hash('sha256', bytes, 'hex'))) invalid();
  return value;
}

function validate(input: unknown): MaterialPack {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid();
  const data = input as Partial<MaterialPack>;
  const { version, days, pages } = data;
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1) invalid();
  if (typeof days !== 'number' || !Number.isInteger(days) || days < 1 || days > 365) invalid();
  if (!Array.isArray(pages) || pages.length !== 2) invalid();
  // Fixed field order keeps the encrypted payload comparison stable on retries.
  const pack: MaterialPack = {
    id: identifier(data.id), version,
    title: text(data.title, 'title', 140, true),
    price: text(data.price, 'price', 80, true),
    days,
    language: text(data.language, 'language', 64, true),
    summary: text(data.summary, 'summary', 2000, true),
    pdf: file(data.pdf, 'pdf'),
    pages: [file(pages[0], 'page'), file(pages[1], 'page')],
    demo: file(data.demo, 'demo'),
    video: file(data.video, 'video'),
  };
  if (Object.keys(data).some(key => !Object.prototype.hasOwnProperty.call(pack, key))) invalid();
  return pack;
}

function metadata({ id, version, title, price, days, language, summary }: MaterialPack): MaterialMeta {
  return { id, version, title, price, days, language, summary };
}

function tooLarge(): never {
  throw new OpsError('Proposal materials exceed the size limit.', 413);
}

export async function materialBody(request: Request): Promise<unknown> {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json' || !request.body)
    throw new OpsError('JSON is required.', 415);
  if (Number(request.headers.get('content-length')) > limit) tooLarge();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      tooLarge();
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    invalid();
  }
}

function eligible(campaign: Campaign | undefined, meta: MaterialMeta) {
  const row = campaign?.records.find(r => r.id === meta.id);
  if (!campaign || !row) throw new OpsError('Prospect not found.', 404);
  if (row.version !== meta.version || !row.priority || row.stage !== 'review' ||
      row.approved !== undefined || row.first || row.second || row.reply || row.follow || row.leadId)
    throw new OpsError('Refresh and select an unapproved shortlisted draft.', 409);
  const previous = campaign.materials?.[meta.id];
  if (previous && !isDeepStrictEqual(previous, meta)) throw new OpsError('Proposal already attached.', 409);
  return campaign;
}

export async function saveMaterials(input: unknown) {
  const pack = validate(input);
  const meta = metadata(pack);
  const content = Buffer.from(JSON.stringify(pack));
  if (content.length > limit) tooLarge();
  const campaign = eligible((await readState()).acquisition, meta);
  if (campaign.materials?.[meta.id]) {
    if (!(await readMaterialFile(meta.id, meta.version)).equals(content))
      throw new OpsError('Proposal already attached.', 409);
    return false;
  }
  await createMaterialFile(meta.id, meta.version, content);
  // Recheck after the file write, including on every compare-and-swap retry.
  return transaction(state => {
    const current = eligible(state.acquisition, meta);
    current.materials ??= {};
    if (current.materials[meta.id]) return false;
    current.materials[meta.id] = meta;
    audit(state, 'owner', 'acquisition.materials', 'pilot', '1 package added');
    return true;
  });
}

export async function loadMaterials(value: unknown) {
  const id = identifier(value);
  const { acquisition } = await readState();
  const meta = acquisition?.materials?.[id];
  if (!meta || !acquisition?.records.some(r => r.id === id)) throw new OpsError('Proposal not found.', 404);
  const content = await readMaterialFile(id, meta.version);
  const pack = validate(JSON.parse(content.toString('utf8')));
  if (!isDeepStrictEqual(metadata(pack), meta)) throw new OpsError('Private file mismatch.', 503);
  return pack;
}
