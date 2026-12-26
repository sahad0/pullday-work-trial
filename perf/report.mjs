// Turns the summary.json and device.json of both builds into a report and two charts.
//   node perf/report.mjs                    the two official runs in the repo -> perf/RESULTS.md, perf/charts/
//   node perf/report.mjs --label <folder>   your own runs in results/<folder>/ -> a report in that folder
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { barChart, lineChart } from './lib/charts.mjs';
import { describe, fastestControl, slowControls, slowPaths, WHAT_TO_DO } from './lib/control.mjs';
import { median, percentileOfHistogram, spread } from './lib/parse.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RESULTS = path.join(HERE, 'results');
const BUILDS = ['starter', 'ours'];
const { values: options } = parseArgs({ options: { label: { type: 'string' } } });

// The explaining text is about the official runs, so it is left out for other runs.
const official = !options.label;
const label = options.label?.replace(/[^\w.-]+/g, '-'); // the same change as in run.mjs
const folders = Object.fromEntries(
  BUILDS.map((build) => [build, path.join(RESULTS, label ?? `official-${build}`, build)]),
);
const out = official ? HERE : path.join(RESULTS, label);
const charts = official ? path.join(HERE, 'charts') : out;

const read = (build, file) => {
  const full = path.join(folders[build], file);
  return existsSync(full) ? JSON.parse(readFileSync(full, 'utf8')) : undefined;
};
const data = Object.fromEntries(BUILDS.map((build) => [build, read(build, 'summary.json')]));
const phones = Object.fromEntries(BUILDS.map((build) => [build, read(build, 'device.json')]));
if (!BUILDS.some((build) => data[build]) || (official && !BUILDS.every((build) => data[build]))) {
  console.error(`No results in ${Object.values(folders).join(' and ')}. Run perf/run.mjs first.`);
  process.exit(1);
}
const NONE = '–';

// ---------------------------------------------------------------- had the device slowed down?

const { constants } = phones.ours ?? phones.starter;
const { slower } = constants.CONTROL;
const fastest = fastestControl(BUILDS.flatMap((build) => data[build]?.control ?? []));
const slow = Object.fromEntries(
  BUILDS.map((build) => [build, slowPaths(data[build], fastest, slower)]),
);
const slowTimes = BUILDS.flatMap((build) =>
  slowControls(data[build], fastest, slower).map((one) => `${build} ${describe(one)}`),
);
const anySlow = slowTimes.length > 0 || BUILDS.some((build) => slow[build].length);
const slowNames = BUILDS.filter((build) => slow[build].length)
  .map((build) => `${build}: ${slow[build].join(', ')}`)
  .join('; ');
// The first line of a detailed table, only when it is needed.
const speedRow = (name) =>
  BUILDS.some((build) => slow[build].includes(name))
    ? [
        row('**Speed of the device**', ({ paths }, build) =>
          slow[build].includes(name)
            ? '**had slowed, do not use, repeat**'
            : paths[name] && 'normal',
        ),
      ]
    : [];

const chartNote = (...names) =>
  names.some((name) => BUILDS.some((build) => slow[build].includes(name)))
    ? '. DEVICE HAD SLOWED, REPEAT'
    : '';

// ---------------------------------------------------------------- small helpers

const show = (value, unit = '') =>
  value === null || value === undefined || Number.isNaN(value) ? NONE : `${value}${unit}`;
const thousands = (value) =>
  Number.isFinite(value) ? Math.round(value).toLocaleString('en-US') : NONE;
const showSpread = (values, unit = '', digits = 1) => {
  const found = Array.isArray(values) ? spread(values, digits) : values;
  if (!found) return NONE;
  return found.min === found.max
    ? `${found.median}${unit}`
    : `${found.median}${unit} (${found.min}–${found.max})`;
};
// With the name of a path, a result that was measured while the device had slowed gets a note.
const row = (name, value, pathName) =>
  `| ${name} | ${BUILDS.map((build) => {
    const text = data[build] ? (value(data[build], build) ?? NONE) : NONE;
    return text !== NONE && slow[build].includes(pathName)
      ? `${text} **(device had slowed, repeat)**`
      : text;
  }).join(' | ')} |`;
const head = '| | Starter (before) | Ours (after) |\n|---|---|---|';
const table = (...rows) => [head, ...rows].join('\n');
const runsOf = (build, name) => data[build]?.paths[name]?.runs ?? [];
const link = (file) => path.relative(out, file).replaceAll('\\', '/');
const mb = (bytes) => (bytes / 1e6).toFixed(1);

function pooledPercentile(runs, p) {
  const all = {};
  for (const { gfx } of runs)
    for (const [ms, count] of Object.entries(gfx.histogram)) all[ms] = (all[ms] ?? 0) + count;
  return runs.length ? percentileOfHistogram(all, p) : null;
}
const middle = (runs, value) => (runs.length ? median(runs.map(value)) : null);
const each =
  (value, unit = '') =>
  (runs) =>
    `${runs.map((run) => show(value(run))).join(' · ')}${unit}`;
const share = (runs, key) => {
  const frames = runs.reduce((sum, run) => sum + run.gfx.frames, 0);
  const slow = runs.reduce((sum, run) => sum + run.gfx[key], 0);
  return frames ? `${slow} of ${frames} (${((100 * slow) / frames).toFixed(1)}%)` : NONE;
};

// Both builds next to each other. It is only "better" or "worse" when the two ranges do not overlap.
const spreads = (name, value) => BUILDS.map((build) => spread(runsOf(build, name).map(value), 2));
const single = (value) => ({ min: value, max: value });
const verdict = ([before, after]) =>
  after.max < before.min ? 'better' : after.min > before.max ? 'worse' : 'same';
