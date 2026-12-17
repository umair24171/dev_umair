import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {initialState,command,capture,hash,report,OpsError}=require('../.test-build/lib/ops/core.js');
const {encrypt,decrypt,transaction,readState}=require('../.test-build/lib/ops/store.js');
const { encryptedStateBytes, STATE_MAX_BYTES, LEAD_LIMIT } = require('../.test-build/lib/ops/capacity.js');
const {validSession,makeSession,passwordMatches,sameOrigin}=require('../.test-build/lib/ops/auth.js');
process.env.OPS_DATA_KEY='ab'.repeat(32);process.env.OPS_SESSION_SECRET='cd'.repeat(48);
const input={name:'Sample Operations Owner',email:'sample@example.com',company:'Sample Studio',message:'Capture workflow inquiries from a form, validate and draft responses.',tools:'Form and CRM',volume:'20 per week',budget:'Unconfirmed',timeline:'Discovery first',source:'referral',sample:true};
const run=(s,a,d={})=>command(s,a,d,crypto.randomUUID());
function lead(s){const r=run(s,'capture',input);return s.leads.find(l=>l.id===r.leadId);}
test('complete inquiry -> qualification -> reply -> exact version approval -> revoked on edit',()=>{const s=initialState(),l=lead(s);assert.equal(l.qualified,false);run(s,'approve-qualification',{leadId:l.id,fitConfirmed:true});assert.equal(l.qualified,true);run(s,'reply',{leadId:l.id});const d=l.drafts[0];run(s,'approve-draft',{leadId:l.id,draftId:d.id,version:1});assert.equal(d.approvedVersion,1);run(s,'edit-draft',{leadId:l.id,draftId:d.id,body:'Updated reviewed reply'});assert.equal(d.approvedVersion,null);assert.throws(()=>run(s,'approve-draft',{leadId:l.id,draftId:d.id,version:1}),/changed/);});
test('idempotent duplicate inputs and key reuse rejects conflicting data',()=>{const s=initialState(),key=crypto.randomUUID();const a=command(s,'capture',input,key);const b=command(s,'capture',input,key);assert.deepEqual(a,b);assert.equal(s.leads.length,1);assert.equal(run(s,'capture',input).duplicate,true);assert.throws(()=>command(s,'capture',{...input,message:'Different valid message'},key),/different data/);});
test('invalid input, secrets and missing requirements',()=>{const s=initialState();assert.throws(()=>capture(s,{...input,email:'bad'}),OpsError);assert.throws(()=>capture(s,{...input,message:'sk-'+ 'a'.repeat(30)}),/credentials/);assert.throws(()=>capture(s,{...input,message:'github_pat_'+ 'a'.repeat(30)}),/credentials/);assert.throws(()=>capture(s,{...input,name:7}),OpsError);const r=capture(s,{...input,tools:'',volume:'',budget:'',timeline:''});assert.equal(s.leads.find(l=>l.id===r.leadId).qualified,false);});
test('public opportunity -> reviewed evidence -> conservative assessment -> approved outreach draft',()=>{const s=initialState(),l=lead(s);assert.throws(()=>run(s,'assessment',{leadId:l.id}),/Review evidence/);run(s,'evidence',{leadId:l.id,url:'https://github.com/n8n-io/n8n/issues/123',date:'2026-09-01',text:'Public sample: help with a repeated webhook call.'});const e=l.evidence[0];run(s,'review-evidence',{leadId:l.id,evidenceId:e.id,approved:true});run(s,'assessment',{leadId:l.id});assert.match(l.drafts[0].body,/Assumptions to verify/);assert.throws(()=>run(s,'outreach',{leadId:l.id}),/Approve/);run(s,'approve-draft',{leadId:l.id,draftId:l.drafts[0].id,version:1});run(s,'outreach',{leadId:l.id});assert.equal(l.drafts[1].approvedVersion,null);run(s,'review-evidence',{leadId:l.id,evidenceId:e.id,approved:false});assert.throws(()=>run(s,'approve-draft',{leadId:l.id,draftId:l.drafts[1].id,version:1}),/Evidence approval/);assert.throws(()=>run(s,'evidence',{leadId:l.id,url:'https://127.0.0.1/private',date:'2026-09-01',text:'Untrusted source'}),OpsError);});
test('approved discovery -> proposal -> pipeline -> follow-up -> agreement -> handoff',()=>{const s=initialState(),l=lead(s);const base={leadId:l.id};run(s,'stage',{...base,stage:'discovery'});assert.throws(()=>run(s,'proposal',{...base,price:800}),/Approve discovery/);run(s,'discovery',{...base,notes:'One form, one CRM, owner-reviewed draft. No automatic sending.'});run(s,'approve-discovery',{...base,notesHash:hash(l.notes)});run(s,'proposal',{...base,price:800});const p=l.drafts[0];assert.match(p.body,/Maintenance/);assert.throws(()=>run(s,'stage',{...base,stage:'proposal'}),/approved/);run(s,'approve-draft',{...base,draftId:p.id,version:1});run(s,'stage',{...base,stage:'proposal'});run(s,'schedule',{...base,dueAt:new Date(Date.now()+60000).toISOString(),nextAction:'Review before follow-up'});assert.throws(()=>run(s,'follow-up',base),/not due/);l.dueAt=new Date(Date.now()-1).toISOString();run(s,'follow-up',base);assert.equal(l.drafts.at(-1).kind,'follow-up');assert.throws(()=>run(s,'stage',{...base,stage:'won'}),/confirmed agreement/);run(s,'stage',{...base,stage:'won',agreementConfirmed:true});assert.equal(l.wonValue,800);run(s,'stage',{...base,stage:'handoff'});assert.equal(l.drafts.at(-1).kind,'handoff');});
test('opt-outs cancel all contact approvals, reminders and future preparation',()=>{const s=initialState(),l=lead(s);run(s,'reply',{leadId:l.id});run(s,'opt-out',{leadId:l.id});assert.equal(l.stage,'lost');assert.equal(l.dueAt,null);for(const action of ['reply','follow-up','outreach','proposal','schedule'])assert.throws(()=>run(s,action,{leadId:l.id}),/declined or opted out/);for(const action of ['send','publish','activate','commitment'])assert.throws(()=>run(s,action,{leadId:l.id}),/unavailable/);});
test('case study is public evidence only, truthful and gated',()=>{const s=initialState();assert.throws(()=>run(s,'case-study',{project:'inquiry-assistant'}),/approve/);run(s,'case-study',{project:'inquiry-assistant',evidenceApproved:true});assert.match(s.content[0].body,/sample|Sample/);assert.match(s.content[0].body,/No savings/);assert.equal(s.content[0].approvedVersion,null);run(s,'content-approve',{draftId:s.content[0].id,version:1});run(s,'content-edit',{draftId:s.content[0].id,body:'Edited truthful sample walkthrough'});assert.equal(s.content[0].approvedVersion,null);});
test('source attribution excludes sample records and never invents revenue or savings',()=>{const s=initialState(),l=lead(s);assert.equal(report(s).sources.length,0);l.sample=false;l.wonValue=800;l.events.push({type:'stage',at:new Date().toISOString(),detail:'won'});const r=report(s);assert.equal(r.sources[0].source,'referral');assert.equal(r.sources[0].recordedAgreementValue,800);assert.equal(r.estimatedSavings,null);assert.match(r.basis,/not collected revenue/);});
test('authenticated encrypted storage survives concurrent local writes and rejects tampering',async()=>{const directory=fs.mkdtempSync(path.join(os.tmpdir(),'buildzn-ops-test-'));process.env.OPS_LOCAL_STORE=path.join(directory,'state.enc');try{await Promise.all(Array.from({length:8},(_,i)=>transaction(s=>capture(s,{...input,email:`sample${i}@example.com`}))));assert.equal((await readState()).leads.length,8);const raw=encrypt(initialState());assert.equal(raw.includes('Sample Operations'),false);const parsed=JSON.parse(raw);parsed.tag.data=(parsed.tag.data[0]==='a'?'b':'a')+parsed.tag.data.slice(1);assert.throws(()=>decrypt(JSON.stringify(parsed)));assert.equal(decrypt(raw).version,1);}finally{fs.rmSync(directory,{recursive:true,force:true});delete process.env.OPS_LOCAL_STORE;}});
test('sessions expire, forged sessions fail, password check and CSRF reject unauthenticated origins',()=>{const s=makeSession(1000);assert.equal(validSession(s,1001),true);assert.equal(validSession(s,8*3600000+1001),false);assert.equal(validSession(s+'a',1001),false);const salt='sample-salt';process.env.OPS_PASSWORD_HASH=salt+':'+crypto.scryptSync('controlled-test-password',salt,64).toString('hex');assert.equal(passwordMatches('controlled-test-password'),true);assert.equal(passwordMatches('wrong'),false);assert.throws(()=>sameOrigin(new Request('https://buildzn.com/api/ops/action',{headers:{origin:'https://evil.example'}})),/origin/);});
test('remote storage simulated CAS conflict replays safely and refuses a public repository',async()=>{const originalFetch=global.fetch;process.env.OPS_STORE_REPO='sample/private-store';process.env.OPS_STORE_TOKEN='simulated-test-token';let state=initialState(),sha='first',putCalls=0;global.fetch=async(url,opts={})=>{if(String(url).endsWith('/sample/private-store'))return Response.json({private:true});if(opts.method==='PUT'){putCalls++;if(putCalls===1){sha='concurrent';return Response.json({message:'conflict'},{status:409});}const payload=JSON.parse(opts.body);assert.equal(payload.sha,sha);state=decrypt(Buffer.from(payload.content,'base64').toString());sha='saved';return Response.json({ok:true});}return Response.json({sha,content:Buffer.from(encrypt(state)).toString('base64')});};try{const key=crypto.randomUUID();await transaction(s=>command(s,'capture',input,key));assert.equal(state.leads.length,1);assert.equal(putCalls,2);await transaction(s=>command(s,'capture',input,key));assert.equal(state.leads.length,1);global.fetch=async()=>Response.json({private:false});await assert.rejects(()=>readState(),/private repository/);}finally{global.fetch=originalFetch;delete process.env.OPS_STORE_REPO;delete process.env.OPS_STORE_TOKEN;}});
test('an opt-out suppresses matching existing and future inquiry records',()=>{const s=initialState(),l=lead(s);const second=capture(s,{...input,message:'A second request from the same supplied contact.'});run(s,'reply',{leadId:second.leadId});run(s,'opt-out',{leadId:l.id});const l2=s.leads.find(l=>l.id===second.leadId);assert.equal(l2.optedOut,true);assert.equal(l2.drafts[0].approvedVersion,null);const third=capture(s,{...input,message:'Another inquiry after a recorded opt-out.'});assert.equal(s.leads.find(l=>l.id===third.leadId).stage,'lost');assert.throws(()=>run(s,'reply',{leadId:third.leadId}),/opted out/);});


