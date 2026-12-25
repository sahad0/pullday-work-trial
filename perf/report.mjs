// Turns the summary.json and device.json of both builds into a report and two charts.
//   node perf/report.mjs                    the two official runs in the repo -> perf/RESULTS.md, perf/charts/
//   node perf/report.mjs --label <folder>   your own runs in results/<folder>/ -> a report in that folder
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { barChart, lineChart } from './lib/charts.mjs';
import { median, percentileOfHistogram, spread } from './lib/parse.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RESULTS = path.join(HERE, 'results');
const BUILDS = ['starter', 'ours'];
const { values: options } = parseArgs({ options: { label: { type: 'string' } } });

// The explaining text is about the official runs, so it is left out for other runs.
const official = !options.label;
const folders = Object.fromEntries(BUILDS.map((build) => [build, path.join(RESULTS, options.label ?? `official-${build}`, build)]));
const out = official ? HERE : path.join(RESULTS, options.label);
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

// ---------------------------------------------------------------- small helpers

const show = (value, unit = '') => (value === null || value === undefined || Number.isNaN(value) ? NONE : `${value}${unit}`);
const thousands = (value) => (Number.isFinite(value) ? Math.round(value).toLocaleString('en-US') : NONE);
const showSpread = (values, unit = '', digits = 1) => {
  const found = Array.isArray(values) ? spread(values, digits) : values;
  if (!found) return NONE;
  return found.min === found.max ? `${found.median}${unit}` : `${found.median}${unit} (${found.min}–${found.max})`;
};
const row = (name, value) => `| ${name} | ${BUILDS.map((build) => (data[build] ? value(data[build], build) ?? NONE : NONE)).join(' | ')} |`;
const head = '| | Starter (before) | Ours (after) |\n|---|---|---|';
const table = (...rows) => [head, ...rows].join('\n');
const runsOf = (build, name) => data[build]?.paths[name]?.runs ?? [];
const link = (file) => path.relative(out, file).replaceAll('\\', '/');
const mb = (bytes) => (bytes / 1e6).toFixed(1);

function pooledPercentile(runs, p) {
  const all = {};
  for (const { gfx } of runs) for (const [ms, count] of Object.entries(gfx.histogram)) all[ms] = (all[ms] ?? 0) + count;
  return runs.length ? percentileOfHistogram(all, p) : null;
}
const middle = (runs, value) => (runs.length ? median(runs.map(value)) : null);
const each = (value, unit = '') => (runs) => `${runs.map((run) => show(value(run))).join(' · ')}${unit}`;
const share = (runs, key) => {
  const frames = runs.reduce((sum, run) => sum + run.gfx.frames, 0);
  const slow = runs.reduce((sum, run) => sum + run.gfx[key], 0);
  return frames ? `${slow} of ${frames} (${((100 * slow) / frames).toFixed(1)}%)` : NONE;
};
const CPU = { ui: 'UI thread', render: 'RenderThread', js: 'JS thread', images: 'Picture threads', other: 'All other threads' };