const listed = (names) =>
  names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
const CPU = {
  ui: 'UI thread',
  render: 'RenderThread',
  js: 'JS thread',
  images: 'Picture threads',
  other: 'All other threads',
};

// The same lines for every path with frames.
function frameLines(line, movement) {
  const of = (value) => (runs) => (runs.length ? value(runs) : NONE);
  return [
    line(
      '**Janky frames**, median (lowest–highest run)',
      of((runs) =>
        showSpread(
          runs.map((run) => run.gfx.jankyPercent),
          '%',
          2,
        ),
      ),
    ),
    line('Janky frames, each run', of(each((run) => run.gfx.jankyPercent, ' %'))),
    line(
      '**Frame time p50 / p90 / p99**, all runs together',
      of((runs) => `${[50, 90, 99].map((p) => pooledPercentile(runs, p)).join(' / ')} ms`),
    ),
    line('Frame time p90, each run', of(each((run) => run.gfx.p90, ' ms'))),
    line('Frame time p99, each run', of(each((run) => run.gfx.p99, ' ms'))),
    line(
      'Frames over 16.7 ms',
      of((runs) => share(runs, 'over16')),
    ),
    line(
      'Frames over 33 ms',
      of((runs) => share(runs, 'over33')),
    ),
    ...(movement
      ? [
          line(
            `Frames drawn during one finger movement of ${movement} ms`,
            of(
              (runs) =>
                `${middle(runs, (run) => run.movement.framesPerSwipe?.median ?? NaN)} of about ${Math.round(movement / 16.7)}`,
            ),
          ),
          line(
            'Longest time without a new frame while the finger moves, median and worst',
            of(
              (runs) =>
                `${middle(runs, (run) => run.movement.longestGapMs?.median ?? NaN)} ms, ${Math.max(...runs.map((run) => run.movement.longestGapMs?.max ?? 0))} ms`,
            ),
          ),
        ]
      : []),
    line(
      '**CPU time, whole app**, median (lowest–highest run)',
      of((runs) =>
        showSpread(
          runs.map((run) => run.cpuMs.total),
          ' ms',
          0,
        ),
      ),
    ),
    ...Object.entries(CPU).map(([key, name]) =>
      line(
        `– ${name}`,
        of((runs) =>
          showSpread(
            runs.map((run) => run.cpuMs[key]),
            ' ms',
            0,
          ),
        ),
      ),
    ),
    line(
      '**Memory** (total PSS), before → after',
      of(
        (runs) =>
          `${Math.round(middle(runs, (run) => run.memoryBefore.totalPss))} → ${Math.round(middle(runs, (run) => run.memoryAfter.totalPss))} MB`,
      ),
    ),
    line(
      '– Java heap / native heap, after',
      of(
        (runs) =>
          `${Math.round(middle(runs, (run) => run.memoryAfter.javaHeap))} / ${Math.round(middle(runs, (run) => run.memoryAfter.nativeHeap))} MB`,
      ),
    ),
    line(
      '– Drawing memory (`gfxinfo`, not in PSS here), after',
      of((runs) =>
        showSpread(
          runs.map((run) => run.gfx.gpuCacheMb),
          ' MB',
          0,
        ),
      ),
    ),
    line(
      'Downloaded per run (whole phone)',
      of((runs) =>
        showSpread(
          runs.map((run) => run.receivedMb),
          ' MB',
        ),
      ),
    ),
    line(
      'PC busy during the runs',
      of((runs) =>
        showSpread(
          runs.map((run) => run.computerBusyPercent),
          '%',
          0,
        ),
      ),
    ),
    line(
      'Measured runs',
      of((runs) => runs.length),
    ),
  ];
}

const failedRuns = (name) =>
  BUILDS.flatMap((build) => {
    const found = data[build]?.paths[name];
    if (!found) return [];
    if (found.error) return [`- **${build}: this path stopped.** ${found.error}`];
    return (found.failures ?? []).map(
      (one) => `- ${build}, ${one.run}, try ${one.attempt}: ${one.error}`,
    );
  }).join('\n');

// ---------------------------------------------------------------- the long run, in numbers

const long = Object.fromEntries(BUILDS.map((build) => [build, data[build]?.paths.sustained]));
const loopOf = (build) => (long[build]?.samples ?? []).filter((one) => one.phase === 'loop');
const inMinute = (build, minute) =>
  loopOf(build).filter(({ seconds }) => seconds >= minute * 60 && seconds < (minute + 1) * 60);

// MB per minute of a straight line through the samples from this minute on.
function trend(build, fromMinute, key = 'totalPss') {
  const points = loopOf(build)
    .filter(({ seconds }) => seconds >= fromMinute * 60)
    .map((one) => [one.seconds / 60, one[key]]);
  if (points.length < 3) return NONE;
  const mean = (index) => points.reduce((sum, point) => sum + point[index], 0) / points.length;
  const [x, y] = [mean(0), mean(1)];
  const slope =
    points.reduce((sum, [a, b]) => sum + (a - x) * (b - y), 0) /
    points.reduce((sum, [a]) => sum + (a - x) ** 2, 0);
  return `${slope >= 0 ? '+' : ''}${slope.toFixed(1)}`;
}
const rangeFrom = (build, fromMinute, key = 'totalPss') => {
  const values = loopOf(build)
    .filter(({ seconds }) => seconds >= fromMinute * 60)
    .map((one) => one[key]);
  return [Math.min(...values), Math.max(...values)];
};
// The biggest step between two samples next to each other.
const biggestStep = (build, fromMinute) => {
  const values = loopOf(build)
    .filter(({ seconds }) => seconds >= fromMinute * 60)
    .map((one) => one.totalPss);
  return Math.max(...values.slice(1).map((value, index) => Math.abs(value - values[index])));
};
const minuteMedian = (build, minute, key = 'totalPss') =>
  Math.round(median(inMinute(build, minute).map((one) => one[key])));

