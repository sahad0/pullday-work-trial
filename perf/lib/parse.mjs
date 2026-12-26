// Turns the text of dumpsys, /proc and uiautomator into numbers. No device calls here.

export const median = (values) => percentile(values, 50);

export function percentile(values, p) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const at = (sorted.length - 1) * (p / 100);
  const low = Math.floor(at);
  return sorted[low] + ((sorted[low + 1] ?? sorted[low]) - sorted[low]) * (at - low);
}

const round = (value, digits = 1) =>
  value === null || !Number.isFinite(value) ? null : Number(value.toFixed(digits));

// Median, smallest and largest.
export function spread(values, digits = 1) {
  const real = values.filter(Number.isFinite);
  if (!real.length) return null;
  return {
    median: round(median(real), digits),
    min: round(Math.min(...real), digits),
    max: round(Math.max(...real), digits),
    n: real.length,
  };
}

// ---------------------------------------------------------------- screen

export function parseNodes(xml) {
  return [...xml.matchAll(/<node\b[^>]*>/g)].map(([tag]) => {
    const attribute = (name) => tag.match(new RegExp(` ${name}="([^"]*)"`))?.[1] ?? '';
    const [left, top, right, bottom] = (attribute('bounds').match(/-?\d+/g) ?? []).map(Number);
    return {
      id: attribute('resource-id'),
      text: attribute('text'),
      left,
      top,
      right,
      bottom,
      x: Math.round((left + right) / 2),
      y: Math.round((top + bottom) / 2),
    };
  });
}

// ---------------------------------------------------------------- frames

const number = (text, pattern) => {
  const found = text.match(pattern);
  return found ? Number(found[1]) : null;
};

// The summary that Android itself keeps since the last reset. It counts every frame.
export function parseGfxSummary(text) {
  const histogram = {};
  for (const [, ms, count] of (text.match(/^HISTOGRAM: (.*)$/m)?.[1] ?? '').matchAll(
    /(\d+)ms=(\d+)/g,
  )) {
    if (Number(count)) histogram[ms] = Number(count);
  }
  const over = (ms) =>
    Object.entries(histogram).reduce(
      (sum, [bucket, count]) => (Number(bucket) >= ms ? sum + count : sum),
      0,
    );
  return {
    frames: number(text, /Total frames rendered: (\d+)/),
    janky: number(text, /Janky frames: (\d+)/),
    jankyPercent: number(text, /Janky frames: \d+ \(([\d.]+)%\)/),
    p50: number(text, /\n50th percentile: (\d+)ms/),
    p90: number(text, /\n90th percentile: (\d+)ms/),
    p95: number(text, /\n95th percentile: (\d+)ms/),
    p99: number(text, /\n99th percentile: (\d+)ms/),
    missedVsync: number(text, /Number Missed Vsync: (\d+)/),
    slowUiThread: number(text, /Number Slow UI thread: (\d+)/),
    // Buckets are whole milliseconds, 2 ms wide above 32. So these start at 17 ms and 34 ms.
    over16: over(17),
    over33: over(34),
    gpuCacheMb: round(number(text, /Total GPU memory usage:\s+(\d+) bytes/) / 1048576),
    histogram,
  };
}

export function percentileOfHistogram(histogram, p) {
  const buckets = Object.entries(histogram)
    .map(([ms, count]) => [Number(ms), count])
    .sort((a, b) => a[0] - b[0]);
  const total = buckets.reduce((sum, [, count]) => sum + count, 0);
  let seen = 0;
  for (const [ms, count] of buckets) {
    seen += count;
    if (seen >= (total * p) / 100) return ms;
  }
  return null;
}

// The single frames. Android keeps only the last 120, so the script reads them several times during a path.
// The same frame can be in two reads: it is counted once. Rows with a flag are not normal frames.
export function parseFrameRows(text) {
  const frames = new Map();
  let columns;
  for (const line of text.split('\n')) {
    if (line.startsWith('Flags,')) {
      columns = line.trim().split(',');
      continue;
    }
    if (!columns || !/^\d+,\d+,\d+,/.test(line)) continue;
    const cells = line.trim().split(',');
    const at = (name) => Number(cells[columns.indexOf(name)]);
    const start = at('IntendedVsync');
    const end = at('FrameCompleted');
    if (at('Flags') !== 0 || !(end > start)) continue;
    frames.set(start, {
      start: start / 1e6,
      ms: (end - start) / 1e6,
      late: end > at('FrameDeadline'),
      line: line.trim(),
    });
  }
  return { columns: columns ?? [], frames: [...frames.values()].sort((a, b) => a.start - b.start) };
}