test('scheduled follow-ups exclude samples and closed sales and consume reminders once',()=>{const s=initialState(),l=lead(s);l.sample=false;l.dueAt=new Date(Date.now()-1000).toISOString();const sampleId=capture(s,{...input,email:'other-sample@example.com'}).leadId;const sample=s.leads.find(x=>x.id===sampleId);sample.email='other-sample@example.com';sample.dueAt=l.dueAt;const wonId=capture(s,{...input,email:'won-sample@example.com'}).leadId;const won=s.leads.find(x=>x.id===wonId);won.sample=false;won.email='won-sample@example.com';won.stage='won';won.dueAt=l.dueAt;const key=crypto.randomUUID();command(s,'prepare-due-follow-ups',{excludeSamples:true},key,'scheduler');assert.equal(l.drafts.filter(d=>d.kind==='follow-up').length,1);assert.equal(l.dueAt,null);assert.equal(sample.drafts.length,0);assert.equal(won.drafts.length,0);command(s,'prepare-due-follow-ups',{excludeSamples:true},key,'scheduler');assert.equal(l.drafts.length,1);});

// Keep this fixture independent of the current encoder. A change that could
// strand existing AES-GCM snapshots must fail even if its own round trip works.
function legacyState(state) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from('ab'.repeat(32), 'hex'), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(state)), cipher.final()]);
  return JSON.stringify({ v: 1, iv: iv.toString('base64'), tag: {
    data: data.toString('base64'), tag: cipher.getAuthTag().toString('base64'),
  } });
}