// ---------------------------------------------------------------- the parts of the report

const anyPhone = phones.ours ?? phones.starter;
const trial = BUILDS.map((build) => data[build]?.trial).find(Boolean);
const parts = [];

parts.push(`# Performance results

Made by \`perf/report.mjs\` from ${BUILDS.map((build) => `\`${link(folders[build])}/\``).join(' and ')}. Do not edit this file by hand.`);
if (trial) parts.push(`> **TRIAL RUN. These are not the final numbers.** ${trial}`);
if (anySlow) {
  parts.push(`> **The device had slowed down. Do not use the marked results.** The control scrolls Android's own Settings, so it is the device that got slower and not the app. Its frame time p90 was ${fastest} ms at best, and the limit is ${slower} times that.${slowTimes.length ? ` Too slow: ${slowTimes.join(', ')}.` : ''}${slowNames ? ` Results to repeat: ${slowNames}.` : ''}
>
> **What to do:** ${WHAT_TO_DO}`);
}
parts.push(
  `"Starter" is the app as we got it. "Ours" is our build. Lower is better, except for "frames drawn" and the counted swipes. What each number means, and what it cannot show: [TESTING.md](${link(path.join(HERE, 'TESTING.md'))}#what-the-numbers-mean).`,
);

const PROBE =
  (name, right) =>
  ({ paths }) => {
    const tries = paths.probes?.[name]?.gradedPerTry;
    return tries ? `${right(tries)} (${tries.map((one) => one ?? 'not read').join(', ')})` : NONE;
  };
// Results from before 26 Dec 2026 have only the counter, and that cannot tell two cards from one card twice.
const fastSwipes =
  (name) =>
  ({ paths }) => {
    const probe = paths.probes?.[name];
    if (!probe) return NONE;
    if (!probe.outcomes)
      return `old result, measure again (counter: ${probe.gradedPerTry.join(', ')})`;
    const count = (outcome) => probe.outcomes.filter((one) => one === outcome).length;
    return `two different cards in ${count('two cards')} of ${probe.outcomes.length} tries, one card in ${count('one card')}, the same card twice in ${count('same card twice')}`;
  };
const pathRow = (name, pathName, value) =>
  row(
    name,
    (_, build) => (runsOf(build, pathName).length ? value(runsOf(build, pathName)) : NONE),
    pathName,
  );

parts.push(`## In short

${table(
  pathRow('Collection: janky frames', 'fling', (runs) =>
    showSpread(
      runs.map((run) => run.gfx.jankyPercent),
      '%',
      2,
    ),
  ),
  pathRow(
    'Collection: frame time p50 / p90 / p99',
    'fling',
    (runs) => `${[50, 90, 99].map((p) => pooledPercentile(runs, p)).join(' / ')} ms`,
  ),
  pathRow('Collection: downloaded per run', 'fling', (runs) =>
    showSpread(
      runs.map((run) => run.receivedMb),
      ' MB',
    ),
  ),
  pathRow('Challenge: janky frames', 'challenge', (runs) =>
    showSpread(
      runs.map((run) => run.gfx.jankyPercent),
      '%',
      2,
    ),
  ),
  pathRow(
    'Challenge: frame time p50 / p90 / p99',
    'challenge',
    (runs) => `${[50, 90, 99].map((p) => pooledPercentile(runs, p)).join(' / ')} ms`,
  ),
  pathRow('Challenge: CPU time, whole app', 'challenge', (runs) =>
    showSpread(
      runs.map((run) => run.cpuMs.total),
      ' ms',
      0,
    ),
  ),
  row('Two fast swipes, the second on the next card, grade', fastSwipes('nextSwipe'), 'probes'),
  row('Two fast swipes, the second on the flying card, grade', fastSwipes('doubleSwipe'), 'probes'),
  row(
    'Short fast flick counts',
    PROBE(
      'shortFlick',
      (tries) => `${tries.filter((one) => one === 1).length} of ${tries.length} tries`,
    ),
    'probes',
  ),
  row(
    'Cold start: first frame',
    ({ paths }) => showSpread(paths.coldstart?.total, ' ms'),
    'coldstart',
  ),
  row(
    'Cold start: first screen is drawn',
    ({ paths }) => showSpread(paths.coldstart?.visible, ' ms'),
    'coldstart',
  ),
  row(
    'Long run: memory in the last minute',
    (_, build) => show(long[build]?.lastMinuteMb && Math.round(long[build].lastMinuteMb), ' MB'),
    'sustained',
  ),
  row(
    'Long run: downloaded',
    (_, build) =>
      long[build]?.receivedMb === undefined ? NONE : `${thousands(long[build].receivedMb)} MB`,
    'sustained',
  ),
  row('APK', (_, build) => `${mb(phones[build].apk.bytes)} MB`),
)}

Medians, with the lowest and highest run in brackets. For the short flick, the brackets have the number of cards graded in each try.`);