// The same lines for every path with frames.
function frameLines(line, movement) {
  const of = (value) => (runs) => (runs.length ? value(runs) : NONE);
  return [
    line('**Janky frames**, median (lowest–highest run)', of((runs) => showSpread(runs.map((run) => run.gfx.jankyPercent), '%', 2))),
    line('Janky frames, each run', of(each((run) => run.gfx.jankyPercent, ' %'))),
    line('**Frame time p50 / p90 / p99**, all runs together', of((runs) => `${[50, 90, 99].map((p) => pooledPercentile(runs, p)).join(' / ')} ms`)),
    line('Frame time p90, each run', of(each((run) => run.gfx.p90, ' ms'))),
    line('Frame time p99, each run', of(each((run) => run.gfx.p99, ' ms'))),
    line('Frames over 16.7 ms', of((runs) => share(runs, 'over16'))),
    line('Frames over 33 ms', of((runs) => share(runs, 'over33'))),
    ...(movement
      ? [
          line(`Frames drawn during one finger movement of ${movement} ms`, of((runs) => `${middle(runs, (run) => run.movement.framesPerSwipe?.median ?? NaN)} of about ${Math.round(movement / 16.7)}`)),
          line('Longest time without a new frame while the finger moves, median and worst', of((runs) => `${middle(runs, (run) => run.movement.longestGapMs?.median ?? NaN)} ms, ${Math.max(...runs.map((run) => run.movement.longestGapMs?.max ?? 0))} ms`)),
        ]
      : []),
    line('**CPU time, whole app**, median (lowest–highest run)', of((runs) => showSpread(runs.map((run) => run.cpuMs.total), ' ms', 0))),
    ...Object.entries(CPU).map(([key, name]) => line(`– ${name}`, of((runs) => showSpread(runs.map((run) => run.cpuMs[key]), ' ms', 0)))),
    line('**Memory** (total PSS), before → after', of((runs) => `${Math.round(middle(runs, (run) => run.memoryBefore.totalPss))} → ${Math.round(middle(runs, (run) => run.memoryAfter.totalPss))} MB`)),
    line('– Java heap / native heap, after', of((runs) => `${Math.round(middle(runs, (run) => run.memoryAfter.javaHeap))} / ${Math.round(middle(runs, (run) => run.memoryAfter.nativeHeap))} MB`)),
    line('– Drawing memory (`gfxinfo`, not in PSS here), after', of((runs) => showSpread(runs.map((run) => run.gfx.gpuCacheMb), ' MB', 0))),
    line('Downloaded per run (whole phone)', of((runs) => showSpread(runs.map((run) => run.receivedMb), ' MB'))),
    line('PC busy during the runs', of((runs) => showSpread(runs.map((run) => run.computerBusyPercent), '%', 0))),
    line('Measured runs', of((runs) => runs.length)),
  ];
}

const failedRuns = (name) =>
  BUILDS.flatMap((build) => {
    const found = data[build]?.paths[name];
    if (!found) return [];
    if (found.error) return [`- **${build}: this path stopped.** ${found.error}`];
    return (found.failures ?? []).map((one) => `- ${build}, ${one.run}, try ${one.attempt}: ${one.error}`);
  }).join('\n');

// ---------------------------------------------------------------- the long run, in numbers

const long = Object.fromEntries(BUILDS.map((build) => [build, data[build]?.paths.sustained]));
const loopOf = (build) => (long[build]?.samples ?? []).filter((one) => one.phase === 'loop');
const inMinute = (build, minute) => loopOf(build).filter(({ seconds }) => seconds >= minute * 60 && seconds < (minute + 1) * 60);

// MB per minute of a straight line through the samples from this minute on.
function trend(build, fromMinute, key = 'totalPss') {
  const points = loopOf(build).filter(({ seconds }) => seconds >= fromMinute * 60).map((one) => [one.seconds / 60, one[key]]);
  if (points.length < 3) return NONE;
  const mean = (index) => points.reduce((sum, point) => sum + point[index], 0) / points.length;
  const [x, y] = [mean(0), mean(1)];
  const slope = points.reduce((sum, [a, b]) => sum + (a - x) * (b - y), 0) / points.reduce((sum, [a]) => sum + (a - x) ** 2, 0);
  return `${slope >= 0 ? '+' : ''}${slope.toFixed(1)}`;
}
const rangeFrom = (build, fromMinute, key = 'totalPss') => {
  const values = loopOf(build).filter(({ seconds }) => seconds >= fromMinute * 60).map((one) => one[key]);
  return [Math.min(...values), Math.max(...values)];
};
// The biggest step between two samples next to each other.
const biggestStep = (build, fromMinute) => {
  const values = loopOf(build).filter(({ seconds }) => seconds >= fromMinute * 60).map((one) => one.totalPss);
  return Math.max(...values.slice(1).map((value, index) => Math.abs(value - values[index])));
};
const minuteMedian = (build, minute, key = 'totalPss') => Math.round(median(inMinute(build, minute).map((one) => one[key])));

// ---------------------------------------------------------------- the parts of the report

const anyPhone = phones.ours ?? phones.starter;
const { constants } = anyPhone;
const trial = BUILDS.map((build) => data[build]?.trial).find(Boolean);
const parts = [];

