// The paths. Each one returns what goes into summary.json, and saves its raw text on the way.
import { sleep } from './adb.mjs';
import { marked, pause, swipe } from './app.mjs';
import {
  ACTIVITY,
  AFTER_HOME,
  BETWEEN_STARTS,
  CONTROL,
  DOUBLE,
  FLICK,
  FLING,
  FLING_WARM_UPS,
  MEMORY_EVERY,
  NORMAL,
  PACKAGE,
  REVEAL,
  REVEAL_REPEATS,
  ROUND_FLINGS,
  STARTER_FLIGHT,
  SWIPE,
  SWIPE_ORDER,
} from './config.mjs';
import { measure } from './measure.mjs';
import {
  median,
  movementStats,
  parseGfxSummary,
  parseMarks,
  parseMeminfo,
  parseReceived,
  spread,
} from './parse.mjs';

const percent = (values) => `${Math.round(median(values) * 10) / 10}% janky`;

// Runs one thing several times. A run that fails is tried once more, and every failure stays in the summary.
async function repeat(ctx, name, once, { total = ctx.repeats, warmUps = ctx.counts.warmUps } = {}) {
  const runs = [];
  const failures = [];
  for (let run = 1 - warmUps; run <= total; run += 1) {
    const label = run < 1 ? `${name}-warmup` : `${name}-${run}`;
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const result = await once(label, run < 1);
        if (run >= 1) runs.push(result);
        const { gfx, seconds, cpuMs } = result;
        ctx.log(
          `${name} ${run < 1 ? 'warm-up' : `${run}/${total}`} ... ${gfx.jankyPercent}% janky, ${gfx.frames} frames in ${seconds} s, 90% of them under ${gfx.p90} ms, JS thread ${cpuMs.js} ms, computer ${result.computerBusyPercent ?? '?'}% busy${run < 1 ? ' (thrown away)' : ''}`,
        );
        break;
      } catch (error) {
        failures.push({ run: label, attempt, error: error.message });
        ctx.log(`! ${label} failed: ${error.message}${attempt < 2 ? ' Trying once more.' : ''}`);
      }
    }
  }
  if (!runs.length)
    throw new Error(`No run of ${name} worked. The last error: ${failures.at(-1).error}`);
  ctx.log(`${name}: median ${percent(runs.map((run) => run.gfx.jankyPercent))}`);
  return { runs, failures };
}

// ---------------------------------------------------------------- is the device still as fast as before?

export async function control({ app, device, save, screen, log }, when) {
  const { package: settings } = CONTROL;
  const [x, top, bottom] = [screen.width / 2, screen.height * 0.3, screen.height * 0.75].map(
    Math.round,
  );
  const down = swipe({ x1: x, y1: bottom, x2: x, y2: top, ms: FLING.ms });
  const up = swipe({ x1: x, y1: top, x2: x, y2: bottom, ms: FLING.ms });
  await app.stop();
  await app.quiet();
  await device.shell(
    `am force-stop ${settings}; am start -W -a android.settings.SETTINGS >/dev/null; sleep 2; dumpsys gfxinfo ${settings} reset >/dev/null; ${[down, up, down, up, down, up].map((one) => `${one}; ${pause(600)}`).join('; ')}`,
  );
  const text = await device.read(`dumpsys gfxinfo ${settings}`);
  await device.shell(`am force-stop ${settings}`);
  save(`control.${when}.txt`, text);
  const { frames, jankyPercent, p50, p90 } = parseGfxSummary(text);
  const uptime = Math.round(parseFloat(await device.shell('cat /proc/uptime')) / 60);
  log(
    `control (Android Settings) ... ${jankyPercent}% janky, frame time p50 ${p50} ms, p90 ${p90} ms, device up for ${uptime} minutes`,
  );
  return { when, uptime, frames, jankyPercent, p50, p90 };
}

// ---------------------------------------------------------------- cold start

