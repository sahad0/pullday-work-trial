// Turns the summary.json and device.json of both builds into a report and two charts.
//   node perf/report.mjs                    the two official runs in the repo -> perf/RESULTS.md, perf/charts/
//   node perf/report.mjs --label <folder>   your own runs in results/<folder>/ -> a report in that folder
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { barChart, lineChart } from './lib/charts.mjs';
import { describe, fastestControl, slowControls, slowPaths, WHAT_TO_DO } from './lib/control.mjs';
import { median, percentileOfHistogram } from './lib/parse.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RESULTS = path.join(HERE, 'results');
const BUILDS = ['starter', 'ours'];
const NONE = '–';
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
const measured = BUILDS.filter((build) => data[build]);
if (measured.length < (official ? 2 : 1)) {
  console.error(`No results in ${Object.values(folders).join(' and ')}. Run perf/run.mjs first.`);
  process.exit(1);
}

// ---------------------------------------------------------------- reading the numbers

const pathOf = (build, name) => data[build]?.paths[name];
const runsOf = (build, name) => pathOf(build, name)?.runs ?? [];
const finishOf = (build) => pathOf(build, 'challenge')?.finish ?? []; // the real reveal, only ours
const middle = (runs, value) => median(runs.map(value)); // null when there are no runs
const mean = (runs, value) => runs.reduce((sum, run) => sum + value(run), 0) / runs.length;
const loopOf = (build) =>
  (pathOf(build, 'sustained')?.samples ?? []).filter((one) => one.phase === 'loop');

const janky = (run) => run.gfx.jankyPercent;
const frames = (run) => run.gfx.frames;
const cpu = (run) => run.cpuMs.total;
const memory = (run) => run.memoryAfter.totalPss;

// p50, p90 and p99 of all frames of all runs together.
function percentiles(runs) {
  const all = {};
  for (const { gfx } of runs)
    for (const [ms, count] of Object.entries(gfx.histogram)) all[ms] = (all[ms] ?? 0) + count;
  return [50, 90, 99].map((p) => percentileOfHistogram(all, p));
}

// ---------------------------------------------------------------- the big table

const known = (value) => value !== null && Number.isFinite(value);
const format = (value, digits) =>
  value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

// `value` gives one number or a list of numbers for a build. Ours is bold where it is worse than the starter.
// `better` is 'lower', 'higher', or null when neither is better.
function row(name, value, unit = '', { digits = 0, better = 'lower' } = {}) {
  const [before, after] = BUILDS.map((build) => (data[build] ? [value(build)].flat() : []));
  const worse = (number, index) =>
    known(before[index]) &&
    ((better === 'lower' && number > before[index]) ||
      (better === 'higher' && number < before[index]));
  const cell = (numbers, isOurs) => {
    if (!numbers.some(known)) return NONE;
    const texts = numbers.map((number, index) => {
      const text = known(number) ? format(number, digits) : NONE;
      return isOurs && worse(number, index) ? `**${text}**` : text;
    });
    return texts.join(' / ') + unit;
  };
  return `| ${name} | ${cell(before, false)} | ${cell(after, true)} |`;
}

// How many tries of a swipe check ended in this way.
function triesRow(name, triesOf, wanted, better) {
  const most = Math.max(...measured.map((build) => triesOf(build).length));
  const count = (build) => {
    const tries = triesOf(build);
    return tries.length ? tries.filter((one) => one === wanted).length : null;
  };
  return row(name, count, ` of ${most} tries`, { better });
}
const nextSwipe = (build) => pathOf(build, 'probes')?.nextSwipe?.outcomes ?? [];
const doubleSwipe = (build) => pathOf(build, 'probes')?.doubleSwipe?.outcomes ?? [];
const shortFlick = (build) => pathOf(build, 'probes')?.shortFlick?.gradedPerTry ?? [];