parts.push(`# Performance results

Made by \`perf/report.mjs\` from ${BUILDS.map((build) => `\`${link(folders[build])}/\``).join(' and ')}. Do not edit this file by hand.`);
if (trial) parts.push(`> **TRIAL RUN. These are not the final numbers.** ${trial}`);
parts.push(`"Starter" is the app as we got it. "Ours" is our build. Lower is better, except for "frames drawn" and the counted swipes. What each number means, and what it cannot show: [README.md](${link(path.join(HERE, 'README.md'))}).`);

const PROBE = (name, right) => ({ paths }) => {
  const tries = paths.probes?.[name]?.gradedPerTry;
  return tries ? `${right(tries)} (${tries.join(', ')})` : NONE;
};
const pathRow = (name, pathName, value) => row(name, (_, build) => (runsOf(build, pathName).length ? value(runsOf(build, pathName)) : NONE));

parts.push(`## In short

${table(
  pathRow('Collection: janky frames', 'fling', (runs) => showSpread(runs.map((run) => run.gfx.jankyPercent), '%', 2)),
  pathRow('Collection: frame time p50 / p90 / p99', 'fling', (runs) => `${[50, 90, 99].map((p) => pooledPercentile(runs, p)).join(' / ')} ms`),
  pathRow('Collection: downloaded per run', 'fling', (runs) => showSpread(runs.map((run) => run.receivedMb), ' MB')),
  pathRow('Challenge: janky frames', 'challenge', (runs) => showSpread(runs.map((run) => run.gfx.jankyPercent), '%', 2)),
  pathRow('Challenge: frame time p50 / p90 / p99', 'challenge', (runs) => `${[50, 90, 99].map((p) => pooledPercentile(runs, p)).join(' / ')} ms`),
  pathRow('Challenge: CPU time, whole app', 'challenge', (runs) => showSpread(runs.map((run) => run.cpuMs.total), ' ms', 0)),
  row('Fast second swipe grades one card', PROBE('doubleSwipe', (tries) => `${tries.filter((one) => one === 1).length} of ${tries.length} tries`)),
  row('Short fast flick counts', PROBE('shortFlick', (tries) => `${tries.filter((one) => one === 1).length} of ${tries.length} tries`)),
  row('Cold start: first frame', ({ paths }) => showSpread(paths.coldstart?.total, ' ms')),
  row('Cold start: first screen is drawn', ({ paths }) => showSpread(paths.coldstart?.visible, ' ms')),
  row('Long run: memory in the last minute', (_, build) => show(long[build]?.lastMinuteMb && Math.round(long[build].lastMinuteMb), ' MB')),
  row('Long run: downloaded', (_, build) => (long[build]?.receivedMb === undefined ? NONE : `${thousands(long[build].receivedMb)} MB`)),
  row('APK', (_, build) => `${mb(phones[build].apk.bytes)} MB`),
)}

Medians, with the lowest and highest run in brackets. For the two swipe rows, the brackets have the number of cards graded in each try.`);

if (official) {
  parts.push(`**Better:** the collection, the swipes that count, and the data that is downloaded. **Worse:** the first frame, the work of the challenge, and the APK size. **About the same:** memory in the long run, janky frames in the challenge, and the time until the first screen is drawn. The reasons are in [Where ours is worse](#where-ours-is-worse-and-why).`);
}

parts.push(`## Device and builds

${table(
  row('Measured', (_, build) => phones[build].date.replace('T', ' ').slice(0, 16) + ' UTC'),
  row('Device', (_, build) => `${phones[build].emulator ? 'Emulator, ' : ''}${phones[build].model}, API ${phones[build].sdk}, ${phones[build].screen.width}x${phones[build].screen.height} at ${phones[build].screen.density} dpi, ${Math.round(phones[build].refreshRate)} Hz`),
  row('CPU cores', (_, build) => phones[build].cores),
  row('RAM seen by Android (`MemTotal`)', (_, build) => `${thousands(phones[build].memTotalKb)} kB`),
  row('Emulator version', (_, build) => show(phones[build].emulatorVersion)),
  row('Drawn by', (_, build) => show(phones[build].renderer)),
  row('Compile state', (_, build) => `\`${phones[build].compileState}\``),
  row('Build', () => 'Release'),
  row('APK', (_, build) => `${phones[build].apk.file}, ${thousands(phones[build].apk.bytes)} bytes`),
  row('SHA-256', (_, build) => `\`${phones[build].apk.sha256.slice(0, 16)}…\``),
  row('Control: Android Settings, frame time p90, at the start and after each path', ({ control }) => (control?.length ? `${control.map((one) => one.p90).join(' · ')} ms` : NONE)),
  row('Crashes and JS errors in the log', ({ crashLines }) => (crashLines ? `**${crashLines}, see \`logcat.txt\`**` : show(crashLines))),
)}`);

if (official) {
  parts.push(`- **More RAM than your emulator.** You test with 2 GB. We set 2,048 MB, but emulator ${anyPhone.emulatorVersion} raises it to its minimum for API 34, which is 2,560 MB.
