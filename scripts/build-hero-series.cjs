const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const source = JSON.parse(fs.readFileSync(path.join(root, 'data', 'ukhsa-source.json'), 'utf8'));
const days = source.results
  .map(r => ({ date: r.date, cases: r.metric_value }))
  .filter(r => r.date >= '2020-02-03')
  .sort((a, b) => a.date.localeCompare(b.date));

const span = 28, ridges = [];
for (let i = 0; i + span <= days.length; i += span) {
  const chunk = days.slice(i, i + span);
  ridges.push({ start: chunk[0].date, end: chunk.at(-1).date, cases: chunk.map(d => d.cases) });
}

const out = 'window.HERO_SERIES=' + JSON.stringify(ridges) + ';\n';
fs.writeFileSync(path.join(root, 'data', 'hero-series.js'), out);
console.log(ridges.length + ' ridges, ' + ridges[0].start + ' to ' + ridges.at(-1).end);