export async function coldstart(ctx) {
  const {
    device,
    app,
    log,
    save,
    counts: { coldStarts },
  } = ctx;
  const runs = [];
  const text = [];
  if (app.ours) await app.findTabs(); // for the place of the Today button
  for (let run = 0; run < coldStarts; run += 1) {
    await app.stop();
    await app.quiet();
    const out = await device.shell(`am start -S -W -n ${ACTIVITY}`);
    text.push(`# start ${run}${run ? '' : ' (dropped)'}\n${out}`);
    const value = (name) => Number(out.match(new RegExp(`${name}: (\\d+)`))?.[1]);
    const cold = out.includes('LaunchState: COLD');
    log(
      `cold start ${run}/${coldStarts - 1} ... ${value('TotalTime')} ms${run ? '' : ' (dropped)'}${cold ? '' : ' NOT COLD, not used'}`,
    );
    if (run && cold) runs.push({ total: value('TotalTime'), wait: value('WaitTime') });
    await sleep(BETWEEN_STARTS);
  }
  save('coldstart.am-start.txt', text.join('\n'));
  const visible = await visibleStarts(ctx);
  return {
    total: spread(
      runs.map((run) => run.total),
      0,
    ),
    wait: spread(
      runs.map((run) => run.wait),
      0,
    ),
    visible,
    runs,
  };
}

// Until the first screen's main element is really drawn: `swipe-progress` in the starter, `today-button` in
// ours. uiautomator is too slow for this (and cannot read our Today), so the phone takes screenshots as fast
// as it can, and compares the lines of pixels through the middle of that element with how they look at the end.
async function visibleStarts({ device, app, log, save, screen, counts }) {
  const VISIBLE_LINES = 8;
  await app.fresh();
  const y = app.ours ? app.known.todayButton.y : (await app.need('swipe-progress')).y;
  const row = screen.width * 4;
  const lines = `screencap | tail -c +${17 + (y - VISIBLE_LINES / 2) * row} | head -c ${VISIBLE_LINES * row} | md5sum`;
  const times = [];
  const text = [];
  for (let run = 0; run < counts.visibleStarts; run += 1) {
    await app.stop();
    await app.quiet();
    const out = await device.shell(
      `echo start $EPOCHREALTIME; am start -n ${ACTIVITY} >/dev/null & i=0; while [ $i -lt 40 ]; do t=$EPOCHREALTIME; h=$(${lines}); echo shot $t $h; i=$((i+1)); done; sleep 2; echo end 0 $(${lines})`,
      { timeout: 90_000 },
    );
    text.push(`# start ${run}\n${out}`);
    const start = Number(out.match(/^start ([\d.]+)/m)?.[1]);
    const end = out.match(/^end 0 (\w+)/m)?.[1];
    const shots = [...out.matchAll(/^shot ([\d.]+) (\w+)/gm)];
    // The first one after which it never changes again.
    let first = shots.length;
    while (first > 0 && shots[first - 1][2] === end) first -= 1;
    const time =
      first > 0 && first < shots.length
        ? Math.round((Number(shots[first][1]) - start) * 1000)
        : NaN;
    if (run && Number.isFinite(time)) times.push(time);
    log(
      `cold start until content ${run}/${counts.visibleStarts - 1} ... ${Number.isFinite(time) ? `${time} ms` : 'not seen, not used'}${run ? '' : ' (dropped)'}`,
    );
  }
  save('coldstart.visible.txt', text.join('\n'));
  return spread(times, 0);
}

// ---------------------------------------------------------------- collection: fling and stop

function flingScript(app) {
  const { grid } = app.known;
  const height = grid.bottom - grid.top;
  const far = Math.round((height * FLING.part) / 2);
  const down = { x1: grid.x, y1: grid.y + far, x2: grid.x, y2: grid.y - far, ms: FLING.ms }; // to later cards
  const up = { ...down, y1: down.y2, y2: down.y1 };
  const fling = (way) => `${marked('fling', swipe(way))}; ${pause(FLING.pause)}`;
  // A finger on the moving list stops it. The touch ends as "canceled", because a full tap can open a card,
  // and then the rest of the run would measure the wrong screen.
  const hold = `input motionevent DOWN ${grid.x} ${grid.y}; ${pause(FLING.hold)}; input motionevent CANCEL ${grid.x} ${grid.y}`;
  const flingAndStop = (way) =>
    `${marked('fling', swipe(way))}; ${pause(FLING.stopAfter)}; ${hold}; ${pause(FLING.rest)}; ${app.readFrames}`;
  const read = app.readFrames;
  return {
    down: `${fling(down)}; ${fling(down)}; ${read}; ${fling(down)}; ${flingAndStop(down)}`,
    up: `${fling(up)}; ${fling(up)}; ${read}; ${flingAndStop(up)}`,
  };
}