- **The PC's graphics card draws** (GPU mode \`host\`). With software drawing, all frame numbers change. We did not measure that.
- **Same conditions for both:** the same emulator on the same morning, a cold boot and 60 seconds of waiting before each build, and a quiet PC. The control is the same scrolling in Android's own Settings. It shows that the emulator kept its speed.
- **Not a real phone.** Compare the two columns. Do not read the values as those of a phone.`);
}

const controls = BUILDS.flatMap((build) => (data[build]?.control ?? []).map((one) => one.p90));
if (Math.max(...controls) > Math.min(...controls) * constants.CONTROL.slower) {
  parts.push(`> **The device did not keep the same speed.** The control went from ${Math.min(...controls)} to ${Math.max(...controls)} ms. Do a cold boot and measure both builds again.`);
}

mkdirSync(charts, { recursive: true });
const groups = [['fling', 'Collection'], ['challenge', 'Challenge']]
  .map(([name, title]) => ({
    title,
    bars: [50, 90, 99].map((p) => ({ name: `p${p}`, values: BUILDS.map((build) => pooledPercentile(runsOf(build, name), p)) })),
  }))
  .filter(({ bars }) => bars.some(({ values }) => values.some((value) => value !== null)));
if (groups.length) {
  const file = path.join(charts, 'frame-times.svg');
  writeFileSync(file, barChart({
    title: 'Frame time, all measured runs together',
    note: `Milliseconds, lower is better. p90: 90% of the frames took this long or less${trial ? '. TRIAL RUN' : ''}`,
    names: ['Starter', 'Ours'],
    groups,
  }));
  parts.push(`## Frame times

![Frame times of both builds, for the collection and the challenge](${link(file)})

"Over 16.7 ms" is not "dropped". On this emulator Android gives a frame about two screen refreshes, and even a smooth frame often takes longer than 16.7 ms. **Janky frames** are the ones that missed their deadline, counted by Android.`);
}

for (const [name, title, note] of [
  ['fling', 'Collection: fling and stop', '11 hard flings, and 3 times a finger that stops the moving list. Every run starts in a new process at the top of the list.'],
  ['challenge', 'Challenge: 8 swipes', `Left, right and up, ${constants.SWIPE.dp} dp in ${constants.SWIPE.ms} ms, with fixed pauses. Every run is a new challenge in a new process.`],
]) {
  const line = (text, value) => row(text, (_, build) => value(runsOf(build, name)));
  parts.push(`## ${title}

${note}

${table(
    ...frameLines(line, name === 'fling' ? constants.FLING.ms : constants.SWIPE.ms),
    ...(name === 'challenge' ? [line('Swipes that counted, each run', (runs) => runs.map((run) => show(run.counted)).join(' · ') || NONE)] : []),
  )}
${failedRuns(name)}`);

  const pictures = [['starter', 'fling.stop-0s.png', 'Starter, right after the stop'], ['starter', 'fling.stop-1s.png', 'Starter, one second later'], ['ours', 'fling.stop-0s.png', 'Ours, right after the stop']]
    .map(([build, file, text]) => [path.join(folders[build], file), text])
    .filter(([file]) => existsSync(file));
  if (name === 'fling' && pictures.length) {
    parts.push(`### The screen after a hard fling is stopped