const table = [
  '| | Starter (before) | Ours (after) |',
  '|---|---|---|',
  row('Collection: janky frames', (build) => middle(runsOf(build, 'fling'), janky), '%', {
    digits: 2,
  }),
  row(
    'Collection: frame time, normal / slow / slowest',
    (build) => percentiles(runsOf(build, 'fling')),
    ' ms',
  ),
  row('Collection: CPU time', (build) => middle(runsOf(build, 'fling'), cpu), ' ms'),
  row('Collection: memory after', (build) => middle(runsOf(build, 'fling'), memory), ' MB'),
  row(
    'Collection: downloaded per run',
    (build) => middle(runsOf(build, 'fling'), (run) => run.receivedMb),
    ' MB',
  ),
  row('Challenge: janky frames', (build) => middle(runsOf(build, 'challenge'), janky), '%', {
    digits: 2,
  }),
  row(
    'Challenge: frame time, normal / slow / slowest',
    (build) => percentiles(runsOf(build, 'challenge')),
    ' ms',
  ),
  row('Challenge: frames drawn, average', (build) => mean(runsOf(build, 'challenge'), frames), '', {
    better: null,
  }),
  row('Challenge: CPU time', (build) => middle(runsOf(build, 'challenge'), cpu), ' ms'),
  row('Challenge: memory after', (build) => middle(runsOf(build, 'challenge'), memory), ' MB'),
  row(
    'Challenge: drawing memory after (not in the line above)',
    (build) => middle(runsOf(build, 'challenge'), (run) => run.gfx.gpuCacheMb),
    ' MB',
  ),
  row('Reveal: janky frames', (build) => middle(finishOf(build), janky), '%', { digits: 2 }),
  row(
    'Reveal: frame time, normal / slow / slowest',
    (build) => percentiles(finishOf(build)),
    ' ms',
  ),
  row('Reveal: CPU time', (build) => middle(finishOf(build), cpu), ' ms'),
  row('Reveal: memory after', (build) => middle(finishOf(build), memory), ' MB'),
  // Only after `--only reveal` or `--long`.
  ...['common', 'rare', 'holo']
    .filter((rarity) => pathOf('ours', 'reveal')?.[rarity]?.runs?.length)
    .map((rarity) =>
      row(
        `Reveal preview, ${rarity}: janky frames`,
        (build) => middle(pathOf(build, 'reveal')?.[rarity]?.runs ?? [], janky),
        '%',
        { digits: 2 },
      ),
    ),
  row(
    'Cold start: first frame',
    (build) => pathOf(build, 'coldstart')?.total?.median ?? null,
    ' ms',
  ),
  row(
    'Cold start: first screen is drawn',
    (build) => pathOf(build, 'coldstart')?.visible?.median ?? null,
    ' ms',
  ),
  row(
    'Long run: memory in the last minute',
    (build) => pathOf(build, 'sustained')?.lastMinuteMb ?? null,
    ' MB',
  ),
  row('Long run: downloaded', (build) => pathOf(build, 'sustained')?.receivedMb ?? null, ' MB'),
  triesRow('A fast second swipe grades the next card', nextSwipe, 'two cards', 'higher'),
  triesRow(
    'The same card is graded twice',
    (build) => [...nextSwipe(build), ...doubleSwipe(build)],
    'same card twice',
    'lower',
  ),
  triesRow('A short, fast flick counts', shortFlick, 1, 'higher'),
  row('APK size', (build) => phones[build].apk.bytes / 1e6, ' MB', { digits: 1 }),
].join('\n');

const eachRun = (name, runs, value) =>
  `| ${name} | ${BUILDS.map((build) => runs(build).map(value).join(' · ') || NONE).join(' | ')} |`;
const perRun = [
  '| Each run | Starter | Ours |',
  '|---|---|---|',
  eachRun('Collection: janky %', (build) => runsOf(build, 'fling'), janky),
  eachRun('Challenge: janky %', (build) => runsOf(build, 'challenge'), janky),
  eachRun('Challenge: frames drawn', (build) => runsOf(build, 'challenge'), frames),
  eachRun('Challenge: CPU ms', (build) => runsOf(build, 'challenge'), cpu),
  eachRun('Reveal: janky %', finishOf, janky),
].join('\n');