const cold = (key) => BUILDS.map((build) => data[build]?.paths.coldstart?.[key]);
if (official) {
  const wrong = (tries, right) => single(tries.filter((one) => one !== right).length);
  const probesOf = (build) => data[build].paths.probes;
  const compared = [
    ['janky frames in the collection', spreads('fling', (run) => run.gfx.jankyPercent)],
    ['the slowest frames of the collection (p99)', spreads('fling', (run) => run.gfx.p99)],
    ['the CPU time of the collection', spreads('fling', (run) => run.cpuMs.total)],
    ['the data that is downloaded', spreads('fling', (run) => run.receivedMb)],
    // Old results cannot be compared here.
    ...(BUILDS.every((build) => probesOf(build).nextSwipe)
      ? [
          [
            'fast second swipes',
            BUILDS.map((build) => wrong(probesOf(build).nextSwipe.outcomes, 'two cards')),
          ],
        ]
      : []),
    ['short flicks', BUILDS.map((build) => wrong(probesOf(build).shortFlick.gradedPerTry, 1))],
    ['janky frames in the challenge', spreads('challenge', (run) => run.gfx.jankyPercent)],
    ['the slowest frames of the challenge (p99)', spreads('challenge', (run) => run.gfx.p99)],
    ['the CPU time of the challenge', spreads('challenge', (run) => run.cpuMs.total)],
    ['the memory in the challenge', spreads('challenge', (run) => run.memoryAfter.totalPss)],
    ['the first frame', cold('total')],
    ['the time until the first screen is drawn', cold('visible')],
    ['the APK size', BUILDS.map((build) => single(phones[build].apk.bytes))],
    [
      'the memory at the end of the long run',
      BUILDS.map((build) => {
        const [min, max] = rangeFrom(build, 4);
        return { min, max };
      }),
    ],
  ];
  const lines = [
    ['better', 'Better'],
    ['worse', 'Worse'],
    ['same', 'About the same (the ranges overlap)'],
  ]
    .map(([key, title]) => [
      title,
      compared.filter(([, both]) => verdict(both) === key).map(([name]) => name),
    ])
    .filter(([, names]) => names.length)
    .map(([title, names]) => `- **${title}:** ${listed(names)}.`);
  parts.push(`${lines.join('\n')}

The reasons are in [Where ours is worse](#where-ours-is-worse-and-why).`);
}

parts.push(`## Device and builds

${table(
  row('Measured', (_, build) => phones[build].date.replace('T', ' ').slice(0, 16) + ' UTC'),
  row(
    'Device',
    (_, build) =>
      `${phones[build].emulator ? 'Emulator, ' : ''}${phones[build].model}, API ${phones[build].sdk}, ${phones[build].screen.width}x${phones[build].screen.height} at ${phones[build].screen.density} dpi, ${Math.round(phones[build].refreshRate)} Hz`,
  ),
  row('CPU cores', (_, build) => phones[build].cores),
  row(
    'RAM seen by Android (`MemTotal`)',
    (_, build) => `${thousands(phones[build].memTotalKb)} kB`,
  ),
  row('Emulator version', (_, build) => show(phones[build].emulatorVersion)),
  row('Drawn by', (_, build) => show(phones[build].renderer)),
  row('Compile state', (_, build) => `\`${phones[build].compileState}\``),
  row('Build', () => 'Release'),
  row(
    'APK',
    (_, build) => `${phones[build].apk.file}, ${thousands(phones[build].apk.bytes)} bytes`,
  ),
  row('SHA-256', (_, build) => `\`${phones[build].apk.sha256.slice(0, 16)}…\``),
  row(
    'Control: Android Settings, frame time p90, from the first check to the last',
    ({ control }) => (control?.length ? `${control.map((one) => one.p90).join(' · ')} ms` : NONE),
  ),
  row('Crashes and JS errors in the log', ({ crashLines }) =>
    crashLines ? `**${crashLines}, see \`logcat.txt\`**` : show(crashLines),
  ),
)}`);

if (official) {
  parts.push(`- **More RAM than your emulator.** You test with 2 GB. We set 2,048 MB, but emulator ${anyPhone.emulatorVersion} raises it to its minimum for API 34, which is 2,560 MB.
- **The PC's graphics card draws** (GPU mode \`host\`). With software drawing, all frame numbers change. We did not measure that.
- **Same conditions for both:** the same emulator, one build after the other, a cold boot and 60 seconds of waiting before each build, and a quiet PC. The control is the same scrolling in Android's own Settings.${anySlow ? '' : ' It shows that the emulator kept its speed.'}
- **Not a real phone.** Compare the two columns. Do not read the values as those of a phone.`);
}

mkdirSync(charts, { recursive: true });
const groups = [
  ['fling', 'Collection'],
  ['challenge', 'Challenge'],
]
  .map(([name, title]) => ({
    title,
    bars: [50, 90, 99].map((p) => ({
      name: `p${p}`,
      values: BUILDS.map((build) => pooledPercentile(runsOf(build, name), p)),
    })),
  }))
  .filter(({ bars }) => bars.some(({ values }) => values.some((value) => value !== null)));
if (groups.length) {
  const file = path.join(charts, 'frame-times.svg');
  writeFileSync(
    file,
    barChart({
      title: 'Frame time, all measured runs together',
      note: `Milliseconds, lower is better. p90: 90% of the frames took this long or less${trial ? '. TRIAL RUN' : ''}${chartNote('fling', 'challenge')}`,
      names: ['Starter', 'Ours'],
      groups,
    }),
  );
  parts.push(`## Frame times

![Frame times of both builds, for the collection and the challenge](${link(file)})