| ${pictures.map(([, text]) => text).join(' | ')} |
|${pictures.map(() => '---|').join('')}
| ${pictures.map(([file, text]) => `<img src="${link(file)}" width="250" alt="${text}">`).join(' | ')} |`);
    if (official) {
      parts.push(`- **Starter:** no photo is there when the list stops. One second later, 5 of the 9 cards in the three main rows are still empty.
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
  row(`Second swipe about ${constants.DOUBLE.gap} ms after the first, on the card that is flying away: cards graded in each try (1 is right)`, ({ paths }) => paths.probes?.doubleSwipe?.gradedPerTry.join(' · ')),
  row(`Short fast flick, ${constants.FLICK.dp} dp in ${constants.FLICK.ms} ms: cards graded in each try (1 is right)`, ({ paths }) => paths.probes?.shortFlick?.gradedPerTry.join(' · ')),
  row(`Normal swipe, ${constants.NORMAL.dp} dp in ${constants.NORMAL.ms} ms: counted`, ({ paths }) => (paths.probes?.normalSwipe ? `${show(paths.probes.normalSwipe.counted)} of ${paths.probes.normalSwipe.swipes}` : NONE)),
)}
${failedRuns('probes')}`);

parts.push(`## Cold start

${table(
  row('First frame (`TotalTime`)', ({ paths }) => showSpread(paths.coldstart?.total, ' ms')),
  row('– starts counted', ({ paths }) => show(paths.coldstart?.total?.n)),
  row('Main element of the first screen is drawn', ({ paths }) => showSpread(paths.coldstart?.visible, ' ms')),
  row('– starts counted', ({ paths }) => show(paths.coldstart?.visible?.n)),
)}

Median (lowest–highest start). The first start of each kind is thrown away.

- **Both builds are measured to the moment the main element of the first screen is drawn:** the counter of the challenge in the starter, the button of Today in ours.
- **The splash is not the same.** The starter's splash fades for 400 ms, and that is inside its time. Ours does not fade.
- **Ours starts signed in.** It restores the session and draws Today from saved data, without waiting for the network.
- **How exact it is:** the second time is read from screenshots, one every 0.1 to 0.2 seconds. Use it to compare, not as an exact time.${official ? `
- **What it proves:** the first frame of ours comes later. For the first screen the two ranges overlap, so we do not claim a gain. Without its fade, the starter would probably be faster.` : ''}
${failedRuns('coldstart')}`);

const reveal = data.ours?.paths.reveal;
const finish = data.ours?.paths.challenge?.finish ?? [];
if (reveal || finish.length) {
  const kinds = [
    ...['common', 'rare', 'holo'].map((rarity) => [`Preview: ${rarity}`, reveal?.[rarity]?.runs ?? []]),
    ['Real, after the challenge: streak, waiting card and turn', finish],
  ];
  const line = (text, value) => `| ${text} | ${kinds.map(([, runs]) => value(runs)).join(' | ')} |`;
  parts.push(`## Reveal (only ours)

The brief says the starter has no reveal, so there is no "before". Its screen only says "Reveal coming soon".

| | ${kinds.map(([name]) => name).join(' | ')} |
|---|${kinds.map(() => '---|').join('')}
${frameLines(line).join('\n')}

The previews start at the tap that turns the card, and last 3 seconds. The server chooses the rarity of the real one.
${reveal?.error ? `- **This path stopped.** ${reveal.error}` : Object.entries(reveal ?? {}).flatMap(([rarity, one]) => (one?.failures ?? []).map((failure) => `- ${rarity}, ${failure.run}, try ${failure.attempt}: ${failure.error}`)).join('\n')}`);
}

if (loopOf('starter').length || loopOf('ours').length) {
  const file = path.join(charts, 'memory.svg');
  writeFileSync(file, lineChart({
    title: 'Memory of the app during the long run',
    note: `Total PSS in MB, one sample every ${constants.MEMORY_EVERY / 1000} seconds${trial ? '. TRIAL RUN' : ''}`,
    series: BUILDS.filter((build) => loopOf(build).length).map((build) => ({
      name: build === 'ours' ? 'Ours' : 'Starter',
      kind: build === 'ours' ? 'after' : 'before',
      points: loopOf(build).map((one) => [one.seconds / 60, one.totalPss]),
    })),
  }));
  const minutes = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((minute) => BUILDS.some((build) => inMinute(build, minute).length > 1));
  const has = (value) => (_, build) => (loopOf(build).length ? value(build, long[build]) : NONE);
  parts.push(`## The long run: 5 minutes without a break

Each round: 3 flings, open a card, back, 2 flings back, Today, collection.

![Memory of both builds over time](${link(file)})