export async function fling(ctx) {
  const { app, save } = ctx;
  const result = await repeat(
    ctx,
    'fling',
    async (label) => {
      await app.fresh();
      await app.openCollection();
      const { down, up } = flingScript(app);
      // Fewer flings back, so the list never reaches the top and never starts its pull-to-refresh.
      const { result: run, frames, marks } = await measure(ctx, label, `${down}; ${down}; ${up}`);
      run.movement = movementStats(frames, parseMarks(marks, 'fling', FLING.ms));
      const nodes = await app.lookAgain();
      if (nodes.some((node) => node.id.startsWith('card-details-')))
        throw new Error('The finger that stopped the list opened a card.');
      if (!nodes.some((node) => node.id === 'collection-grid'))
        throw new Error('The run did not end in the collection.');
      run.endsAt = nodes.filter((node) => node.id.startsWith('tile-')).map((node) => node.id);
      return run;
    },
    { warmUps: FLING_WARM_UPS },
  );

  // Not measured: how the list looks right after a stop, and one second later. Shows cards that are still empty.
  await app.fresh();
  await app.openCollection();
  await ctx.device.shell(
    flingScript(app)
      .down.split(app.readFrames)
      .join('true')
      .replace(new RegExp(`${pause(FLING.rest)}; true$`), 'true'),
  );
  save('fling.stop-0s.png', (await app.screenshot()).data);
  await sleep(1000);
  save('fling.stop-1s.png', (await app.screenshot()).data);
  return result;
}

// ---------------------------------------------------------------- challenge

export async function challenge(ctx) {
  const { app, save, log } = ctx;
  const finishes = [];
  const result = await repeat(ctx, 'challenge', async (label, isWarmUp) => {
    await app.openChallenge();
    const script = SWIPE_ORDER.map(
      (way) =>
        `${marked('swipe', app.cardSwipe(way, SWIPE.dp, SWIPE.ms))}; ${pause(SWIPE.pause)}; ${app.readFrames}; ${pause(SWIPE.rest)}`,
    ).join('; ');
    const { result: run, frames, marks } = await measure(ctx, label, script);
    run.movement = movementStats(frames, parseMarks(marks, 'swipe', SWIPE.ms));
    if (app.ours) {
      // ONLY OURS: the day is sent, then the real reveal comes by itself. Its rarity is chosen by the server.
      try {
        const finish = await finishDay(ctx, label.replace('challenge', 'finish'));
        run.counted = 8; // else the reveal does not come
        if (!isWarmUp) finishes.push(finish);
        log(
          `finish and real reveal ... ${finish.gfx.jankyPercent}% janky, ${finish.gfx.frames} frames`,
        );
      } catch (error) {
        log(`! The finish after ${label} was not measured: ${error.message}`);
        run.counted = (await app.progress()) ?? null;
      }
    } else {
      run.counted = await app.progress(); // Below 8: the starter lost swipes. That is a result, not a failed run.
      if (run.counted !== 8) log(`the starter counted ${run.counted} of 8 swipes`);
      save(`${label}.end.png`, (await app.screenshot()).data);
    }
    return run;
  });
  if (app.ours) result.finish = finishes;
  return result;
}

// Turns the waiting card. If it can be turned, the day was finished.
async function finished(app) {
  await app.tap(app.middle);
  await sleep(REVEAL.turn);
  const done = await app.find('reveal-done', { tries: 3 });
  if (done) await app.tap(done);
  return done !== undefined;
}

