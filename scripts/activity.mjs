// Keep the profile's outlined heading independent of locally installed fonts.
const heading = '<path transform="translate(18 0)" d="M345 532L345 604L1037 604L1037 532ZM1315 80L1469 33L1469 0L921 0L921 33L1099 78L615 1195L655 1197L216 82L397 33L397 0L-18 0L-18 33L135 84L672 1419L726 1419Z"/><path transform="translate(1371 0)" d="M584 988Q678 988 736 968Q794 948 821 917Q848 885 848 849Q848 819 836 796Q823 773 800 761Q777 749 747 749Q732 749 713 767Q693 784 670 810Q646 835 619 861Q591 887 560 905Q529 922 494 922Q429 922 376 884Q322 846 291 767Q260 687 260 563Q260 412 300 314Q339 216 415 169Q490 121 599 121Q671 121 738 151Q804 180 854 240L872 222Q816 134 759 81Q701 27 638 4Q574 -20 500 -20Q377 -20 281 38Q184 95 129 204Q74 312 74 463Q74 575 111 671Q147 766 215 837Q283 908 377 948Q470 988 584 988Z"/><path transform="translate(2240 0)" d="M347 258Q347 187 392 151Q436 115 512 115Q553 115 599 123Q645 130 704 148L704 112Q621 60 567 32Q513 3 473 -8Q433 -20 391 -20Q328 -20 277 6Q226 32 195 87Q164 142 164 229L164 832L42 912L42 929Q56 939 78 953Q99 967 127 986Q154 1004 187 1026Q219 1048 255 1072Q291 1096 330 1122L347 1122L347 934ZM282 861L282 967L675 967L658 861Z"/><path transform="translate(2905 0)" d="M271 1190Q210 1190 174 1231Q138 1272 138 1325Q138 1379 174 1417Q210 1454 271 1454Q333 1454 368 1417Q403 1379 403 1325Q403 1272 368 1231Q333 1190 271 1190ZM379 994L377 809L377 67L521 31L521 0L50 0L50 31L193 67L193 795Q182 804 160 819Q138 833 110 850Q81 867 50 883L50 906L369 994Z"/><path transform="translate(3412 0)" d="M964 899L582 -23L536 -23L112 889L-14 931L-14 967L452 967L452 931L313 893L640 175L604 174L882 898L745 931L745 967L1078 967L1078 931Z"/><path transform="translate(4463 0)" d="M271 1190Q210 1190 174 1231Q138 1272 138 1325Q138 1379 174 1417Q210 1454 271 1454Q333 1454 368 1417Q403 1379 403 1325Q403 1272 368 1231Q333 1190 271 1190ZM379 994L377 809L377 67L521 31L521 0L50 0L50 31L193 67L193 795Q182 804 160 819Q138 833 110 850Q81 867 50 883L50 906L369 994Z"/><path transform="translate(4974 0)" d="M347 258Q347 187 392 151Q436 115 512 115Q553 115 599 123Q645 130 704 148L704 112Q621 60 567 32Q513 3 473 -8Q433 -20 391 -20Q328 -20 277 6Q226 32 195 87Q164 142 164 229L164 832L42 912L42 929Q56 939 78 953Q99 967 127 986Q154 1004 187 1026Q219 1048 255 1072Q291 1096 330 1122L347 1122L347 934ZM282 861L282 967L675 967L658 861Z"/><path transform="translate(5641 0)" d="M658 184L559 -36L121 889L-5 931L-5 967L460 967L460 931L322 893ZM239 -486Q178 -486 139 -454Q99 -423 99 -365Q99 -336 109 -317Q119 -298 136 -288Q152 -278 168 -278Q184 -278 204 -288Q223 -299 250 -310Q276 -321 310 -321Q348 -321 378 -309Q407 -297 432 -264Q457 -232 483 -171L575 53L622 172L867 899L726 931L726 967L1072 967L1072 931L952 899L549 -172Q503 -292 456 -360Q409 -429 356 -457Q303 -486 239 -486Z"/>';