${table(
    ...minutes.map((minute) => row(`Minute ${minute + 1}, median (lowest–highest)`, has((build) => showSpread(inMinute(build, minute).map((one) => one.totalPss), ' MB', 0)))),
    row('Start', has((_, run) => `${Math.round(run.startMb)} MB`)),
    row('Peak', has((_, run) => `${Math.round(run.peakMb)} MB`)),
    row('End of the loop', has((_, run) => `${Math.round(run.endMb)} MB`)),
    row('15 s after going to the home screen', has((_, run) => (run.homeMb ? `${Math.round(run.homeMb)} MB` : NONE))),
    row('15 s after Android then asks for memory back (`send-trim-memory`)', has((_, run) => (run.settledMb ? `${Math.round(run.settledMb)} MB` : NONE))),
    row('Trend after the first minute / after the third', has((build) => `${trend(build, 1)} / ${trend(build, 3)} MB per minute`)),
    row('Views after the first minute, lowest–highest', has((build) => rangeFrom(build, 1, 'views').join('–'))),
    row('Downloaded (whole phone)', has((_, run) => `${thousands(run.receivedMb)} MB`)),
    row('Length', has((_, run) => `${run.minutes} minutes, ${run.rounds} rounds`)),
    row('A card was really open when checked', has((_, run) => (run.cards ? `${run.cards.opened} of ${run.cards.checked}` : NONE))),
    row('Closed by itself', has((_, run) => (run.crash ? `yes, after ${run.crash.seconds} s` : 'no'))),
  )}
${failedRuns('sustained')}`);

  if (official) {
    const [low, high] = rangeFrom('ours', 3);
    const first = loopOf('ours')[0];
    const heap = (minute) => minuteMedian('ours', minute, 'nativeHeap');
    const rest = (minute) => minuteMedian('ours', minute, 'privateOther');
    parts.push(`### What our memory does, and why

1. **It climbs fast in the first minute and slowly after that.** After the third minute, the samples lie between ${Math.round(low)} and ${Math.round(high)} MB. The medians of minute 4 and minute 5 are ${minuteMedian('ours', 3)} and ${minuteMedian('ours', 4)} MB.
2. **Most of the climb is the native heap:** ${Math.round(first.nativeHeap)} MB at the start, ${heap(1)} MB in minute 2, ${heap(4)} MB in minute 5. Android keeps the pixels of photos there. \`expo-image\` keeps shown photos in memory, up to a limit. We did not change that limit. The default of its library (Glide) is two screens full of pixels, about 20 MB here. So the photo cache explains a part of the climb, not all of it.
3. **The rest is "private other", which has the JS memory in it:** ${Math.round(first.privateOther)} MB at the start, ${rest(2)} MB in minute 3, ${rest(4)} MB in minute 5. This fits what the code keeps. The list goes further down in each round, and every loaded page of 100 cards stays in memory for 30 minutes after its last use. An opened card stays for 24 hours. The catalogue has 1,993 cards, so the pages have an end. We did not take a heap snapshot to prove this.
4. **The list itself does not grow.** FlashList uses the same rows again: ${rangeFrom('ours', 1, 'views').join(' to ')} views after the first minute, against ${rangeFrom('starter', 1, 'views').join(' to ')} in the starter.
5. **After the loop, memory goes down:** ${Math.round(long.ours.endMb)} MB at the end, ${Math.round(long.ours.homeMb)} MB on the home screen, ${Math.round(long.ours.settledMb)} MB after Android asked for memory back. The starter: ${Math.round(long.starter.endMb)}, ${Math.round(long.starter.homeMb)} and ${Math.round(long.starter.settledMb)} MB. So a part of ours could be given back. Both stay well above their start.

**Is there a leak?** Five minutes cannot answer that. A straight line through our samples gives ${trend('ours', 1)} MB per minute after the first minute, and ${trend('ours', 3)} after the third. The starter has ${trend('starter', 1)} and ${trend('starter', 3)}. But two of our samples next to each other differ by up to ${biggestStep('ours', 2).toFixed(0)} MB after the second minute, so a trend this small is not certain. After the loop, ours gave back ${Math.round(long.ours.endMb - long.ours.settledMb)} MB, so not all of the growth is a leak. A slow leak of 1 or 2 MB per minute is still possible. A longer run was not done.

**Compared with the starter:** the level is about the same. We did not make memory lower. The starter's memory also stops growing after the first minute, so these 5 minutes do not show the complaint "slower the longer I use it".

**Not in this chart:** graphics memory. \`dumpsys meminfo\` reports 0 for it on this emulator. The rows "drawing memory" above are a second source, and there ours needs more in the challenge.`);
  }
}