async function finishDay(ctx, label) {
  const { app, save } = ctx;
  const count = `$(dumpsys gfxinfo ${PACKAGE} | grep -m1 'Total frames' | tr -dc 0-9)`;
  // The waiting page stands still, so it draws nothing. When frames keep coming, the reveal has begun.
  const waitForReveal = `sleep 2; c=0; i=0; p=${count}; while [ $i -lt 50 ] && [ $c -lt 2 ]; do sleep 0.5; n=${count}; if [ $((n-p)) -gt 12 ]; then c=$((c+1)); else c=0; fi; p=$n; i=$((i+1)); done; echo polls $i`;
  const script = [
    waitForReveal,
    app.readFrames,
    pause(REVEAL.streak / 2),
    app.readFrames,
    pause(REVEAL.streak / 2),
    app.readFrames,
    // The card lies in the middle, and a tap on it does the same as the button.
    `input tap ${app.middle.x} ${app.middle.y}`,
    pause(REVEAL.turn / 2),
    app.readFrames,
    pause(REVEAL.turn / 2),
    app.readFrames,
  ].join('; ');
  const { result } = await measure(ctx, label, script);
  save(`${label}.end.png`, (await app.screenshot()).data);
  const done = await app.need('reveal-done', { tries: 2 });
  await app.tap(done);
  await sleep(2500);
  // After the first card the app asks about reminders, once.
  if (!app.known.asked) {
    const no = (await app.look())?.find((node) => node.id === 'confirm-cancel');
    if (no) await app.tap(no);
    app.known.asked = true;
  }
  return result;
}

// ---------------------------------------------------------------- reveal, only ours

// The developer menu shows the reveal of each rarity with a sample card. Not in the short run: there the real reveal is
// measured at the end of every challenge.
export async function reveal(ctx) {
  const { app, device, save } = ctx;
  if (!app.ours) return { skipped: 'The starter has no reveal.' };
  const results = {};
  for (const rarity of ['common', 'rare', 'holo']) {
    results[rarity] = await repeat(
      ctx,
      `reveal-${rarity}`,
      async (label) => {
        await app.openDevMenu();
        const menu = await app.need('dev-menu');
        let button;
        for (let turn = 0; turn < 4 && !button; turn += 1) {
          await device.shell(
            `input swipe ${menu.x} ${menu.bottom - 200} ${menu.x} ${menu.top + 200} 600`,
          );
          await sleep(1200);
          const found = await app.find(`dev-reveal-${rarity}`, { tries: 1 });
          if (found && found.bottom - found.top > app.dp(40)) button = found;
        }
        if (!button) throw new Error(`dev-reveal-${rarity} not found`);
        await app.tap(button);
        await sleep(REVEAL.arrive + 1500); // loads the sample card, then the card comes in
        const script = [
          `input tap ${app.middle.x} ${app.middle.y}`,
          pause(REVEAL.turn / 2),
          app.readFrames,
          pause(REVEAL.turn / 2),
          app.readFrames,
        ].join('; ');
        const { result: run } = await measure(ctx, label, script);
        save(`${label}.end.png`, (await app.screenshot()).data);
        await app.tap(await app.need('reveal-done', { tries: 3 })); // Not there: the card did not turn.
        await sleep(REVEAL.leave);
        return run;
      },
      { total: Math.min(ctx.repeats, REVEAL_REPEATS) },
    );
  }
  return results;
}

// ---------------------------------------------------------------- two complaints of the old testers

// Which cards did two fast swipes grade? The counter alone cannot say it for the starter: that counts answers, also
// two for the same card. Its next card comes only when the flight of the first has ended, so a second swipe that
// ends before that grades the same card again. Ours saves an answer only for the next card (progress.ts), so there
// the counter counts different cards.
function gradedBy(ours, graded, msBetween) {
  if (graded === null) return 'not read';
  if (graded < 2) return graded === 1 ? 'one card' : 'none';
  return !ours && msBetween < STARTER_FLIGHT ? 'same card twice' : 'two cards';
}