function mockPrivateState(t, state) {
  const repo = 'sample/isolated-state';
  const base = 'https://api.github.com/repos/' + repo;
  process.env.OPS_STORE_REPO = repo;
  process.env.OPS_STORE_TOKEN = 'simulated-test-token';
  t.after(() => { delete process.env.OPS_STORE_REPO; delete process.env.OPS_STORE_TOKEN; });
  const remote = { raw: legacyState(state), private: true, writes: [], conflict: null };
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (url === base) return Response.json({ private: remote.private });
    const size = Buffer.byteLength(remote.raw);
    const sha = crypto.createHash('sha1').update('blob ' + size + '\0' + remote.raw).digest('hex');
    if (opts.method === 'PUT') {
      const body = JSON.parse(opts.body);
      remote.writes.push({ url, sha: body.sha, branch: body.branch });
      if (remote.conflict) {
        remote.raw = remote.conflict;
        remote.conflict = null;
        return Response.json({}, { status: 409 });
      }
      if (body.sha !== sha) return Response.json({}, { status: 409 });
      remote.raw = Buffer.from(body.content, 'base64').toString();
      return Response.json({ ok: true });
    }
    assert.equal(url, base + '/contents/state.enc?ref=main');
    return Response.json({ sha, size, encoding: 'base64', content: Buffer.from(remote.raw).toString('base64') });
  });
  return remote;
}

