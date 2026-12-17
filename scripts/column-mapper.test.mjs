import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { predict, samples, mapHeaders, planIssue, planCSV } = require('../.test-build/lib/column-mapper.js');

test('classifier generalizes to unseen English headings and abstains on ambiguous or unrelated labels', () => {
  // Authored holdouts. None of these strings appear in the training set.
  const fixtures = [
    ['Client first name', 'First name'], ['customer_last_name', 'Last name'],
    ['Cust Surname', 'Last name'], ['primary_business_email', 'Email'],
    ['Customer E-mail address', 'Email'], ['office_telephone', 'Phone'],
    ['business_mobile', 'Mobile phone'], ['primary company name', 'Company'],
    ['job_position', 'Job title'], ['official website url', 'Website'],
    ['office_city', 'City'], ['Country of Residence', 'Country'],
    ['residential ZIP Code', 'Postal code'], ['Full Name', null],
    ['email phone', null], ['Favorite color', null], ['customer status', null],
    ['Last or first?', null], ['Order total', null],
  ];
  for (const [label, field] of fixtures) assert.equal(predict(label), field, label);
});

test('the two-email example requires decisions and exports those decisions in the original order', () => {
  const plan = mapHeaders(samples['Two emails']);
  assert.deepEqual(plan.map(row => row.field), ['First name', 'Last name', 'Review', 'Review', 'Review']);
  assert.match(plan[2].reason, /primary Email/);
  assert.match(plan[4].reason, /external ID/);
  assert.throws(() => planCSV(plan), /Review/);
  plan[2].field = plan[3].field = 'Email';
  plan[4].field = 'Skip';
  assert.match(planIssue(plan), /once/);
  plan[3].field = 'Additional email addresses';
  const rows = planCSV(plan).trim().split('\r\n');
  assert.equal(rows.length, 6);
  assert.match(rows[3], /^"3","Work Email","Email"/);
  assert.match(rows[4], /^"4","Personal Email","Additional email addresses"/);
  assert.match(rows[5], /^"5","External ID","Skip"/);
});

test('blank and repeated headers keep positions and must be reviewed', () => {
  const plan = mapHeaders(samples['Changed export']);
  assert.deepEqual(plan.map(row => row.field), ['Company', 'Review', 'Review', 'Review', 'Job title']);
  assert.match(plan[1].reason, /Repeated/);
  assert.match(plan[2].reason, /Blank/);
  assert.match(plan[3].reason, /Repeated/);
  plan[2].field = 'Email';
  assert.match(planIssue(plan), /blank/);
  assert.deepEqual(mapHeaders('Email, E-MAIL').map(row => row.field), ['Review', 'Review']);
});

test('role addresses, IDs, alternate emails and consent flags never get automatic approval', () => {
  for (const heading of ['Other email', 'Company ID', 'externalId', 'Record ID', 'owner_email', 'Rep Email', 'Assistant Email',
    'Mobile opt in', 'Email status', 'email unsubscribe', 'Email Consent', 'Mailing Address', 'Company Domain Name']) {
    assert.equal(mapHeaders(heading)[0].field, 'Review', heading);
  }
  const plan = mapHeaders('Email,Company');
  plan[0].field = 'Additional email addresses';
  assert.match(planIssue(plan), /primary Email/);
  plan[0].field = plan[1].field = 'Skip';
  assert.match(planIssue(plan), /at least one/);
});

test('quoted, pasted and reordered headings survive roundtrip, including empty final column', () => {
  const plan = mapHeaders('\uFEFF"Example, ""legacy""",Company Name,First Name,\r\n');
  assert.deepEqual(plan.map(row => row.header), ['Example, "legacy"', 'Company Name', 'First Name', '']);
  plan[0].field = plan[3].field = 'Skip';
  assert.match(planCSV(plan), /"1","Example, ""legacy""","Skip"/);
  assert.deepEqual(mapHeaders('Contact email\tFirst Name\tLast Name\t\r\n').map(row => row.field),
    ['Email', 'First name', 'Last name', 'Review']);
  assert.equal(mapHeaders('Client, Company Name,work email')[2].field, 'Email');
});

test('reject extra rows, malformed or oversized CSV, addresses and formula-like headers', () => {
  for (const input of ['', ' , , ', 'x\ny', 'a,b\r\nc,d', '"abc,d', 'a"b,c', '"a"b,c', 'Email;Company', 'x'.repeat(97),
    'a,'.repeat(64) + 'z', 'x'.repeat(4097), 'contact@example.com', '  =1+1,abc', '"=cmd",email', '+3,first', '-1,x', '＝1,b', '\u200b=2,x']) {
    assert.throws(() => mapHeaders(input), Error, input);
  }
  assert.throws(() => planCSV([{ header: '=1', field: 'Email', reason: '' }]), /Unsafe/);
});
