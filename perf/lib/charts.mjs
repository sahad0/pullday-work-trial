// Two charts as SVG text. No library.
const INK = '#191919';
const QUIET = '#666666';
const GRID = '#e6e6e6';
const COLORS = { before: '#f47230', after: '#257de0' };
const FONT = 'font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif"';

const text = (x, y, content, { size = 12, color = QUIET, anchor = 'start', weight = 400 } = {}) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}">${content}</text>`;

const page = (width, height, title, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${title}" ${FONT}>\n<rect width="${width}" height="${height}" fill="#ffffff"/>\n${body.join('\n')}\n</svg>\n`;

const legend = (names, y) =>
  names.map(
    ([name, kind], index) =>
      `<rect x="${24 + index * 90}" y="${y - 9}" width="10" height="10" rx="2" fill="${COLORS[kind]}"/>${text(40 + index * 90, y, name, { color: INK })}`,
  );

// A round step that gives about four lines.
function stepFor(max) {
  const rough = max / 4;
  const size = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 2.5, 5, 10].map((one) => one * size).find((one) => one >= rough);
}

export function lineChart({ title, note, series }) {
  const [width, height, left, right, top, bottom] = [760, 380, 56, 90, 92, 44];
  const all = series.flatMap(({ points }) => points);
  const step = stepFor(Math.max(...all.map(([, y]) => y)));
  const maxY = step * Math.ceil(Math.max(...all.map(([, y]) => y)) / step);
  const maxX = Math.max(...all.map(([x]) => x), 0.5);
  const x = (value) => left + (value / maxX) * (width - left - right);
  const y = (value) => height - bottom - (value / maxY) * (height - top - bottom);
  const body = [
    text(24, 28, title, { size: 16, color: INK, weight: 600 }),
    text(24, 47, note),
    ...legend(
      series.map(({ name, kind }) => [name, kind]),
      72,
    ),
    text(left - 8, top - 12, 'MB', { anchor: 'end' }),
  ];
  for (let value = 0; value <= maxY; value += step) {
    body.push(
      `<line x1="${left}" x2="${width - right}" y1="${y(value)}" y2="${y(value)}" stroke="${GRID}"/>`,
      text(left - 8, y(value) + 4, value, { anchor: 'end' }),
    );
  }
  const minutes = maxX > 3 ? 1 : 0.5;
  for (let value = 0; value <= maxX + 0.001; value += minutes)
    body.push(text(x(value), height - bottom + 20, value, { anchor: 'middle' }));
  body.push(text((left + width - right) / 2, height - 6, 'minutes', { anchor: 'middle' }));
  const ends = series.map(({ points }) => y(points.at(-1)[1]) + 4);
  if (ends.length === 2 && Math.abs(ends[0] - ends[1]) < 16) {
    const [upper, lower] = ends[0] <= ends[1] ? [0, 1] : [1, 0];
    const middle = (ends[0] + ends[1]) / 2;
    ends[upper] = middle - 8;
    ends[lower] = middle + 8;
  }
  series.forEach(({ name, kind, points }, index) => {
    body.push(
      `<polyline fill="none" stroke="${COLORS[kind]}" stroke-width="2" stroke-linejoin="round" points="${points.map(([a, b]) => `${x(a).toFixed(1)},${y(b).toFixed(1)}`).join(' ')}"/>`,
    );
    for (const [a, b] of points)
      body.push(
        `<circle cx="${x(a).toFixed(1)}" cy="${y(b).toFixed(1)}" r="6" fill="transparent"><title>${name}, ${a.toFixed(1)} min: ${b} MB</title></circle>`,
      );
    body.push(
      text(x(points.at(-1)[0]) + 8, ends[index], `${name} ${Math.round(points.at(-1)[1])}`, {
        color: INK,
      }),
    );
  });
  return page(width, height, title, body);
}

export function barChart({ title, note, names, groups }) {
  const [width, height, left, top, bottom, between] = [760, 380, 56, 118, 40, 48];
  const panel = (width - left - 24 - between * (groups.length - 1)) / groups.length;
  const values = groups
    .flatMap(({ bars }) => bars.flatMap((bar) => bar.values))
    .filter((value) => value !== null);
  const step = stepFor(Math.max(...values));
  const maxY = step * Math.ceil(Math.max(...values) / step);
  const y = (value) => height - bottom - (value / maxY) * (height - top - bottom);
  const body = [
    text(24, 28, title, { size: 16, color: INK, weight: 600 }),
    text(24, 47, note),
    ...legend(
      names.map((name, index) => [name, ['before', 'after'][index]]),
      72,
    ),
  ];
  groups.forEach((group, groupIndex) => {
    const start = left + groupIndex * (panel + between);
    body.push(text(start, top - 16, group.title, { size: 13, color: INK, weight: 600 }));
    if (groupIndex === 0) body.push(text(start - 8, top - 16, 'ms', { anchor: 'end' }));
    for (let value = 0; value <= maxY; value += step) {
      body.push(
        `<line x1="${start}" x2="${start + panel}" y1="${y(value)}" y2="${y(value)}" stroke="${GRID}"/>`,
      );
      if (groupIndex === 0) body.push(text(start - 8, y(value) + 4, value, { anchor: 'end' }));
    }
    const slot = panel / group.bars.length;
    const bar = Math.min(24, (slot - 18) / 2);
    group.bars.forEach(({ name, values: pair }, index) => {
      const middle = start + slot * (index + 0.5);
      pair.forEach((value, side) => {
        if (value === null) return;
        const x = middle + (side ? 1 : -1 - bar);
        const height_ = y(0) - y(value);
        const round = Math.min(4, height_);
        body.push(
          `<path d="M${x},${y(0)} v${-(height_ - round)} q0,${-round} ${round},${-round} h${bar - 2 * round} q${round},0 ${round},${round} v${height_ - round} z" fill="${COLORS[side ? 'after' : 'before']}"><title>${group.title}, ${names[side]}, ${name}: ${value} ms</title></path>`,
        );
        body.push(
          text(x + bar / 2, y(value) - 5, value, { anchor: 'middle', size: 11, color: INK }),
        );
      });
      body.push(text(middle, height - bottom + 18, name, { anchor: 'middle' }));
    });
  });
  return page(width, height, title, body);
}