// ---------------------------------------------------------------- what went wrong in the runs

const { constants } = phones[measured[0]];
const { slower } = constants.CONTROL;
const fastest = fastestControl(measured.flatMap((build) => data[build].control ?? []));
const warnings = measured.flatMap((build) => {
  const { trial, crashLines, paths } = data[build];
  const slow = slowPaths(data[build], fastest, slower);
  const slowTimes = slowControls(data[build], fastest, slower).map(describe);
  // The previews of the reveal are one level deeper: common, rare and holo.
  const failures = Object.entries(paths).flatMap(([name, result]) =>
    [result, ...Object.values(name === 'reveal' ? result : {})].flatMap((one) => [
      ...(one?.error ? [`${name} stopped: ${one.error}`] : []),
      ...(one?.failures ?? []).map((each) => `${each.run}, try ${each.attempt}: ${each.error}`),
    ]),
  );
  return [
    ...(trial ? [`TRIAL RUN, not the final numbers. ${trial}`] : []),
    ...(slowTimes.length
      ? [`The device had slowed down: Android Settings ${slowTimes.join(', ')}. ${WHAT_TO_DO}`]
      : []),
    ...(slow.length ? [`Do not use these results, repeat them: ${slow.join(', ')}.`] : []),
    ...(crashLines ? [`${crashLines} crash or JS error lines, see \`logcat.txt\`.`] : []),
    ...failures,
  ].map((text) => `- **${build}:** ${text}`);
});

// ---------------------------------------------------------------- the charts

const link = (file) => path.relative(out, file).replaceAll('\\', '/');
mkdirSync(charts, { recursive: true });

const framesChart = path.join(charts, 'frame-times.svg');
const groups = [
  ['fling', 'Collection'],
  ['challenge', 'Challenge'],
]
  .filter(([name]) => measured.some((build) => runsOf(build, name).length))
  .map(([name, title]) => {
    const [before, after] = BUILDS.map((build) => percentiles(runsOf(build, name)));
    return {
      title,
      bars: ['p50', 'p90', 'p99'].map((bar, index) => ({
        name: bar,
        values: [before[index], after[index]],
      })),
    };
  });
if (groups.length)
  writeFileSync(
    framesChart,
    barChart({
      title: 'Frame time, all measured runs together',
      note: 'Milliseconds, lower is better. p90: 90% of the frames took this long or less',
      names: ['Starter', 'Ours'],
      groups,
    }),
  );

const memoryChart = path.join(charts, 'memory.svg');
const series = measured
  .filter((build) => loopOf(build).length)
  .map((build) => ({
    name: build === 'ours' ? 'Ours' : 'Starter',
    kind: build === 'ours' ? 'after' : 'before',
    points: loopOf(build).map((one) => [one.seconds / 60, one.totalPss]),
  }));
if (series.length)
  writeFileSync(
    memoryChart,
    lineChart({
      title: 'Memory of the app during the long run',
      note: `Total PSS in MB, one sample every ${constants.MEMORY_EVERY / 1000} seconds`,
      series,
    }),
  );

// ---------------------------------------------------------------- the report

const phone = phones[measured[0]];
const buildLines = measured.map((build) => {
  const { date, apk } = phones[build];
  return `- **${build === 'ours' ? 'Ours' : 'Starter'}:** \`${apk.file}\`, ${format(apk.bytes, 0)} bytes, SHA-256 \`${apk.sha256.slice(0, 16)}…\`. Measured ${date.slice(0, 16).replace('T', ' ')} UTC.`;
});
const controls = measured.flatMap((build) => (data[build].control ?? []).map((one) => one.p90));