"Over 16.7 ms" is not "dropped". On this emulator Android gives a frame about two screen refreshes, and even a smooth frame often takes longer than 16.7 ms. **Janky frames** are the ones that missed their deadline, counted by Android.`);
}

for (const [name, title, note] of [
  [
    'fling',
    'Collection: fling and stop',
    '11 hard flings, and 3 times a finger that stops the moving list. Every run starts in a new process at the top of the list.',
  ],
  [
    'challenge',
    'Challenge: 8 swipes',
    `Left, right and up, ${constants.SWIPE.dp} dp in ${constants.SWIPE.ms} ms, with fixed pauses. Every run is a new challenge in a new process.`,
  ],
]) {
  const line = (text, value) => row(text, (_, build) => value(runsOf(build, name)));
  parts.push(`## ${title}

${note}

${table(
  ...speedRow(name),
  ...frameLines(line, name === 'fling' ? constants.FLING.ms : constants.SWIPE.ms),
  ...(name === 'challenge'
    ? [
        line(
          'Swipes that counted, each run',
          (runs) => runs.map((run) => show(run.counted)).join(' · ') || NONE,
        ),
      ]
    : []),
)}
${failedRuns(name)}`);

  const pictures = [
    ['starter', 'fling.stop-0s.png', 'Starter, right after the stop'],
    ['starter', 'fling.stop-1s.png', 'Starter, one second later'],
    ['ours', 'fling.stop-0s.png', 'Ours, right after the stop'],
  ]
    .map(([build, file, text]) => [path.join(folders[build], file), text])
    .filter(([file]) => existsSync(file));
  if (name === 'fling' && pictures.length) {
    parts.push(`### The screen after a hard fling is stopped

| ${pictures.map(([, text]) => text).join(' | ')} |
|${pictures.map(() => '---|').join('')}
| ${pictures.map(([file, text]) => `<img src="${link(file)}" width="250" alt="${text}">`).join(' | ')} |`);
    if (official) {
      // This describes the three official pictures. Look at them again after a new official run.
      parts.push(`- **Starter:** no photo is there when the list stops. One second later, 5 of the 9 tiles have one, and most of these are still fading in.
- **Ours:** all photos are there at once.
- **Why:** each tile of the starter loads the full photo. It downloaded about ${Math.round(middle(runsOf('starter', 'fling'), (run) => run.receivedMb))} MB in every run, also when it had shown the same photos before. Ours loads small copies (360 px) and keeps them on the phone.
- **Limit:** this is one screenshot moment for each build. Ours had shown these photos before, in the warm-up. The first visit to a part of the list, with an empty cache, was not measured on its own.`);
    }
  }
}

if (official) {
  parts.push(`### What a frame number does not show

- **The starter's swipe runs on the JS thread** (\`PanResponder\`, \`useNativeDriver: false\`). In this test the JS thread had almost nothing else to do, so its frames look good. Ours runs on the UI thread and does not wait for JS.
- **The starter loses or doubles swipes,** and no frame number shows that. See the next table.
- **An empty tile is a fast frame.** See the pictures above.`);
}

parts.push(`## Do swipes count?

${table(
  ...speedRow('probes'),
  row(
    `Second swipe about ${constants.DOUBLE.gap} ms after the first, on the next card: what the two graded in each try ("two cards" is right)`,
    ({ paths }) => paths.probes?.nextSwipe?.outcomes.join(' · '),
  ),
  row(
    `The same, but on the card that is flying away ("one card" is right: the finger catches it. "Two cards" is right too: it had already left. "Same card twice" must never happen)`,
    ({ paths }) =>
      paths.probes?.doubleSwipe?.outcomes?.join(' · ') ?? fastSwipes('doubleSwipe')({ paths }),
  ),
  row(
    `Short fast flick, ${constants.FLICK.dp} dp in ${constants.FLICK.ms} ms: cards graded in each try (1 is right)`,
    ({ paths }) =>
      paths.probes?.shortFlick?.gradedPerTry.map((one) => one ?? 'not read').join(' · '),
  ),
  // Only in a --long run. In every run, the challenge table has the count of its 8 swipes.
  ...(BUILDS.some((build) => data[build]?.paths.probes?.normalSwipe)
    ? [
        row(
          `Normal swipe, ${constants.NORMAL.dp} dp in ${constants.NORMAL.ms} ms: counted`,
          ({ paths }) =>
            paths.probes?.normalSwipe
              ? `${show(paths.probes.normalSwipe.counted)} of ${paths.probes.normalSwipe.swipes}`
              : NONE,
        ),
      ]
    : []),
)}
${failedRuns('probes')}`);

parts.push(`## Cold start

${table(
  ...speedRow('coldstart'),
  row('First frame (`TotalTime`)', ({ paths }) => showSpread(paths.coldstart?.total, ' ms')),
  row('– starts counted', ({ paths }) => show(paths.coldstart?.total?.n)),
  row('Main element of the first screen is drawn', ({ paths }) =>
    showSpread(paths.coldstart?.visible, ' ms'),
  ),
  row('– starts counted', ({ paths }) => show(paths.coldstart?.visible?.n)),
)}

Median (lowest–highest start). The first start of each kind is thrown away.