export async function probes(ctx) {
  const { app, device, log, save, counts } = ctx;
  const results = {};
  // Right, then up. `from` is where the second one starts, in dp to the right of the middle of the card.
  const twoSwipes = (from) => () => {
    const { x, y } = app.known.card;
    const second = app.cardSwipe('up', DOUBLE.dp, DOUBLE.ms, { x: x + app.dp(from), y });
    return `${marked('double', app.cardSwipe('right', DOUBLE.dp, DOUBLE.ms))}; ${pause(DOUBLE.pause)}; ${marked('double', second)}`;
  };
  const kinds = {
    // On the flying card, where the first one let go. In ours that catches it, and it is graded once.
    doubleSwipe: twoSwipes(DOUBLE.dp),
    shortFlick: () => app.cardSwipe('right', FLICK.dp, FLICK.ms),
    // Next to the flying card, so on the next one.
    nextSwipe: twoSwipes(-DOUBLE.beside),
  };
  // How many of the 8 cards are graded. One challenge is used until fewer than 3 cards are left: opening one is slow.
  let done = 8;
  for (const [name, script] of Object.entries(kinds)) {
    const graded = [];
    const outcomes = [];
    const msBetween = []; // from the end of the first swipe to the end of the second
    for (let attempt = 1; attempt <= counts.probeTries; attempt += 1) {
      if (done > 5) {
        await app.openChallenge();
        done = 0;
      }
      const out = await device.shell(script());
      await sleep(1500);
      const now = await app.progress(); // undefined when the screen could not be read
      const count = now === undefined ? null : now - done;
      graded.push(count);
      const [first, second] = [...out.matchAll(/^double \S+ (\S+)/gm)].map(
        (match) => Number(match[1]) * 1000,
      );
      if (first !== undefined) {
        msBetween.push(Math.round(second - first));
        outcomes.push(gradedBy(app.ours, count, second - first));
      }
      log(
        `${name} ${attempt}/${counts.probeTries} ... ${done} of 8, then ${now ?? '?'} of 8${outcomes.length ? `: ${outcomes.at(-1)}` : ''}`,
      );
      done = now ?? 8; // not read: the next try gets a new challenge
    }
    results[name] = { gradedPerTry: graded, ...(outcomes.length ? { outcomes, msBetween } : {}) };
  }
  if (counts.normalSwipes) results.normalSwipe = await normalSwipes(ctx);
  save('probes.json', JSON.stringify(results, null, 2));
  return results;
}

// Do 8 normal swipes count? Not in the short run: the challenge path counts its 8 swipes too.
async function normalSwipes({ app, device, log }) {
  await app.openChallenge();
  await device.shell(
    Array(8)
      .fill(`${app.cardSwipe('right', NORMAL.dp, NORMAL.ms)}; ${pause(NORMAL.pause)}`)
      .join('; '),
  );
  let counted = await app.progress();
  // ONLY OURS: a screen that cannot be read here is the reveal, and that comes only after the 8th card.
  if (counted === undefined && app.ours && (await finished(app))) counted = 8;
  log(`normalSwipe ... ${counted} of 8 swipes of ${NORMAL.dp} dp counted`);
  return { swipes: 8, counted: counted ?? null };
}

// ---------------------------------------------------------------- the long run

