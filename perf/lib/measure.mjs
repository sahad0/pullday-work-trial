// Records one path: counters before, the finger movements as ONE script on the phone, counters after.
import { cpus } from 'node:os';

import { ON_DEVICE, PACKAGE } from './config.mjs';
import {
  cpuUsed,
  frameRowStats,
  parseFrameRows,
  parseGfxSummary,
  parseMeminfo,
  parseReceived,
  parseThreads,
} from './parse.mjs';

// How busy the computer is that runs the emulator. Other work there makes a run slow for no reason of the app.
function computerTime() {
  const all = cpus().map(({ times }) => times);
  const sum = (values) => values.reduce((total, value) => total + value, 0);
  return {
    idle: sum(all.map((one) => one.idle)),
    total: sum(all.map((one) => sum(Object.values(one)))),
  };
}

export async function measure({ device, app, save }, name, script) {
  const pid = await app.pid();
  const threads = `cat /proc/${pid}/task/*/stat 2>/dev/null`;
  const network = 'cat /proc/net/dev';

  const memoryBefore = await device.read(`dumpsys meminfo ${PACKAGE}`);
  const networkBefore = await device.read(network);
  await device.shell(`mkdir -p ${ON_DEVICE}; rm -f ${ON_DEVICE}/frames.txt`);
  const threadsBefore = await device.read(threads);
  await device.shell(`dumpsys gfxinfo ${PACKAGE} reset >/dev/null`);

  const computerBefore = computerTime();
  const marks = await device.shell(
    `read s z </proc/uptime; ${script}; read e z </proc/uptime; echo path $s $e`,
    { timeout: 120_000 },
  );
  const computerAfter = computerTime();

  const summaryText = await device.read(`dumpsys gfxinfo ${PACKAGE} framestats`);
  const threadsAfter = await device.read(threads);
  const networkAfter = await device.read(network);
  const memoryAfter = await device.read(`dumpsys meminfo ${PACKAGE}`);
  const framesText = `${await device.read(`cat ${ON_DEVICE}/frames.txt 2>/dev/null`)}\n${summaryText}`;

  save(`${name}.gfxinfo.txt`, framesText);
  save(`${name}.meminfo.txt`, `${memoryBefore}\n======== AFTER ========\n${memoryAfter}`);
  save(`${name}.threads.txt`, `${threadsBefore}\n======== AFTER ========\n${threadsAfter}`);
  save(`${name}.marks.txt`, marks);

  const { columns, frames } = parseFrameRows(framesText);
  save(
    `${name}.framestats.csv`,
    `${columns.join(',')}\n${frames.map((frame) => frame.line).join('\n')}\n`,
  );

  const pidAfter = await app.pid();
  if (!pid || pidAfter !== pid)
    throw new Error(`The app closed by itself (process ${pid}, then ${pidAfter || 'none'})`);

  const [, from, to] = marks.match(/^path ([\d.]+) ([\d.]+)$/m).map(Number);
  const summary = parseGfxSummary(summaryText);
  const computerTotal = computerAfter.total - computerBefore.total; // 0 where Node cannot read the processor times
  const result = {
    computerBusyPercent:
      computerTotal > 0
        ? Math.round(100 - (100 * (computerAfter.idle - computerBefore.idle)) / computerTotal)
        : null,
    seconds: Number((to - from).toFixed(2)),
    gfx: summary,
    rows: frameRowStats(frames, summary.frames),
    cpuMs: cpuUsed(parseThreads(threadsBefore), parseThreads(threadsAfter), pid),
    memoryBefore: parseMeminfo(memoryBefore),
    memoryAfter: parseMeminfo(memoryAfter),
    receivedMb: Number(
      ((parseReceived(networkAfter) - parseReceived(networkBefore)) / 1048576).toFixed(1),
    ),
  };
  return { result, frames, marks };
}
