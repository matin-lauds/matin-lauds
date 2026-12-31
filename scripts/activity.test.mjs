import assert from 'node:assert/strict';
import test from 'node:test';
import {renderActivity} from './activity.mjs';

function calendar(start, counts = {}, length = 28) {
  return Array.from({length}, (_, index) => ({
    date: new Date(Date.parse(start) + index * 86400000).toISOString().slice(0, 10),
    contributionCount: counts[index] ?? 0,
  }));
}

test('the latest 28 days share the same visible interval and totals across layouts', () => {
  const days = calendar('2026-12-18', {0: 999, 2: 1, 15: 7, 29: 5}, 30);
  const output = renderActivity(days);
  assert.match(output.alt, /December 20, 2026 to January 16, 2027/);
  assert.match(output.alt, /13 contributions across 3 days/);
  assert.match(output.alt, /January 2 led with 7 contributions/);
  for (const svg of [output.wide, output.reading, output.small]) {
    assert.ok(svg.includes('<title>' + output.alt + '</title>'));
    assert.ok(svg.includes('20 DEC 2026 – 16 JAN 2027'));
    const labels = [...svg.matchAll(/<title>(\d{4}-\d\d-\d\d) · (\d+) contribution/g)];
    assert.deepEqual(labels.map(m => [m[1], Number(m[2])]), days.slice(-28).map(d => [d.date, d.contributionCount]));
    assert.equal((svg.match(/class="bar"/g) || []).length, 28);
    assert.equal((svg.match(/fill="#bf6244"/g) || []).length, 1);
    assert.match(svg, /prefers-reduced-motion:no-preference/);
    assert.doesNotMatch(svg, /class="ray"|translateX/);
  }
});

test('zero activity has no spurious peak and the leap day is counted once', () => {
  const output = renderActivity(calendar('2024-02-14'));
  assert.match(output.alt, /February 14 to March 12, 2024.*0 contributions\.$/);
  assert.doesNotMatch(output.small, /NaN|Infinity|#bf6244|led with|tied at/);
  const one = renderActivity(calendar('2024-02-14', {15: 1}));
  assert.match(one.alt, /1 contribution across 1 day\. February 29 led with 1 contribution\./);
});

test('every tied peak is marked and same-month headings omit redundant dates', () => {
  const output = renderActivity(calendar('2026-10-02', {3: 12, 9: 12, 13: 12, 27: 2}));
  assert.match(output.alt, /38 contributions across 4 days\. 3 days tied at 12 contributions/);
  assert.match(output.reading, /02 – 29 OCT 2026/);
  assert.equal(output.wide.match(/fill="#bf6244"/g).length, 3);
});

test('large totals retain exact digits and the date moves below the total', () => {
  const n = Number.MAX_SAFE_INTEGER;
  const {alt, wide, reading, small} = renderActivity(calendar('2026-12-20', {0: n, 1: n, 27: 1}));
  assert.match(alt, /18,014,398,509,481,983 contributions/);
  for (const svg of [wide, reading, small]) {
    const total = svg.match(/<text x="\d+" y="(\d+)"[^>]+>18,014,398,509,481,983 contributions<\/text>/);
    const date = svg.match(/<text x="\d+" y="(\d+)"[^>]+>20 DEC 2026 – 16 JAN 2027<\/text>/);
    assert.ok(Number(date[1]) - Number(total[1]) >= 45);
  }
});

test('a partial, invalid, duplicated or unordered calendar cannot replace a valid one', () => {
  const days = calendar('2026-02-01');
  assert.throws(() => renderActivity(days.slice(1)), /28/);
  assert.throws(() => renderActivity(days.toReversed()), /chronological/);
  for (const invalid of [
    {date: '2026-02-02'}, {date: '2026-02-29'}, {date: '<script>'},
    {contributionCount: -1}, {contributionCount: 1.1}, {contributionCount: '1'},
    {contributionCount: Infinity}, {contributionCount: Number.MAX_SAFE_INTEGER + 1},
  ]) {
    assert.throws(() => renderActivity([{...days[0], ...invalid}, ...days.slice(1)]));
  }
});