- **Both builds are measured to the moment the main element of the first screen is drawn:** the counter of the challenge in the starter, the button of Today in ours.
- **The splash is not the same.** The starter's splash fades for 400 ms, and that is inside its time. Android removes ours with its own fade of about 350 ms. Today's parts wait 450 ms after the first render, so they move in after that fade and not under it. Both are inside our time.
- **Ours starts signed in.** It restores the session and draws Today from saved data, without waiting for the network.
- **How exact it is:** the second time is read from screenshots, one every 0.1 to 0.2 seconds. Use it to compare, not as an exact time.${
  official
    ? `
- **What it proves:** ${{ worse: 'the first frame of ours comes later.', same: 'for the first frame the two ranges overlap.', better: 'the first frame of ours comes earlier.' }[verdict(cold('total'))]} ${
        {
          worse: 'The first screen comes later too, and the two ranges do not overlap.',
          same: 'For the first screen the two ranges overlap, so we claim no difference.',
          better: 'The first screen comes earlier, and the two ranges do not overlap.',
        }[verdict(cold('visible'))]
      } Without its fade, the starter would probably be faster still.
- **The wait of 450 ms is our choice,** for how the start looks. An earlier test compared two older builds of ours on an unplayed day: 1373 ms (1081–1586) without the wait, and 1720 ms (1523–2090) with it. The second one had other changes in the start too, so the wait may not be all of the 350 ms. We did not repeat this test on the build of this file.
- **What the end mark leaves out:** the button of Today is in its place, but the poster behind it still moves for about 0.2 to 0.6 seconds.
- **Not recorded:** if our day was already finished during these starts. Today looks different then, and the script does not check it here. The starter has no such state.`
    : ''
}
${failedRuns('coldstart')}`);

const reveal = data.ours?.paths.reveal;
const finish = data.ours?.paths.challenge?.finish ?? [];
if (reveal || finish.length) {
  const kinds = [
    ...['common', 'rare', 'holo'].map((rarity) => [
      `Preview: ${rarity}`,
      reveal?.[rarity]?.runs ?? [],
    ]),
    ['Real, after the challenge: streak, waiting card and turn', finish],
  ].filter(([, runs]) => runs.length);
  const line = (text, value) => `| ${text} | ${kinds.map(([, runs]) => value(runs)).join(' | ')} |`;
  parts.push(`## Reveal (only ours)

The brief says the starter has no reveal, so there is no "before". Its screen only says "Reveal coming soon".
${slow.ours.includes('reveal') ? '\n**The previews: the device had slowed, do not use them, repeat `reveal`.**\n' : ''}${slow.ours.includes('challenge') ? '\n**The real one: the device had slowed, do not use it, repeat `challenge`.**\n' : ''}
| | ${kinds.map(([name]) => name).join(' | ')} |
|---|${kinds.map(() => '---|').join('')}
${frameLines(line).join('\n')}

The server chooses the rarity of the real one: the same for one account on one day.${reveal ? ' The previews start at the tap that turns the card, and last 3 seconds.' : ' The three rarities one by one: run with `--only reveal`.'}
${
  reveal?.error
    ? `- **This path stopped.** ${reveal.error}`
    : Object.entries(reveal ?? {})
        .flatMap(([rarity, one]) =>
          (one?.failures ?? []).map(
            (failure) => `- ${rarity}, ${failure.run}, try ${failure.attempt}: ${failure.error}`,
          ),
        )
        .join('\n')
}`);
}

if (loopOf('starter').length || loopOf('ours').length) {
  const file = path.join(charts, 'memory.svg');
  writeFileSync(
    file,
    lineChart({
      title: 'Memory of the app during the long run',
      note: `Total PSS in MB, one sample every ${constants.MEMORY_EVERY / 1000} seconds${trial ? '. TRIAL RUN' : ''}${chartNote('sustained')}`,
      series: BUILDS.filter((build) => loopOf(build).length).map((build) => ({
        name: build === 'ours' ? 'Ours' : 'Starter',
        kind: build === 'ours' ? 'after' : 'before',
        points: loopOf(build).map((one) => [one.seconds / 60, one.totalPss]),
      })),
    }),
  );
  const minutes = [...Array(60).keys()].filter((minute) =>
    BUILDS.some((build) => inMinute(build, minute).length > 1),
  );
  const has = (value) => (_, build) => (loopOf(build).length ? value(build, long[build]) : NONE);
  const lengths = [...new Set(BUILDS.map((build) => long[build]?.minutes).filter(Boolean))];
  parts.push(`## The long run: ${lengths.join(' and ')} minutes without a break

Each round: flings down, open a card, back, flings up, Today, collection.

![Memory of both builds over time](${link(file)})

${table(
  ...speedRow('sustained'),
  ...minutes.map((minute) =>
    row(
      `Minute ${minute + 1}, median (lowest–highest)`,
      has((build) =>
        showSpread(
          inMinute(build, minute).map((one) => one.totalPss),
          ' MB',
          0,
        ),
      ),
    ),
  ),
  row(
    'Start',
    has((_, run) => `${Math.round(run.startMb)} MB`),
  ),
  row(
    'Peak',
    has((_, run) => `${Math.round(run.peakMb)} MB`),
  ),
  row(
    'End of the loop',
    has((_, run) => `${Math.round(run.endMb)} MB`),
  ),
  row(
    '15 s after going to the home screen',
    has((_, run) => (run.homeMb ? `${Math.round(run.homeMb)} MB` : NONE)),
  ),
  row(
    '15 s after Android then asks for memory back (`send-trim-memory`)',
    has((_, run) => (run.settledMb ? `${Math.round(run.settledMb)} MB` : NONE)),
  ),
  row(
    'Trend after the first minute / after the third',
    has((build) => `${trend(build, 1)} / ${trend(build, 3)} MB per minute`),
  ),
  row(
    'Views after the first minute, lowest–highest',
    has((build) => rangeFrom(build, 1, 'views').join('–')),
  ),
  row(
    'Downloaded (whole phone)',
    has((_, run) => `${thousands(run.receivedMb)} MB`),
  ),
  row(
    'Length',
    has((_, run) => `${run.minutes} minutes, ${run.rounds} rounds`),
  ),
  // Results from before this was saved: 3 down and 2 up, so the list went deeper in each round.
  row(
    'Flings in each round, down / up',
    has((_, run) => `${run.flingsDown ?? 3} / ${run.flingsUp ?? 2}`),
  ),
  row(
    'A card was really open when checked',
    has((_, run) => (run.cards ? `${run.cards.opened} of ${run.cards.checked}` : NONE)),
  ),
  row(
    'Closed by itself',
    has((_, run) => (run.crash ? `yes, after ${run.crash.seconds} s` : 'no')),
  ),
)}
${failedRuns('sustained')}`);

  if (official) {
    const [low, high] = rangeFrom('ours', 3);
    const first = loopOf('ours')[0];
    const heap = (minute) => minuteMedian('ours', minute, 'nativeHeap');
    const rest = (minute) => minuteMedian('ours', minute, 'privateOther');
    parts.push(`### What our memory does, and why

