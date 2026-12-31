import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {courseCount, publicDays, selectDays, updateProfile, windowDates} from './refresh.mjs';

test('count distinct catalog IDs and reject unreadable or incomplete catalogs', () => {
  const encode = data => gzipSync(JSON.stringify(data)).toString('base64');
  assert.equal(courseCount(encode([{id:'A'}, {id:'B'}, {id:'A'}])), 2);
  for (const rows of [[], {}, [null], [{id:''}], [{id:'A'}, {}]]) {
    assert.throws(() => courseCount(encode(rows)), /course IDs/);
  }
  assert.throws(() => courseCount('unavailable'));
});

test('read by cell ID, including zero, one and thousands across a year boundary', () => {
  const dates = windowDates(new Date('2027-01-02T00:00:00Z'));
  assert.equal(dates[0], '2026-12-06');
  assert.equal(dates.length, 28);
  const entries = publicDays(
    '<td id="a" data-date="2027-01-02"></td><td data-date="2026-12-31" id="b"></td>' +
    '<td data-date="2027-01-01" id="c"></td>' +
    '<tool-tip for="c">No contributions on January 1st.</tool-tip>' +
    '<tool-tip for="a">1 contribution on January 2nd.</tool-tip>' +
    '<tool-tip for="b">1,002 contributions on December 31st.</tool-tip>');
  assert.deepEqual(selectDays(entries, dates.slice(-3)).map(d => d.contributionCount), [1002, 0, 1]);
  assert.throws(() => selectDays(entries, dates), /Missing/);
  assert.throws(() => selectDays([...entries, entries[0]], dates), /Duplicate/);
});

test('refresh all published sizes, keep stable links and skip identical writes', t => {
  const temp = mkdtempSync(join(tmpdir(), 'profile-test-'));
  t.after(() => rmSync(temp, {recursive:true, force:true}));
  const read = path => readFileSync(join(temp, path), 'utf8');
  for (const path of ['README.md', 'GPAway.md', 'leaves', 'plates']) {
    cpSync(new URL('../' + path, import.meta.url), join(temp, path), {recursive:true});
  }
  const days = windowDates(new Date('2027-01-01T10:00:00Z')).map(date => ({date, contributionCount:1}));
  updateProfile(days, 5678, temp);
  const first = read('README.md');
  assert.match(first, /28 contributions across 28 days/);
  assert.match(first, /5,678 distinct course codes/);
  assert.match(read('GPAway.md'), /5,678 distinct course codes/);
  for (const size of ['small','reading','wide']) {
    assert.match(read('leaves/' + size + '/gpaway.svg'), />5,678<\/tspan>/);
    assert.match(read('leaves/' + size + '/annales.svg'), /28 contributions across 28 days/);
  }
  assert.deepEqual(updateProfile(days, 5678, temp), []);
  days.at(-1).contributionCount++;
  const changed = updateProfile(days, 5678, temp);
  assert.equal(changed.length, 4);
  const second = read('README.md');
  assert.match(second, /29 contributions across 28 days/);
  const versions = text => text.match(/[\w/-]+\.svg\?v=[\da-f]+/g);
  const updated = versions(second).filter(url => !versions(first).includes(url));
  assert.equal(updated.length, 3);
  assert.ok(updated.every(url => url.includes('/annales.svg?')));
  assert.throws(() => updateProfile(days.slice(1), 1111, temp));
  assert.throws(() => updateProfile(days, 0, temp));
  assert.equal(read('README.md'), second);
  assert.deepEqual(updateProfile(days, 5678, temp), []);
});