// Lines such as "swipe 123.45 123.70": the time since boot before and after a finger movement, in seconds.
// The movement itself is the last `duration` of it.
export function parseMarks(text, name, duration) {
  return [...text.matchAll(new RegExp(`^${name} ([\\d.]+) ([\\d.]+)$`, 'gm'))].map(([, , end]) => ({
    from: Number(end) * 1000 - duration,
    to: Number(end) * 1000,
  }));
}

// What the eye sees while the finger moves: how many frames came, and the longest time without a new one.
// A frame that was never drawn is not in the janky percentage, but it is a gap here.
export function movementStats(frames, windows) {
  const perWindow = windows.map(({ from, to }) => {
    const inside = frames
      .filter((frame) => frame.start >= from && frame.start <= to)
      .map((frame) => frame.start);
    const points = [from, ...inside, to];
    return {
      frames: inside.length,
      gap: Math.max(...points.slice(1).map((point, index) => point - points[index])),
    };
  });
  return {
    framesPerSwipe: spread(
      perWindow.map((one) => one.frames),
      0,
    ),
    longestGapMs: spread(
      perWindow.map((one) => one.gap),
      0,
    ),
  };
}

export function frameRowStats(frames, total) {
  const times = frames.map((frame) => frame.ms);
  return {
    rows: frames.length,
    coverage: total ? round(Math.min(1, frames.length / total), 2) : null,
    over16: times.filter((ms) => ms > 16.7).length,
    over33: times.filter((ms) => ms > 33).length,
    p50: round(percentile(times, 50)),
    p90: round(percentile(times, 90)),
    p99: round(percentile(times, 99)),
  };
}

// ---------------------------------------------------------------- memory

const MB = (kb) => (kb === null ? null : round(kb / 1024));

export function parseMeminfo(text) {
  const kb = (label) => MB(number(text, new RegExp(`^\\s*${label}:\\s+(\\d+)`, 'm')));
  return {
    pid: number(text, /MEMINFO in pid (\d+)/),
    totalPss: kb('TOTAL PSS'),
    javaHeap: kb('Java Heap'),
    nativeHeap: kb('Native Heap'),
    graphics: kb('Graphics'),
    code: kb('Code'),
    privateOther: kb('Private Other'),
    views: number(text, /\bViews:\s+(\d+)/),
    activities: number(text, /\bActivities:\s+(\d+)/),
  };
}

// ---------------------------------------------------------------- processor time

const TICK_MS = 10; // Android counts in 1/100 s

export function parseThreads(text) {
  const threads = new Map();
  for (const line of text.split('\n')) {
    const found = line.match(/^(\d+) \((.*)\) \S (.*)$/);
    if (!found) continue;
    const rest = found[3].split(' ');
    threads.set(Number(found[1]), {
      name: found[2],
      ms: (Number(rest[10]) + Number(rest[11])) * TICK_MS,
    });
  }
  return threads;
}

// Processor time that each group of threads used between two reads, in milliseconds.
export function cpuUsed(before, after, pid) {
  const used = { ui: 0, render: 0, js: 0, hermesGc: 0, images: 0, other: 0 };
  for (const [id, { name, ms }] of after) {
    const spent = ms - (before.get(id)?.ms ?? 0);
    if (id === pid) used.ui += spent;
    else if (name === 'RenderThread') used.render += spent;
    else if (/^mqt_(v_)?js/.test(name)) used.js += spent;
    else if (/^hades|^hermes/i.test(name)) used.hermesGc += spent;
    else if (/^Fresco|^glide/i.test(name)) used.images += spent;
    else used.other += spent;
  }
  return { ...used, total: Object.values(used).reduce((sum, ms) => sum + ms, 0) };
}

export function parseReceived(text) {
  let bytes = 0;
  for (const line of text.split('\n')) {
    const found = line.match(/^\s*(\w+):\s*(\d+)/);
    if (found && found[1] !== 'lo') bytes += Number(found[2]);
  }
  return bytes;
}