const styles = `text{font-family:Georgia,"Times New Roman",serif}
.sans{font-family:Arial,Helvetica,sans-serif}
@media(prefers-reduced-motion:no-preference){
  .bar{animation:rise 1.12s cubic-bezier(.2,.67,.28,1) backwards,tint 6s ease-in-out infinite}
  @keyframes rise{from{transform:scaleY(.79)}}
  @keyframes tint{0%,28%,100%{filter:none}8%{fill:#d87951}}
}`;

const layouts = {
  wide:    {width:1200, height:756, margin:104, body:28,   leading:46, total:43, totalY:424, baseline:604, barHeight:122, tick:22},
  reading: {width:850,  height:810, margin:86,  body:31,   leading:50, total:45, totalY:478, baseline:658, barHeight:134, tick:24},
  small:   {width:610,  height:919, margin:54,  body:33.5, leading:53, total:46, totalY:530, baseline:763, barHeight:130, tick:27},
};
const months = 'January February March April May June July August September October November December'.split(' ');
const count = value => value.toLocaleString('en-US') + (value === 1 || value === 1n ? ' contribution' : ' contributions');
const rounded = n => Number(n.toFixed(3));

function recentDays(days) {
  if (!Array.isArray(days) || days.length < 28) throw new RangeError('Expected 28 consecutive calendar days');
  let previous;
  return Array.from(days.slice(-28), item => {
    const {date, contributionCount: n} = item ?? {};
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new TypeError('Expected YYYY-MM-DD');
    const time = Date.parse(date + 'T00:00:00Z');
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date)
      throw new RangeError('Invalid calendar date');
    if (previous !== undefined && time - previous !== 86400000)
      throw new RangeError('Expected consecutive dates in chronological order');
    if (!Number.isSafeInteger(n) || n < 0) throw new TypeError('Expected a nonnegative integer contributionCount');
    previous = time;
    const [year, mm, dd] = date.split('-');
    const month = months[Number(mm) - 1];
    return {date, year, month, abbr: month.slice(0, 3).toUpperCase(), dd, label: month + ' ' + Number(dd), n};
  });
}

function describe(days) {
  const first = days[0], last = days.at(-1);
  const sameYear = first.year === last.year, sameMonth = first.month === last.month;
  const start = first.label + (sameYear ? '' : ', ' + first.year);
  const end = (sameMonth ? Number(last.dd) : last.label) + ', ' + last.year;
  const left = first.dd + (sameMonth ? '' : ' ' + first.abbr) + (sameYear ? '' : ' ' + first.year);
  const range = `${left} – ${last.dd} ${last.abbr} ${last.year}`;
  const total = count(days.reduce((sum, d) => sum + BigInt(d.n), 0n));
  const active = days.filter(d => d.n > 0).length;
  const peak = Math.max(...days.map(d => d.n));
  const leaders = days.filter(d => d.n === peak);
  const span = active + (active === 1 ? ' day' : ' days');
  const lead = leaders.length === 1 ? leaders[0].label + ' led with' : leaders.length + ' days tied at';
  const peakText = lead + ' ' + count(peak) + '.';
  const alt = `From ${start} to ${end}, the public GitHub calendar recorded ${total}` +
    (active ? ` across ${span}. ${peakText}` : '.');
  const lines = peak ? {
    wide: [`GitHub recorded contributions on ${active} of 28 days.`, peakText],
    reading: [`GitHub recorded activity on ${span}.`, lead, count(peak) + '.'],
    small: ['GitHub recorded activity', `on ${active} of 28 days.`, lead, count(peak) + '.'],
  } : {
    wide: ['GitHub recorded no public contributions', 'during these four weeks.'],
    reading: ['GitHub recorded no public', 'contributions during these four weeks.'],
    small: ['GitHub recorded no public', 'contributions during these', 'four weeks.'],
  };
  return {days, alt, total, peak, lines, range};
}

