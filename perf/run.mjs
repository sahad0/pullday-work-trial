// Measures one build on one device. See README.md in this folder, or run it with --help.
// Exit code: 0 all paths done, 1 a path or the setup failed, 2 stopped by --stop-when-slow.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { ADB, connect, EMULATOR, run as adb, sleep } from './lib/adb.mjs';
import { createApp } from './lib/app.mjs';
import * as config from './lib/config.mjs';
import {
  describe,
  fastestControl,
  isSlow,
  slowControls,
  slowPaths,
  WHAT_TO_DO,
} from './lib/control.mjs';
import * as paths from './lib/paths.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ORDER = config.COUNTS.long.paths; // every path there is, in the order they run
const HELP = `node perf/run.mjs --apk <file> --build starter|ours [--device emulator-5556] [--label my-run]
  [--only ${ORDER.join(',')}] [--repeats 3] [--minutes 5]
  [--long] [--stop-when-slow] [--trial "<why these are not final numbers>"] [--password <of the test accounts>]`;
const { PACKAGE } = config;

const { values: options } = parseArgs({
  options: {
    apk: { type: 'string' },
    build: { type: 'string' },
    device: { type: 'string' },
    only: { type: 'string' },
    minutes: { type: 'string', default: String(config.SUSTAINED_MINUTES) },
    repeats: { type: 'string' },
    long: { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
    label: { type: 'string' },
    trial: { type: 'string' },
    password: { type: 'string' },
    'stop-when-slow': { type: 'boolean', default: false },
  },
});

function stopWith(message) {
  console.error(message);
  process.exit(1);
}

if (options.help) {
  console.log(HELP);
  process.exit(0);
}
const startedAt = Date.now();
const { build, apk } = options;
const counts = config.COUNTS[options.long ? 'long' : 'short'];
if (!['starter', 'ours'].includes(build)) stopWith('--build must be starter or ours');
if (!apk || !existsSync(apk)) stopWith('--apk must be the path of an APK file');
const minutes = Number(options.minutes);
const repeats = Number(options.repeats ?? counts.repeats);
if (!(minutes > 0) || !(repeats >= 1)) stopWith('--minutes and --repeats must be numbers above 0');
const chosen = options.only?.split(',') ?? counts.paths;
const unknown = chosen.filter((name) => !ORDER.includes(name));
if (unknown.length)
  stopWith(`Unknown path: ${unknown.join(', ')}. Choose from ${ORDER.join(', ')}`);

const log = (message) =>
  console.log(`${new Date().toTimeString().slice(0, 8)} [${build}] ${message}`);

async function chooseDevice() {
  const { out } = await adb(['devices']).catch((error) => stopWith(error.message));
  const ready = [...out.matchAll(/^(\S+)\tdevice$/gm)].map(([, serial]) => serial);
  if (options.device) {
    if (!ready.includes(options.device))
      stopWith(`${options.device} is not ready. Ready: ${ready.join(', ') || 'none'}`);
    return options.device;
  }
  if (ready.length !== 1)
    stopWith(`Name the device with --device. Ready: ${ready.join(', ') || 'none'}`);
  return ready[0];
}

// The phone itself does not know the version of its emulator, so ask the program in the SDK.
function emulatorVersion() {
  if (!EMULATOR) return null;
  return new Promise((resolve) => {
    execFile(EMULATOR, ['-version'], { timeout: 20_000, windowsHide: true }, (error, out) =>
      resolve(out?.match(/version ([\d.]+)/)?.[1] ?? null),
    );
  });
}

// The password of the test accounts is written in the README of the repo.
function testPassword() {
  const readme = path.join(HERE, '..', 'README.md');
  const found =
    existsSync(readme) &&
    readFileSync(readme, 'utf8').match(/password for all of them is `([^`]+)`/);
  return (
    options.password ??
    (found ? found[1] : stopWith('Give the password of the test accounts with --password'))
  );
}

const device = connect(await chooseDevice());
const prop = async (name) => (await device.shell(`getprop ${name}`)).trim();
const lastPair = (text) => [...text.matchAll(/(\d+)x(\d+)/g)].at(-1).slice(1).map(Number); // an override comes last
const [width, height] = lastPair(await device.shell('wm size'));
const density = Number([...(await device.shell('wm density')).matchAll(/: (\d+)/g)].at(-1)[1]);
const screen = { width, height, density };

const model = await prop('ro.product.model');
const sdk = await prop('ro.build.version.sdk');
const label = (options.label ?? `${model}-api${sdk}`).replace(/[^\w.-]+/g, '-');
const folder = path.join(HERE, 'results', label, build);
const summaryFile = path.join(folder, 'summary.json');
if (!options.only) rmSync(folder, { recursive: true, force: true }); // A full run replaces the last one.
mkdirSync(folder, { recursive: true });
const save = (name, data) => writeFileSync(path.join(folder, name), data);

const sha256 = createHash('sha256').update(readFileSync(apk)).digest('hex');
const before = existsSync(summaryFile) ? JSON.parse(readFileSync(summaryFile, 'utf8')) : undefined;
if (before && before.apk.sha256 !== sha256) {
  stopWith(`${folder} has numbers of another APK. Run without --only, or use another --label.`);
}

log(`adb: ${ADB}. Device: ${device.serial} (${model}, API ${sdk}). Results: ${folder}`);

// ---------------------------------------------------------------- install

async function isInstalled() {
  const file = (await device.shell(`pm path ${PACKAGE}`)).match(/package:(\S+)/)?.[1];
  return file !== undefined && (await device.shell(`sha256sum ${file}`)).startsWith(sha256);
}

const app = createApp(device, build, screen, log);
await device.shell('input keyevent 224; wm dismiss-keyguard; svc power stayon true');
if (!options.only || !(await isInstalled())) {
  log('installing a fresh copy ...');
  await device.on(['uninstall', PACKAGE]);
  const { out, err } = await device.on(['install', apk], { timeout: 300_000 });
  if (!out.includes('Success')) stopWith(`Install failed: ${out} ${err}`);
}
const compiled = (
  await device.shell(`cmd package compile -m ${config.COMPILE_MODE} -f ${PACKAGE}`, {
    timeout: 180_000,
  })
).trim();
await device.shell('logcat -c');
await app.fresh();
if (app.ours) await app.signIn(testPassword());
await app.findTabs();

const serialIsEmulator = device.serial.startsWith('emulator-');
const memTotal = (await device.shell('grep MemTotal /proc/meminfo')).match(/\d+/)[0];
const installed = await device.shell(`dumpsys package ${PACKAGE}`);
const info = {
  date: new Date().toISOString(),
  serial: device.serial,
  model,
  sdk: Number(sdk),
  fingerprint: await prop('ro.build.fingerprint'),
  screen,
  refreshRate: Number((await device.shell('dumpsys display')).match(/fps=([\d.]+)/)?.[1]) || null,
  cores: Number((await device.shell('nproc')).trim()),
  memTotalKb: Number(memTotal),
  renderer: (await device.shell('dumpsys SurfaceFlinger')).match(/^\s*GLES: (.*)$/m)?.[1] ?? null,
  glesDriver: await prop('ro.hardware.egl'),
  emulator: (await prop('ro.kernel.qemu')) === '1' || model.includes('sdk_gphone'),
  emulatorVersion: serialIsEmulator ? await emulatorVersion() : null, // of the SDK on this computer
  animationScale: (await device.shell('settings get global animator_duration_scale'))
    .trim()
    .replace('null', 'not set (1)'),
  compileMode: config.COMPILE_MODE,
  compileResult: compiled,
  compileState: installed.match(/\[status=[^\]]+\] \[reason=[^\]]+\]/)?.[0] ?? null,
  versionName: installed.match(/versionName=(\S+)/)?.[1] ?? null,
  apk: { file: path.basename(apk), bytes: statSync(apk).size, sha256 },
  trial: options.trial ?? null,
  counts: { ...counts, repeats },
  computer: `${process.platform} ${process.arch}, node ${process.version}`,
  constants: { ...config },
};
save(
  options.only ? `device.${chosen.join('-')}.json` : 'device.json',
  JSON.stringify(info, null, 2),
);
if (!existsSync(path.join(folder, 'device.json')))
  save('device.json', JSON.stringify(info, null, 2));

// ---------------------------------------------------------------- the paths

const summary = before ?? {
  build,
  label,
  date: info.date,
  trial: info.trial,
  apk: info.apk,
  paths: {},
};
if (options.trial) summary.trial = options.trial;
const ctx = { device, app, log, save, screen, counts, repeats, minutes };
let failed = false;
summary.control ??= [];

// The other build under the same label ran on the same device, so its controls count too. The report does the same.
const otherFile = path.join(
  HERE,
  'results',
  label,
  build === 'ours' ? 'starter' : 'ours',
  'summary.json',
);
const otherControls = existsSync(otherFile)
  ? (JSON.parse(readFileSync(otherFile, 'utf8')).control ?? [])
  : [];
const { slower } = config.CONTROL;
const fastest = () => fastestControl([...summary.control, ...otherControls]);
let lastControl = null; // its p90, or null when it could not be measured
let stopped = false;

async function checkSpeed(when) {
  summary.control = summary.control.filter((one) => one.when !== when);
  lastControl = null;
  let now;
  try {
    now = await paths.control(ctx, when);
  } catch (error) {
    log(`! control: ${error.message}`);
    return;
  }
  const isFirst = fastest() === null;
  summary.control.push(now);
  lastControl = now.p90;
  if (when === 'start' && isFirst)
    log('This is the first control under this label, so there is nothing to compare it with yet.');
  if (isSlow(now.p90, fastest(), slower)) {
    log(
      `! THE DEVICE IS MUCH SLOWER THAN BEFORE: control ${describe(now)}, the fastest was ${fastest()} ms. ${WHAT_TO_DO}`,
    );
    stopped = options['stop-when-slow'];
  }
  if (when === 'start' && now.uptime > config.CONTROL.freshMinutes)
    log('! The device has been running for a while. For numbers to keep, do a cold boot first.');
}

function saveSummary() {
  const limit = fastest() === null ? null : fastest() * slower;
  summary.slowed = {
    fastestControl: fastest(),
    limit,
    controls: slowControls(summary, fastest(), slower).map(describe),
    paths: slowPaths(summary, fastest(), slower),
  };
  save('summary.json', JSON.stringify(summary, null, 2));
}

await checkSpeed('start');
saveSummary();
const todo = ORDER.filter((one) => chosen.includes(one));
const unchecked = []; // the paths since the last check
while (todo.length && !stopped) {
  const name = todo.shift();
  log(`---- ${name} ----`);
  try {
    summary.paths[name] = { date: new Date().toISOString(), ...(await paths[name](ctx)) };
  } catch (error) {
    failed = true;
    summary.paths[name] = { date: new Date().toISOString(), error: error.message };
    log(`! ${name} stopped: ${error.message}`);
    save(`${name}.failed.png`, (await app.screenshot()).data);
  }
  summary.paths[name].control = { before: lastControl, after: null };
  unchecked.push(name);
  if (counts.checkAfter.includes(name) || !todo.length) {
    await checkSpeed(`after-${name}`);
    for (const one of unchecked.splice(0)) summary.paths[one].control.after = lastControl;
  }
  saveSummary(); // After each path, so a stopped run loses little.
}

const crashes = await device.read('logcat -d -s AndroidRuntime:E ReactNativeJS:E libc:F DEBUG:F');
save(options.only ? `logcat.${chosen.join('-')}.txt` : 'logcat.txt', crashes);
summary.crashLines = crashes
  .split('\n')
  .filter((line) => /FATAL|Fatal signal|ReactNativeJS/.test(line) && line.includes(' ')).length;
saveSummary();
await device.shell(`rm -rf ${config.ON_DEVICE}; svc power stayon false`);
await sleep(200);
log(
  `${stopped ? 'stopped early' : 'done'} after ${Math.round((Date.now() - startedAt) / 60_000)} minutes. ${summary.crashLines ? `${summary.crashLines} error lines, see logcat` : 'No crash and no JS error in the log.'} Next: node perf/report.mjs${label.startsWith('official-') ? '' : ` --label ${label}`}`,
);

const { slowed } = summary;
if (slowed.controls.length || slowed.paths.length) {
  const again = ORDER.filter((name) => slowed.paths.includes(name) || todo.includes(name));
  log('! THE DEVICE HAD SLOWED DOWN.');
  if (slowed.controls.length)
    log(
      `! Android's own Settings, frame time p90: ${slowed.controls.join(', ')}. The fastest was ${slowed.fastestControl} ms, the limit is ${slowed.limit} ms.`,
    );
  if (slowed.paths.length)
    log(`! Do not use these results, the report marks them: ${slowed.paths.join(', ')}.`);
  if (todo.length) log(`! Not measured, because of --stop-when-slow: ${todo.join(', ')}.`);
  log(
    `! ${WHAT_TO_DO}${again.length && again.length < ORDER.length ? ` To repeat only what is needed, add: --only ${again.join(',')} --label ${label}` : ''}`,
  );
}
process.exitCode = stopped ? 2 : failed ? 1 : 0;