export async function sustained(ctx) {
  const { app, device, log, save, minutes } = ctx;
  await app.fresh();
  await app.openCollection();
  const { grid, today, collection } = app.known;
  const far = Math.round(((grid.bottom - grid.top) * FLING.part) / 2);
  const down = swipe({ x1: grid.x, y1: grid.y + far, x2: grid.x, y2: grid.y - far, ms: FLING.ms });
  const up = swipe({ x1: grid.x, y1: grid.y - far, x2: grid.x, y2: grid.y + far, ms: FLING.ms });
  // As many flings up as down, so every round ends about where it began and does the same work. Else the list goes
  // deeper each round, and new cards and photos fill the memory. That would look like a leak, or hide one.
  const flings = (way) => Array(ROUND_FLINGS).fill(way).join('; sleep 0.4; ');
  const tile = { x: Math.round(grid.left + (grid.right - grid.left) / 4), y: grid.y };
  const tap = ({ x, y }) => `input tap ${x} ${y}`;

  const started = Date.now();
  const samples = [];
  const header =
    'seconds,phase,round,pid,total_pss_mb,java_heap_mb,native_heap_mb,graphics_mb,code_mb,private_other_mb,views,activities,phone_available_mb,received_mb';
  const raw = [];
  let round = 0;
  const received = parseReceived(await device.read('cat /proc/net/dev'));
  const sample = async (phase) => {
    const seconds = Math.round((Date.now() - started) / 100) / 10;
    const text = await device.read(
      `dumpsys meminfo ${PACKAGE}; grep MemAvailable /proc/meminfo; cat /proc/net/dev`,
    );
    raw.push(`######## ${seconds} s, ${phase}\n${text}`);
    const memory = parseMeminfo(text);
    if (memory.totalPss === null) return log(`! No memory answer at ${seconds} s`);
    samples.push({
      seconds,
      phase,
      round,
      ...memory,
      available: Math.round(Number(text.match(/MemAvailable:\s+(\d+)/)?.[1]) / 1024),
      received: Number(
        ((parseReceived(text.split('MemAvailable')[1]) - received) / 1048576).toFixed(1),
      ),
    });
    log(
      `sustained ${seconds} s, round ${round} ... ${memory.totalPss} MB (native ${memory.nativeHeap}, Java ${memory.javaHeap}), ${memory.views} views`,
    );
  };

  // The samples go on their own clock, next to the loop.
  const end = started + minutes * 60_000;
  let running = true;
  const sampler = (async () => {
    for (let next = started; running; next += MEMORY_EVERY) {
      await sleep(Math.max(0, next - Date.now()));
      if (running) await sample('loop').catch((error) => log(`! Memory sample: ${error.message}`));
    }
  })();

  const cards = { checked: 0, opened: 0 };
  let crash;
  const pid = await app.pid();
  try {
    while (Date.now() < end) {
      round += 1;
      await device.shell(`${flings(down)}; sleep 2.5; ${tap(tile)}; sleep 2`);
      if (round % 5 === 2) {
        // Is a card really open? The only look at the screen in this run.
        cards.checked += 1;
        if ((await app.look())?.some((node) => node.id.startsWith('card-details-')))
          cards.opened += 1;
      }
      await device.shell(
        `input keyevent 4; sleep 1.5; ${flings(up)}; sleep 2; ${tap(today)}; sleep 2; ${tap(collection)}; sleep 1.5`,
      );
      const now = await app.pid();
      if (now !== pid) {
        crash = { round, seconds: Math.round((Date.now() - started) / 1000) };
        log(`! The app closed by itself in round ${round}.`);
        break;
      }
    }
  } finally {
    running = false;
    await sampler;
  }
  if (!crash) {
    await sample('end');
    await device.shell('input keyevent 3');
    await sleep(AFTER_HOME);
    await sample('home');
    // Android asks the app to give back what it can. The closest thing to a forced clean-up without root.
    const trim = await device.on(['shell', `am send-trim-memory ${PACKAGE} COMPLETE`]);
    raw.push(`######## am send-trim-memory: exit ${trim.code} ${trim.out} ${trim.err}`);
    await sleep(AFTER_HOME);
    await sample('settled');
  }
  const cells = (one) => [
    one.seconds,
    one.phase,
    one.round,
    one.pid,
    one.totalPss,
    one.javaHeap,
    one.nativeHeap,
    one.graphics,
    one.code,
    one.privateOther,
    one.views,
    one.activities,
    one.available,
    one.received,
  ];
  save(
    'sustained.memory.csv',
    `${header}\n${samples.map((one) => cells(one).join(',')).join('\n')}\n`,
  );
  save('sustained.meminfo.txt', raw.join('\n'));

  const loop = samples.filter((one) => one.phase === 'loop');
  const between = (from, to) =>
    median(
      loop.filter((one) => one.seconds >= from && one.seconds < to).map((one) => one.totalPss),
    );
  const last = loop.at(-1)?.seconds ?? 0;
  return {
    minutes,
    rounds: round,
    flingsDown: ROUND_FLINGS,
    flingsUp: ROUND_FLINGS,
    cards,
    crash: crash ?? null,
    startMb: samples[0]?.totalPss ?? null,
    peakMb: Math.max(...samples.map((one) => one.totalPss)),
    minute1to2Mb: between(60, 120),
    lastMinuteMb: between(last - 60, last + 1),
    endMb: samples.find((one) => one.phase === 'end')?.totalPss ?? null,
    homeMb: samples.find((one) => one.phase === 'home')?.totalPss ?? null,
    settledMb: samples.find((one) => one.phase === 'settled')?.totalPss ?? null,
    receivedMb: samples.at(-1)?.received ?? null,
    samples,
  };
}