function bars({days, peak}, {width, margin, baseline, barHeight, tick}) {
  const step = (width - 2 * margin) / days.length;
  const bar = rounded(step * 0.59);
  // Label both endpoints and four evenly spaced days, including across month boundaries.
  const ticks = new Set(Array.from({length: 6}, (_, i) => Math.round(i * (days.length - 1) / 5)));
  return days.map(({n, date, dd}, i) => {
    const x = rounded(margin + step * (i + 0.5));
    const h = n ? rounded(Math.max(3.5, barHeight * n / peak)) : 2.3;
    const color = !n ? '#cfc8bb' : n === peak ? '#bf6244' : '#736b60';
    const delay = `${rounded(i * .031)}s,${rounded(i * 5.5 / (days.length - 1) - .42)}s`;
    const tickLabel = ticks.has(i) ? `<text x="0" y="${tick === 27 ? 50 : 43}" font-size="${tick}" fill="#453f37" text-anchor="middle">${Number(dd)}</text>` : '';
    return `<g transform="translate(${x} ${baseline})"><title>${date} · ${count(n)}</title><rect x="${-bar / 2}" y="${-h}" width="${bar}" height="${h}" fill="${color}" class="bar" style="animation-delay:${delay}"/>${tickLabel}</g>`;
  }).join('\n');
}

// Reserve room for the widest Georgia digits and the letter-spaced sans date.
function countWidth(text) {
  const digits = text.split(' ')[0];
  return 6.7 + digits.replaceAll(',', '').length * .65 + (digits.split(',').length - 1) * .35;
}

function leaf(name, data) {
  const layout = layouts[name];
  const {width, height, margin, body, leading, totalY} = layout;
  const {total, range, alt, lines} = data;
  const small = name === 'small', available = width - 2 * margin;
  const scale = small ? .033 : .0405, headingY = small ? 150 : 162;
  const totalWidth = countWidth(total);
  const totalSize = Math.min(layout.total, Math.floor(available / totalWidth));
  const dateSize = small ? 23 : 20;
  const stacked = small || totalWidth * totalSize + range.length * (dateSize * .58 + 2.8) + 30 > available;
  const numberY = totalY - (stacked && !small ? 38 : 0);
  const dateY = stacked ? numberY + (small ? 58 : 51) : totalY - 4;
  const dateX = stacked ? margin : width - margin;
  const prose = lines[name].map((line, i) => {
    const size = line.endsWith('contributions.') && /^\d/.test(line)
      ? Math.min(body, Math.floor(available / (countWidth(line) + .4))) : body;
    return `<text x="${margin}" y="${headingY + 89 + i * leading}" font-size="${size}" fill="#453f37">${line}</text>`;
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<title>${alt}</title>
<style>${styles}</style>
<rect width="${width}" height="${height}" fill="#f6f3ec"/>
<path d="M${margin} 1L${width - margin} 1" fill="none" stroke="#c7bfae" stroke-width="1.4"/>
<g aria-label="Activity" fill="#302b25" transform="translate(${margin} ${headingY}) scale(${scale} -${scale})">${heading}</g>
<g data-block="body">${prose}</g>
<text x="${margin}" y="${numberY}" font-size="${totalSize}" fill="#302b25">${total}</text>
<text x="${dateX}" y="${dateY}" font-size="${dateSize}" fill="#6c6254" text-anchor="${stacked ? 'start' : 'end'}" class="sans" letter-spacing="2.8">${range}</text>
${bars(data, layout)}
</svg>
`;
}

/** Render the latest four weeks of public calendar entries, oldest first. */
export function renderActivity(days) {
  const data = describe(recentDays(days));
  return {alt: data.alt, wide: leaf('wide', data), reading: leaf('reading', data), small: leaf('small', data)};
}