const parts = [
  `# Performance results

Release builds, before (the starter) and after (ours). Made by \`perf/report.mjs\` from the raw files. Do not edit by hand.${official ? ' How to run the test: [README.md](README.md).' : ''}`,

  official &&
    `## In short

- **Better, the collection:** janky frames 10.02% → 2.97%, half the CPU time, and photos are not downloaded again (64 MB → 0 MB a run).
- **Better, the swipes:** a fast second swipe counts (0 of 3 → 3 of 3), and no card is graded twice (4 of 6 → 0 of 6).
- **About equal:** how smooth the challenge is (3.68% → 4.09% janky frames).
- **Worse:** the challenge's CPU time, cold start, memory and APK size. The reasons are in "Where ours is worse, and why".`,

  warnings.length && `## Problems in this run\n\n${warnings.join('\n')}`,

  `## Device and builds

- **Device:** ${phone.emulator ? 'emulator, ' : ''}${phone.model}, API ${phone.sdk}, ${phone.cores} CPU cores, ${format(phone.memTotalKb / 1024, 0)} MB RAM seen by Android, ${phone.screen.width}x${phone.screen.height} at ${phone.screen.density} dpi.
${buildLines.join('\n')}${
    official
      ? `
- **RAM:** set to 2 GB, but this emulator version raises it to 2,560 MB. **Graphics:** drawn by the PC's graphics card.`
      : ''
  }
- **Speed check:** the p90 of scrolling Android's own Settings, at each check: ${controls.join(', ')} ms.${official ? ' So the emulator kept its speed. If one check is more than 1.5 times the fastest, the script prints a warning and this document starts with "Problems in this run".' : ''}`,

  `## Before and after

**Bold** = ours is worse. Values are medians of the runs, unless the row says otherwise. Frame times are from all runs together.

${table}

- **Janky frames:** frames that came too late, counted by Android.
- **Frame time, normal / slow / slowest:** half, 90% and 99% of the frames took this long or less (p50, p90, p99).
- **CPU time:** work done by all threads of the app. **Memory:** Android's total for the app (PSS).
- **Reveal:** the starter has none, so there is no "before".

${perRun}`,

  groups.length &&
    `## Frame times

![Frame times of both builds, for the collection and the challenge](${link(framesChart)})

How long frames take. ${official ? 'Our slowest frames are much shorter in the collection, and longer in the challenge.' : ''}`,

  series.length &&
    `## The long run

![Memory of both builds over time](${link(memoryChart)})

Memory while the script scrolls, opens a card and goes back, again and again.`,
];