test('main state crosses 700 kB without losing an existing record or concurrent revision', async t => {
  const state = initialState();
  const first = lead(state);
  run(state, 'opt-out', { leadId: first.id });
  state.searchConsole = { csv: 'synthetic,é\n', range: 'fixture', importedAt: first.createdAt };
  state.searchConsole.csv += 'x'.repeat(520000 - Buffer.byteLength(JSON.stringify(state)));
  const remote = mockPrivateState(t, state);
  assert.ok(Buffer.byteLength(remote.raw) < 700000);
  const concurrent = structuredClone(state);
  concurrent.revision++;
  concurrent.dailyCalls['2026-01-01'] = 2;
  remote.conflict = legacyState(concurrent);
  const originalIV = JSON.parse(remote.conflict).iv;
  const key = crypto.randomUUID();
  const extra = { ...input, email: 'another@example.org', message: '例'.repeat(5000) };
  const save = () => transaction(s => command(s, 'capture', extra, key));
  const result = await save();
  assert.equal(remote.writes.length, 2);
  assert.notEqual(remote.writes[0].sha, remote.writes[1].sha);
  for (const write of remote.writes) {
    assert.equal(write.url, 'https://api.github.com/repos/sample/isolated-state/contents/state.enc');
    assert.equal(write.branch, 'main');
  }
  assert.ok(Buffer.byteLength(remote.raw) > 700000);
  assert.equal(JSON.parse(remote.raw).v, 1);
  assert.notEqual(JSON.parse(remote.raw).iv, originalIV);
  assert.equal(remote.raw.includes('another@example.org'), false);
  const saved = await readState();
  assert.equal(encryptedStateBytes(saved), Buffer.byteLength(remote.raw));
  assert.equal(saved.revision, concurrent.revision + 1);
  assert.equal(saved.leads.length, 2);
  assert.equal(saved.leads[1].id, result.leadId);
  assert.equal(saved.leads[1].message, extra.message);
  assert.deepEqual(saved.receipts[key].result, result);
  assert.equal(saved.audit.length, concurrent.audit.length + 1);
  assert.deepEqual(await save(), result);
  assert.deepEqual(await readState(), { ...saved, revision: saved.revision + 1 });
  saved.leads.pop();
  saved.audit.pop();
  delete saved.receipts[key];
  assert.deepEqual(saved, { ...concurrent, revision: concurrent.revision + 1 });
});

test('main state permits the largest v1 envelope under 900,000 bytes, then blocks overflow before PUT', async t => {
  const state = initialState();
  assert.equal(STATE_MAX_BYTES, 900000);
  assert.equal(LEAD_LIMIT, 500);
  state.searchConsole = { csv: '', range: 'fixture', importedAt: '2026-01-01' };
  // AES-GCM preserves plaintext size. Each three bytes add four base64 characters.
  const envelope = JSON.parse(legacyState(state));
  envelope.tag.data = '';
  const overhead = Buffer.byteLength(JSON.stringify(envelope));
  const capacity = Math.floor((900000 - overhead) / 4) * 3;
  state.searchConsole.csv = 'x'.repeat(capacity - Buffer.byteLength(JSON.stringify(state)));
  const remote = mockPrivateState(t, state);
  await transaction(() => {});
  const lastGood = remote.raw;
  assert.equal(encryptedStateBytes({ ...state, revision: 1 }), Buffer.byteLength(lastGood));
  assert.ok(Buffer.byteLength(lastGood) <= 900000 && Buffer.byteLength(lastGood) > 899996);
  await assert.rejects(transaction(s => { s.searchConsole.csv += 'x'; }), error =>
    error instanceof OpsError && error.status === 503 && /storage limit/i.test(error.message));
  assert.equal(remote.writes.length, 1);
  assert.equal(remote.raw, lastGood);
  assert.deepEqual(await readState(), { ...state, revision: 1 });
});

test('public repository and corrupted v1 state both fail before modification or PUT', async t => {
  const remote = mockPrivateState(t, initialState());
  const mutation = t.mock.fn();
  remote.private = false;
  await assert.rejects(transaction(mutation), /private repository/);
  remote.private = true;
  const bad = JSON.parse(remote.raw);
  const tag = Buffer.from(bad.tag.tag, 'base64');
  tag[0] ^= 1;
  bad.tag.tag = tag.toString('base64');
  remote.raw = JSON.stringify(bad);
  await assert.rejects(transaction(mutation));
  assert.equal(mutation.mock.callCount(), 0);
  assert.equal(remote.writes.length, 0);
});