if (official) {
  const cell = (pathName, value, digits = 0) => BUILDS.map((build) => middle(runsOf(build, pathName), value).toFixed(digits));
  const versus = (name, [before, after], unit) => `| ${name} | ${before}${unit} | ${after}${unit} |`;
  const extra = (key) => {
    const [before, after] = cell('challenge', (run) => run.cpuMs[key]);
    return after - before;
  };
  const pooled = (pathName, p) => BUILDS.map((build) => pooledPercentile(runsOf(build, pathName), p));
  parts.push(`## Where ours is worse, and why

| | Starter | Ours |
|---|---|---|
${[
    versus('Cold start, first frame', BUILDS.map((build) => data[build].paths.coldstart.total.median), ' ms'),
    versus('Challenge, frame time p90', pooled('challenge', 90), ' ms'),
    versus('Challenge, frame time p99', pooled('challenge', 99), ' ms'),
    versus('Challenge, CPU time of the whole app', cell('challenge', (run) => run.cpuMs.total).map(Number).map(thousands), ' ms'),
    versus('Challenge, CPU time of the UI thread', cell('challenge', (run) => run.cpuMs.ui), ' ms'),
    versus('Challenge, memory after (PSS)', cell('challenge', (run) => run.memoryAfter.totalPss), ' MB'),
    versus('Challenge, drawing memory after', cell('challenge', (run) => run.gfx.gpuCacheMb), ' MB'),
    versus('Collection, frame time p50', pooled('fling', 50), ' ms'),
    versus('Collection, CPU time of the RenderThread', cell('fling', (run) => run.cpuMs.render).map(Number).map(thousands), ' ms'),
    versus('APK', BUILDS.map((build) => mb(phones[build].apk.bytes)), ' MB'),
  ].join('\n')}

- **Challenge, more to draw:** the starter moves one plain card. Ours has the top card, the next one behind it, a third one that loads its photo unseen, a card that shows the result, and three keys that react to the finger.
- **Challenge, a slower way to move things:** Reanimated sends each animated frame through React Native's normal update (Fabric), on the UI thread. The UI thread has ${extra('ui')} of the ${extra('total')} ms that ours needs more. So this is the likely reason, but we did not prove it. Reanimated has a setting that avoids it (\`ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS\`). We left it off, because its docs warn that a \`Pressable\` inside a moving view can lose its press, and we have those. What we get for this cost: a swipe that does not wait for JS.
- **Challenge, janky frames:** the medians are ${BUILDS.map((build) => `${spread(runsOf(build, 'challenge').map((run) => run.gfx.jankyPercent), 2).median}%`).join(' and ')}. Ours is a little higher, but the runs overlap, so this is no clear difference.
- **Collection:** the tiles are larger and turned, and their photos are there when the list stops. This is the likely reason, not a proven one. The middle frame is 1 ms slower, but the slow frames are nearly gone.
- **First frame:** we did not measure the cause. Likely it is the larger app: more native libraries to load and a larger JS file (4.3 MB against 3.5 MB in the APK).
- **APK:** the new native libraries (such as MMKV, SVG, AVIF and GIF pictures) are 10.8 of the 12.8 MB difference. Both APKs have every library twice, for \`arm64-v8a\` and \`x86_64\`, so each new one counts twice.

What we already changed to lower the cost of the challenge, with numbers: [TESTING.md](TESTING.md), entries R1 to R3 and P1.`);
}

parts.push(`## Read this before you use the numbers

- **Frames never drawn are in no percentage.** That is why the gap and the number of frames during a finger movement are in the tables.
- **Android's two ways to count differ.** These tables use its own histogram, which has every frame. The single rows (\`framestats\`) give times that are some milliseconds higher.
- **Drawing memory** is "Total GPU memory usage" of \`dumpsys gfxinfo\`. Most of it is cache that Android can free. It does not count everything on the graphics card.
- **Sizes:** the APK in millions of bytes. Memory and downloads in units of 1,048,576 bytes.`);

const file = path.join(out, 'RESULTS.md');
writeFileSync(file, `${parts.map((part) => part.trim()).join('\n\n')}\n`);
console.log(`Written: ${file}`);