1. **Most of the climb is in the first two minutes:** ${Math.round(long.ours.startMb)} MB at the start, ${minuteMedian('ours', 1)} MB in minute 2. After the third minute, the samples lie between ${Math.round(low)} and ${Math.round(high)} MB. The medians of minute 4 and minute 5 are ${minuteMedian('ours', 3)} and ${minuteMedian('ours', 4)} MB.
2. **Most of this first climb is the native heap:** ${Math.round(first.nativeHeap)} MB at the start, ${heap(1)} MB in minute 2, ${heap(4)} MB in minute 5. Android keeps the pixels of photos there. \`expo-image\` keeps shown photos in memory, up to a limit. We did not change that limit. The default of its library (Glide) is two screens full of pixels, about 20 MB here. So the photo cache explains a part of the climb, not all of it.
3. **The rest is "private other", which has the JS memory in it:** ${Math.round(first.privateOther)} MB at the start, ${rest(2)} MB in minute 3, ${rest(4)} MB in minute 5. This fits what the code keeps. ${long.ours.flingsUp ? 'Every' : 'The list goes further down in each round, and every'} loaded page of 100 cards stays in memory for 30 minutes after its last use. An opened card stays for 24 hours. The catalogue has 1,993 cards, so the pages have an end. We did not take a heap snapshot to prove this.
4. **The list itself does not grow.** FlashList uses the same rows again: ${rangeFrom('ours', 1, 'views').join(' to ')} views after the first minute, against ${rangeFrom('starter', 1, 'views').join(' to ')} in the starter.
5. **After the loop, memory goes down:** ${Math.round(long.ours.endMb)} MB at the end, ${Math.round(long.ours.homeMb)} MB on the home screen, ${Math.round(long.ours.settledMb)} MB after Android asked for memory back. The starter: ${Math.round(long.starter.endMb)}, ${Math.round(long.starter.homeMb)} and ${Math.round(long.starter.settledMb)} MB. So a part of ours could be given back. Both stay well above their start.

**Does it keep growing?** Five minutes are too short to say. A straight line through our samples gives ${trend('ours', 1)} MB per minute after the first minute, and ${trend('ours', 3)} after the third. The starter has ${trend('starter', 1)} and ${trend('starter', 3)}. Two of our samples next to each other differ by up to ${biggestStep('ours', 2).toFixed(0)} MB, so such small trends are not certain. So we also made longer tests:

- **30 minutes, on an older build of ours (\`final12\`), with an older version of this script:** memory rose from about 225 MB to 271 MB, about 2 MB per minute. It did not flatten in that time.
- **The cause:** each card page that is opened and closed leaves about 0.5 MB of native memory behind (starter: 0.07 MB). Reanimated 4.7.1 keeps the views of the closed page until its UI runtime runs a garbage collection, and that is rare. It is an open issue: [#11501](https://github.com/software-mansion/react-native-reanimated/issues/11501).
- **It can come back down:** in one test of 320 card openings, native memory was highest at about 160 openings and then fell by itself. All memory was 258 MB at its highest and 235 MB at the end.
- **This 5-minute run shows only the first part of that curve:** ${long.ours.rounds} rounds, with one card opened in each.

The numbers of these longer tests are written by hand, and their raw files are not in the repo. How we found the cause: [Memory in a long run](TESTING.md#memory-in-a-long-run).

**Compared with the starter:** in the last minute, ours uses ${Math.round(long.ours.lastMinuteMb)} MB and the starter ${Math.round(long.starter.lastMinuteMb)} MB. The starter's trend after the first minute is ${trend('starter', 1)} MB per minute, so these 5 minutes do not show the complaint "slower the longer I use it".

**Not in this chart:** graphics memory. \`dumpsys meminfo\` reports 0 for it on this emulator. The rows "drawing memory" above are a second source, and there ours needs more in the challenge.`);
  }
}

