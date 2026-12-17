import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getAllPosts, getPostBySlug, getPublishedPosts } from '../.test-build/lib/posts.js';
import { articleSearchText, renderMarkdown } from '../.test-build/lib/markdown.js';

test('search sees only published article bodies and keeps the posts API metadata-only', () => {
  const posts = getAllPosts();
  const published = getPublishedPosts();
  assert.deepEqual(published.map(p => p.slug), posts.map(p => p.slug));
  assert.ok(posts.every(p => !('content' in p) && !('bodyText' in p)));
  for (const post of published) assert.ok(articleSearchText(post.content).length > 0, post.slug);
});

test('article search includes nested link labels, table cells and code without hidden URLs', () => {
  const text = articleSearchText([
    '## Example heading', '', '- **Check** [delivery status](https://example.invalid/hidden-target)', '',
    '| Event |', '| --- |', '| Reconciliation |', '', 'Use `referenceId`.', '', '```js', 'const sampleCode = 1;', '```',
  ].join('\n'));
  for (const term of ['Example heading', 'Check', 'delivery status', 'Reconciliation', 'Use referenceId.', 'sampleCode']) {
    assert.ok(text.includes(term), term);
  }
  assert.doesNotMatch(text, /hidden-target|example\.invalid/);
});

test('quarantined articles and redirected duplicates are not public', () => {
  const slugs = getAllPosts().map(p => p.slug);
  for (const slug of ['fixing-claude-opus-55-video-api-drift-40-scene-consistency', 'how-i-cut-llm-costs-90-with-multi-llm-chatroom-cli-agents', 'flutter-vs-react-native-ai-apps-my-2026-take']) {
    assert.equal(getPostBySlug(slug), null);
    assert.ok(!slugs.includes(slug));
  }
  assert.ok(!slugs.includes('flutter-vs-react-native-ai-app-2026-pick-the-right-stack'));
  assert.ok(slugs.includes('ai-workflow-scope-human-review'));
  assert.deepEqual(slugs.sort(), [
    'agent-kill-boundary', 'ai-blog-writer-duplicate-topics', 'ai-workflow-scope-human-review',
    'automation-operating-costs', 'automation-validation-before-export', 'check-csv-before-hubspot-import',
    'crm-record-id-email-conflict', 'find-duplicate-invoices-in-excel', 'hubspot-import-blank-column-header',
    'hubspot-import-missing-company-associations', 'hubspot-import-multiple-email-addresses',
    'invoice-total-does-not-match-csv', 'meta-leads-not-showing-in-crm', 'meta-leads-not-showing-in-google-sheets',
    'n8n-success-missing-lead',
    'n8n-webhook-not-working',
  ]);
});
test('both Meta lead guides link to each other, the free audit and the $99 investigation', () => {
  const guides = ['meta-leads-not-showing-in-crm', 'meta-leads-not-showing-in-google-sheets'];
  for (const [i, slug] of guides.entries()) {
    const html = renderMarkdown(getPostBySlug(slug).content);
    assert.ok(html.includes('href="/blog/' + guides[1 - i] + '"'), slug);
    assert.ok(html.includes('href="/tools/meta-lead-delivery-audit"'), slug);
    assert.ok(html.includes('href="/tools/meta-lead-delivery-audit#investigation">$99 investigation</a>'), slug);
  }
});

test('drafts, invalid dates and traversal paths cannot be served', () => {
  const file = 'content/posts/editorial-test-fixture.md';
  try {
    fs.writeFileSync(file, '---\ntitle: Draft\ndate: "2026-10-01"\nstatus: draft\n---\nNot published');
    assert.equal(getPostBySlug('editorial-test-fixture'), null);
    fs.writeFileSync(file, '---\ntitle: Invalid\ndate: invalid\nstatus: published\nreviewed: true\n---\nNot published');
    assert.equal(getPostBySlug('editorial-test-fixture'), null);
    assert.equal(getPostBySlug('../../README'), null);
  } finally { fs.rmSync(file, { force: true }); }
});
test('unsafe markdown HTML and destinations do not execute', () => {
  const html = renderMarkdown('<script>alert(1)</script>\n\n[unsafe](javascript:alert%281%29)\n\n[safe](https://www.buildzn.com/#contact)\n\n![unsafe](data:text/html;base64,abc)');
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('href="javascript:'));
  assert.ok(!html.includes('src="data:'));
  assert.ok(html.includes('href="https://www.buildzn.com/#contact"'));
});
test('published articles have clean metadata and commercial destinations', () => {
  for (const post of getAllPosts()) {
    const article = getPostBySlug(post.slug);
    assert.ok(post.title && post.excerpt && !Number.isNaN(Date.parse(post.date)), post.slug);
    assert.ok(!/https?:\/\/(?:yourwebsite\.com|your-calendly-link\.com|example\.com\/book-umair-call)/.test(article.content), post.slug);
    assert.ok(!/^# /m.test(article.content), `Duplicate H1: ${post.slug}`);
  }
});

test('portfolio evidence separates interactive sample flows from documented builds',()=>{
 const projects=JSON.parse(fs.readFileSync('content/business/projects.json','utf8'));
 assert.equal(projects.filter(p=>p.kind==='demo').length,3);assert.equal(projects.filter(p=>p.kind==='build').length,5);
 for(const project of projects) {
  assert.ok(project.limitations && project.scope && project.proof,project.slug);assert.ok(fs.existsSync('public'+project.image),project.slug);
  if(project.kind==='demo') { assert.ok(project.sources.some(s=>s.url.endsWith('/lib/demos.ts')),project.slug);assert.ok(project.sources.some(s=>s.url.endsWith('/app/components/DemoWorkbench.tsx')),project.slug);assert.ok(!Number.isNaN(Date.parse(project.capturedAt)),project.slug); }
  if(project.kind==='build') {assert.ok(project.sources.length>0,project.slug);assert.match(project.label,/^(Public-source|Own-system) technical walkthrough$/,project.slug);for(const source of project.sources) assert.match(source.url,/^https:\/\/github.com\/umair24171\//);}
 }
});

test('wide article examples remain keyboard scrollable without losing table semantics', () => {
  const html = renderMarkdown('```sh\ncurl --request POST https://example.invalid/sample\n```\n\n| Cost | Amount |\n| --- | --- |\n| Example | $2 |');
  assert.match(html, /<pre tabindex="0" role="region" aria-label="Code example">/);
  assert.match(html, /<div class="table-scroll" tabindex="0" role="region" aria-label="Data table"><table>/);
  assert.match(html, /<th>Cost<\/th>/);
});

test('reviewed mapping guides use the exact sample headings and lead to a valid CRM sample', () => {
  for (const slug of ['hubspot-import-blank-column-header', 'hubspot-import-multiple-email-addresses']) {
    const post = getPostBySlug(slug);
    const html = renderMarkdown(post.content);
    assert.equal(post.reviewed, true);
    assert.ok(html.includes('href="/tools/csv-column-mapper"'));
    assert.ok(html.includes('href="/products/crm-import-preflight#sample"'));
    assert.ok(html.includes('https://knowledge.hubspot.com/'));
    assert.ok(html.includes('Changed export') || html.includes('Two emails'));
  }
});
