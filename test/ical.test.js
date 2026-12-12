import test from 'node:test';
import assert from 'node:assert/strict';
import { studyCalendar } from '../src/ical.js';

const block = {
  id: 'auto-1', title: 'Reading reflection',
  startAt: '2026-11-01T01:15:00-05:00', endAt: '2026-11-01T01:45:00-06:00'
};
const plan = { planId: 'example-plan', revision: 3, blocks: [block], now: '2026-10-30T08:01:02.789-05:00' };
const unfold = text => text.replace(/\r\n /g, '');
const uids = text => [...unfold(text).matchAll(/^UID:(.+)$/gm)].map(match => match[1]);

test('an exported block spans both occurrences of a repeated local hour', () => {
  const file = studyCalendar(plan);
  assert.match(file, /^BEGIN:VCALENDAR\r\n/);
  assert.match(file, /\r\nVERSION:2\.0\r\n/);
  assert.match(file, /\r\nPRODID:.+\r\n/);
  assert.match(file, /\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n$/);
  assert.doesNotMatch(file.replaceAll('\r\n', ''), /[\r\n]/);
  for (const line of ['DTSTAMP:20261030T130102Z', 'SEQUENCE:3', 'DTSTART:20261101T061500Z',
    'DTEND:20261101T074500Z', 'SUMMARY:Reading reflection']) {
    assert.ok(file.split('\r\n').includes(line), line);
  }
});

test('event identities stay stable on edit and differ between blocks and copied plans', () => {
  const file = studyCalendar({ ...plan, blocks: [block, { ...block, id: 'auto-2' }] });
  const [first, second] = uids(file);
  assert.equal(file.match(/^BEGIN:VEVENT$/gm).length, 2);
  assert.equal(uids(file).length, 2);
  assert.match(first, /^[A-Za-z0-9-]{1,254}$/);
  assert.notEqual(first, second);
  const edited = studyCalendar({ ...plan, revision: 4, blocks: [{ ...block, title: 'Changed', endAt: '2026-11-01T08:00:00Z' }] });
  assert.equal(uids(edited)[0], first);
  assert.match(edited, /^SEQUENCE:4$/m);
  assert.notEqual(uids(studyCalendar({ ...plan, planId: 'copy' }))[0], first);
});

test('titles round-trip across UTF-8 folds without adding fields or leaking unrelated data', () => {
  const title = 'a'.repeat(66) + '中文📘'.repeat(22);
  const file = studyCalendar({
    ...plan, planId: 'private-plan', name: 'Private name',
    blocks: [{ ...block, id: 'private-id', title: title + ': A,B;C\\D\r\nATTENDEE:test\nX\rY\0', url: 'https://example.com' }]
  });
  for (const line of file.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.ok(unfold(file).split('\r\n').includes(`SUMMARY:${title}: A\\,B\\;C\\\\D\\nATTENDEE:test\\nX\\nY`));
  assert.doesNotMatch(unfold(file), /^ATTENDEE:|private-|Private name|https:|\0|�/m);
});

test('an empty selection cannot create a component-free calendar', () => {
  assert.throws(() => studyCalendar({ ...plan, blocks: [] }), RangeError);
});

test('a revision cannot inject a property or overflow the calendar integer range', () => {
  for (const revision of ['1\r\nURL:example', -1, 2147483648]) {
    assert.throws(() => studyCalendar({ ...plan, revision }), RangeError);
  }
});