if (official) {
  const [starter, ours] = BUILDS.map((build) => pathOf(build, 'sustained'));
  const mb = (value) => Math.round(value);
  const secondMinute = median(
    loopOf('ours')
      .filter(({ seconds }) => seconds >= 60 && seconds < 120)
      .map((one) => one.totalPss),
  );
  parts.push(
    `### What memory does, and why

In the ${ours.minutes}-minute run, ours goes from ${mb(ours.startMb)} MB to ${mb(secondMinute)} MB in the second minute, while photos and lists load. Then it rises slowly, to ${mb(ours.lastMinuteMb)} MB in the last minute. The starter ends at ${mb(starter.lastMinuteMb)} MB. On the home screen, after Android asked for memory back, ours falls to ${mb(ours.settledMb)} MB and the starter to ${mb(starter.settledMb)} MB.

The slow rise comes from the animated parts of the card page: a test build without them hardly grew. We think the animation library, Reanimated, keeps the views of a closed page until a later clean-up. It has an [open issue](https://github.com/software-mansion/react-native-reanimated/issues/11501) about this. Our own two tries to clean up did not clearly lower the total, so nothing is fixed. The numbers are in [DECISIONS.md, section 5](../DECISIONS.md#5-not-done-and-next). Five minutes are too short to rule out a leak, so we also looked at longer runs.

They were made by hand, on older or test builds. Their raw files are not in the repo:

- **30 minutes:** memory rose from 210 to 271 MB and did not level off.
- **320 card openings:** memory peaked at 258 MB, then fell by itself.`,

    `## Where ours is worse, and why

- **Challenge, CPU:** ours draws about 440 frames in 10 seconds, the starter about 340. Our keys and the word show the result after every swipe. Each frame also costs about 16% more. Together: 2,390 against 1,590 ms.
- **Challenge, janky frames:** 4.09% against 3.68%. We call this equal, not better. The official runs do not overlap, but on a quiet PC the same build gave 3.6 to 4.3% on the same day, and the starter's runs reach 3.92%. On a busy PC ours went up to 8%. Those extra runs are not in the repo. The slowest frames (p99) are clearly longer.
- **Cold start:** 450 ms of the first-screen time is a wait we chose, so Today moves in after the splash. The first frame is later too. We did not measure why.
- **Memory:** closed card pages stay for a while, as explained above. The challenge also keeps the next cards ready.
- **APK:** 66.6 against 53.8 MB. Both files carry two processor types. For one type the gap is about 7 MB.`,

    `## A swipe is saved while JavaScript is blocked

A later fix. Before, a swipe made while JavaScript was blocked was lost when the app was then killed. Now the UI thread saves the answer itself. The tables above were measured before this fix, and before undo.

### What it costs

The swipe screen, before the fix (commit \`2a1b427\`) and after it. The same script and the same emulator, 29 December 2026.

| 8 swipes in 10 seconds, median of 9 | Before the fix | After the fix |
|---|---|---|
| Janky frames | 1.79% | 1.47% |
| Frame time, normal / slow / slowest, all frames of the 9 runs together | 20 / 24 / 36 ms | 20 / 24 / 34 ms |
| Frames drawn | 613 | 616 |
| CPU time | 3,710 ms | 3,470 ms |
| CPU time, UI thread | 1,360 ms | 1,260 ms |
| CPU time, JavaScript thread | 470 ms | 450 ms |
| Memory after | 179 MB | 180 MB |
| A day with one undo (9 swipes, 8 counted), median of 6: janky frames | 1.84% | 1.69% |
| A day with one undo (9 swipes, 8 counted), median of 6: CPU time | 3,900 ms | 4,095 ms |

| Each run | Before the fix | After the fix |
|---|---|---|
| Janky %, 8 swipes | 1.13 · 0.82 · 1.79 · 1.98 · 2.46 · 2.28 · 2.43 · 1.14 · 0.99 | 1.46 · 1.14 · 0.97 · 1.95 · 2.76 · 1.95 · 1.47 · 1.79 · 0.96 |
| CPU ms, 8 swipes | 3260 · 3220 · 3830 · 3710 · 4020 · 4430 · 4480 · 3490 · 3320 | 3360 · 3300 · 3300 · 3930 · 4830 · 3700 · 3450 · 3840 · 3470 |
| Janky %, with an undo | 1.42 · 1.13 · 2.27 · 2.26 · 1.42 · 2.26 | 1.41 · 1.55 · 1.83 · 1.40 · 1.83 · 2.57 |
| CPU ms, with an undo | 3670 · 3610 · 4130 · 4000 · 3800 · 4730 | 3750 · 4060 · 4130 · 4200 · 4000 · 4700 |

**No cost was seen.** Every difference is smaller than the difference between two runs of the same build. We do not claim that the fix made anything faster.

| The 600 ms after the finger is up | Before the fix | After the fix |
|---|---|---|
| After the 8th swipe: late frames | 19 of 288 | 18 of 300 |
| After the 8th swipe: longest frame, median of 9 | 63 ms | 52 ms |
| After an undo: late frames | 2 of 201 | 2 of 199 |
| After an undo: longest frame, median of 6 | 31 ms | 34 ms |

The 8th swipe has the longest frames in both builds.

**The saving itself,** timed on the UI thread in a test build: 51 swipes, median 0.07 ms, 90% under 0.3 ms, longest 3.1 ms. Three undos: 0.05, 0.06 and 0.48 ms. A frame has 16.7 ms.

- **The runs:** three for each build, in the order before, after, after, before, before, after. Each one with a cold boot. A new install when the build changed (4 of the 6 runs). In each run 3 days of 8 swipes and 2 days with an undo. All swipes counted.
- **Speed check:** 17 to 21 ms in all six runs.
- **Not counted:** three runs of a first try, which had one boot for all runs. The emulator slowed down (speed check 38 ms), so we stopped it and measured again with a cold boot for each run. Their janky medians: 1.1% and 1.6% after the fix, 6.5% before it. So leaving them out does not help the fix. Only the first run of that try, right after the boot, is in the tables.
- **The two builds** have one processor type (x86_64). The handed-in APK has the same JavaScript as the measured one.
- The raw files, the extra script for the undo days and the script that made the medians are not in the repo.

### How it was checked

"Block JS" in the developer menu, a swipe inside the 2 seconds, then the app is killed while JavaScript is still blocked. Release builds, on the emulator. The steps: [TESTING.md](TESTING.md#blocked-and-killed).

| JavaScript blocked, then killed | Before the fix | The handed-in APK |
|---|---|---|
| One swipe | **Lost** 6 of 6 | Kept 7 of 7 |
| Three fast swipes | **Lost** 3 of 3 | Kept 3 of 3 |
| **The 8th swipe** | **Lost** in the one try | Kept 3 of 3: one new card, the reveal comes, nothing left to send |
| **The 8th swipe, offline** | Not tried | Kept in the one try: sent once when online again |
| **Undo,** killed about 0.8 s later. JavaScript not blocked | Not tried in this way | The undo stayed 6 of 6 |

**Known limits**

- A kill during the card's flight still loses that swipe: up to 350 ms, or 150 ms with reduced motion. It is saved when the flight ends.
- Undo does nothing while JavaScript is blocked, because the key needs JavaScript. The swipe stays.
- A kill right after the undo tap (0.02 to 0.35 s) can miss the undo: missed 4 of 11 times with an earlier build of the fix, and 3 of 10 times before the fix (two more tries not counted: the count could not be read after an Android "not responding" dialog).
- "Counted once" was read from the app: one new card, and no finish left to send. The network was not logged.
- Not checked on a real phone, on an arm64 processor or on iOS.`,

    `## Raw files

The brief asks for the raw output of every run. For the tables of the two official runs it is in the repo, one folder for each build: [\`results/official-starter/starter/\`](results/official-starter/starter/) and [\`results/official-ours/ours/\`](results/official-ours/ours/).

In the file names, \`fling\` means the collection test and \`finish\` means the reveal.

| File | What it is |
|---|---|
| \`summary.json\`, \`device.json\` | All numbers; the device and the build |
| \`*.gfxinfo.txt\`, \`*.framestats.csv\` | Android's frame counts; the single frames |
| \`*.meminfo.txt\`, \`*.threads.txt\` | Memory; CPU time of each thread |
| \`*.marks.txt\` | When each finger movement started and ended |
| \`coldstart.*.txt\` | Every cold start |
| \`sustained.memory.csv\` | Memory over the long run |
| \`probes.json\`, \`control.*.txt\` | The swipe checks; the speed checks |
| \`logcat.txt\` | Crashes and errors: none |
| \`fling.stop-*.png\` | The screen after a stopped fling: [starter](results/official-starter/starter/fling.stop-0s.png) (no photos yet), [ours](results/official-ours/ours/fling.stop-0s.png) |`,
  );
}

const file = path.join(out, 'RESULTS.md');
writeFileSync(
  file,
  `${parts
    .filter(Boolean)
    .map((part) => part.trim())
    .join('\n\n')}\n`,
);
console.log(`Written: ${file}`);
