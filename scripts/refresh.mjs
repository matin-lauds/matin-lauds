import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {renderActivity} from './activity.mjs';

const owner = 'matin-lauds';
const raw = 'https://raw.githubusercontent.com/' + owner;
const catalog = raw + '/GPAway/main/scripts/course-catalog.json.gz.b64';
const assets = raw + '/' + owner + '/main/';
const root = fileURLToPath(new URL('../', import.meta.url));
const layouts = ['wide', 'reading', 'small'];

export function courseCount(encoded) {
  const data = gunzipSync(Buffer.from(encoded, 'base64'), {maxOutputLength: 32 * 1024 * 1024});
  const rows = JSON.parse(data);
  if (!Array.isArray(rows) || !rows.length ||
      rows.some(row => typeof row?.id !== 'string' || !row.id.trim())) {
    throw new Error('Missing course IDs in the published catalog');
  }
  return new Set(rows.map(row => row.id.trim())).size;
}

export function windowDates(now) {
  return Array.from({length: 28}, (_, i) =>
    new Date(now.getTime() - (27 - i) * 86400000).toISOString().slice(0, 10));
}

export function selectDays(entries, dates) {
  const byDate = new Map(entries.map(d => [d.date, d.contributionCount]));
  if (byDate.size !== entries.length) throw new Error('Duplicate calendar date');
  return dates.map(date => {
    const contributionCount = byDate.get(date);
    if (!Number.isSafeInteger(contributionCount) || contributionCount < 0)
      throw new Error('Missing or invalid contribution count for ' + date);
    return {date, contributionCount};
  });
}

// Local runs need no token. Match tooltips to cells by ID, never by display order.
export function publicDays(html) {
  const counts = new Map();
  for (const match of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|\d[\d,]*) contributions?\b/gi)) {
    counts.set(match[1], match[2].toLowerCase() === 'no' ? 0 : Number(match[2].replaceAll(',', '')));
  }
  const entries = [];
  for (const [tag] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const date = tag.match(/data-date="([^"]+)"/)[1];
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    entries.push({date, contributionCount: counts.get(id)});
  }
  return entries;
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(25000),
    ...options,
    headers: {'User-Agent': 'matin-lauds-profile', 'Accept-Language': 'en-US', ...options.headers},
  });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' fetching ' + url);
  return response;
}

async function calendar(dates) {
  // The workflow uses only its repository token, never a personal access token.
  if (process.env.PROFILE_TOKEN) {
    const query = 'query($login: String!, $from: DateTime!, $to: DateTime!) {' +
      ' user(login: $login) { contributionsCollection(from: $from, to: $to) {' +
      ' contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }';
    const variables = {login: owner, from: dates[0] + 'T00:00:00Z', to: dates.at(-1) + 'T23:59:59Z'};
    try {
      const res = await request('https://api.github.com/graphql', {
        method: 'POST',
        headers: {Authorization: 'Bearer ' + process.env.PROFILE_TOKEN, 'Content-Type': 'application/json'},
        body: JSON.stringify({query, variables}),
      });
      const {data, errors} = await res.json();
      if (errors?.length) throw new Error('GraphQL could not read contributions');
      const {weeks} = data.user.contributionsCollection.contributionCalendar;
      return selectDays(weeks.flatMap(week => week.contributionDays), dates);
    } catch {
      console.warn('GitHub API unavailable. Checking the public contribution calendar.');
    }
  }
  const res = await request('https://github.com/users/' + owner + '/contributions');
  return selectDays(publicDays(await res.text()), dates);
}

function replaceOnce(text, pattern, replacement) {
  if (Array.from(text.matchAll(pattern)).length !== 1) throw new Error('Expected one match for ' + pattern);
  return text.replace(pattern, replacement);
}

// Version each image by its bytes so unchanged images stay cached across updates.
export function updateProfile(days, count, directory = root) {
  if (!Number.isSafeInteger(count) || count < 1) throw new Error('Invalid catalog size');
  const total = count.toLocaleString('en-US');
  const chart = renderActivity(days);
  const read = path => readFileSync(join(directory, path), 'utf8');
  const files = new Map();
  for (const layout of layouts) {
    const base = 'leaves/' + layout + '/';
    files.set(base + 'annales.svg', chart[layout]);
    const page = base + 'gpaway.svg';
    files.set(page, replaceOnce(read(page), /<tspan id="course-count">[\d,]+<\/tspan>/g,
      '<tspan id="course-count">' + total + '</tspan>'));
  }
  const amount = /[\d,]+ distinct course codes/g;
  files.set('GPAway.md', replaceOnce(read('GPAway.md'), amount, total + ' distinct course codes'));
  let markdown = replaceOnce(read('README.md'), amount, total + ' distinct course codes');
  markdown = replaceOnce(markdown, /(\/wide\/annales\.svg[^>\n]*alt=")[^"]*"/g, '$1' + chart.alt + '"');
  const urls = /https:\/\/raw\.githubusercontent\.com\/matin-lauds\/matin-lauds\/main\/(leaves\/(?:wide|small|reading)\/[a-z-]+\.svg|plates\/[a-z-]+\.jpg)(?:\?v=[a-f0-9]+)?/g;
  const linked = new Set();
  markdown = markdown.replace(urls, (_, path) => {
    linked.add(path);
    const content = files.get(path) ?? readFileSync(join(directory, path));
    return assets + path + '?v=' + createHash('sha256').update(content).digest('hex').slice(0, 12);
  });
  for (const path of files.keys()) {
    if (path.endsWith('.svg') && !linked.has(path)) throw new Error('Missing profile image ' + path);
  }
  files.set('README.md', markdown);

  // Validate both sources and all targets before changing any file.
  const changed = [...files].filter(([path, contents]) => read(path) !== contents);
  for (const [path, contents] of changed) writeFileSync(join(directory, path), contents);
  return changed.map(([path]) => path);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [days, count] = await Promise.all([
    calendar(windowDates(new Date())),
    request(catalog).then(res => res.text()).then(courseCount),
  ]);
  const changed = updateProfile(days, count);
  console.log('Course codes:', count, '· Last day (UTC):', days.at(-1).date, '· Files updated:', changed.length);
}