if (official) {
  const cell = (pathName, value, digits = 0) =>
    BUILDS.map((build) => middle(runsOf(build, pathName), value).toFixed(digits));
  // Only the rows where ours really is higher.
  const versus = (name, both, unit) => {
    const [before, after] = both.map(Number);
    return after > before
      ? [`| ${name} | ${thousandsOr(both[0])}${unit} | ${thousandsOr(both[1])}${unit} |`]
      : [];
  };
  const thousandsOr = (value) => (Number(value) >= 1000 ? thousands(Number(value)) : value);
  const extra = (key) => {
    const [before, after] = cell('challenge', (run) => run.cpuMs[key]);
    return after - before;
  };
  const jank = spreads('challenge', (run) => run.gfx.jankyPercent);
  const [p50Before, p50After] = BUILDS.map((build) => pooledPercentile(runsOf(build, 'fling'), 50));
  const pooled = (pathName, p) =>
    BUILDS.map((build) => pooledPercentile(runsOf(build, pathName), p));
  parts.push(`## Where ours is worse, and why

| | Starter | Ours |
|---|---|---|
${[
  versus(
    'Cold start, first frame',
    cold('total').map((one) => one.median),
    ' ms',
  ),
  versus(
    'Cold start, first screen is drawn',
    cold('visible').map((one) => one.median),
    ' ms',
  ),
  versus(
    'Challenge, janky frames',
    jank.map((one) => one.median),
    '%',
  ),
  versus('Challenge, frame time p90', pooled('challenge', 90), ' ms'),
  versus('Challenge, frame time p99', pooled('challenge', 99), ' ms'),
  versus(
    'Challenge, CPU time of the whole app',
    cell('challenge', (run) => run.cpuMs.total),
    ' ms',
  ),
  versus(
    'Challenge, CPU time of the UI thread',
    cell('challenge', (run) => run.cpuMs.ui),
    ' ms',
  ),
  versus(
    'Challenge, memory after (PSS)',
    cell('challenge', (run) => run.memoryAfter.totalPss),
    ' MB',
  ),
  versus(
    'Challenge, drawing memory after',
    cell('challenge', (run) => run.gfx.gpuCacheMb),
    ' MB',
  ),
  versus(
    'Long run, memory in the last minute',
    BUILDS.map((build) => long[build].lastMinuteMb.toFixed(0)),
    ' MB',
  ),
  versus('Collection, frame time p50', pooled('fling', 50), ' ms'),
  versus(
    'Collection, CPU time of the RenderThread',
    cell('fling', (run) => run.cpuMs.render),
    ' ms',
  ),
  versus(
    'APK',
    BUILDS.map((build) => mb(phones[build].apk.bytes)),
    ' MB',
  ),
]
  .flat()
  .join('\n')}

- **Challenge, more to draw:** the starter moves one plain card. Ours has the top card, the next one behind it, a third one that loads its photo unseen, the word on top that shows the result, and three keys that react to the finger and show the result too.
- **Challenge, a slower way to move things:** Reanimated sends each animated frame through React Native's normal update (Fabric), on the UI thread. The UI thread has ${extra('ui')} of the ${extra('total')} ms that ours needs more. So this is the likely reason, but we did not prove it. Reanimated has a setting that avoids it (\`ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS\`). We left it off, because its docs warn that a \`Pressable\` inside a moving view can lose its press, and we have those. What we get for this cost: a swipe that does not wait for JS.
- **Challenge, janky frames:** the medians are ${jank.map((one) => `${one.median}%`).join(' and ')}. ${verdict(jank) === 'same' ? 'The runs overlap, so this is no clear difference.' : `The runs do not overlap, so ours is ${verdict(jank)}.`}
- **Collection:** the tiles are larger and turned, and their photos are there when the list stops. This is the likely reason, not a proven one. The middle frame takes ${p50After} ms against ${p50Before} ms. But frames over 33 ms are ${share(runsOf('ours', 'fling'), 'over33')}, against ${share(runsOf('starter', 'fling'), 'over33')}.
- **Long run, memory:** closed card pages stay in memory for a while. See [What our memory does](#what-our-memory-does-and-why).
- **First screen:** Today's parts wait for the end of the splash. That is a choice: see [Cold start](#cold-start).
- **First frame:** we did not measure the cause. Likely it is the larger app: more native libraries to load and a larger JS file (4.3 MB against 3.5 MB in the APK).
- **APK:** the native libraries are 10.8 of the 12.8 MB difference, mostly new ones such as MMKV, SVG, AVIF and GIF pictures. Both APKs have every library twice, for \`arm64-v8a\` and \`x86_64\`, so each new one counts twice.

What we already changed to lower the cost of the challenge, with numbers: [TESTING.md](TESTING.md), entries R1 to R3 and P1.`);
}

parts.push(`## Read this before you use the numbers

${official ? `- **Compare the two columns of this run, not two runs.** The same APK, an older build of ours, needed 920 ms of UI thread time for the challenge in a morning run and 1050 ms in an evening run. In that evening, three of our builds, measured one after the other, were within 5% of each other (1050, 1070 and 1090 ms). None of them is the build of this file.\n` : ''}- **Frames never drawn are in no percentage.** That is why the gap and the number of frames during a finger movement are in the tables.
- **Android's two ways to count differ.** These tables use its own histogram, which has every frame. The single rows (\`framestats\`) give times that are some milliseconds higher.
- **Drawing memory** is "Total GPU memory usage" of \`dumpsys gfxinfo\`. Most of it is cache that Android can free. It does not count everything on the graphics card.${official ? ` It also changes from run to run: after the collection, an older build of ours had 106 MB in an earlier run, and ours has ${Math.round(middle(runsOf('ours', 'fling'), (run) => run.gfx.gpuCacheMb))} MB in this one. We do not know why, so we claim no gain.` : ''}
- **Sizes:** the APK in millions of bytes. Memory and downloads in units of 1,048,576 bytes.`);

const file = path.join(out, 'RESULTS.md');
writeFileSync(file, `${parts.map((part) => part.trim()).join('\n\n')}\n`);
console.log(`Written: ${file}`);
