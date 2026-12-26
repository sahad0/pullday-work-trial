// Finding things on the screen and moving through both builds.
// Everything here happens BETWEEN measurements. While frames are recorded, only fixed coordinates are used.
import {
  ACTIVITY,
  AFTER_SCREEN,
  AFTER_START,
  ON_DEVICE,
  PACKAGE,
  QUIET,
  TEST_ACCOUNT,
  TODAY_BUTTON_ABOVE_TABS,
} from './config.mjs';
import { sleep } from './adb.mjs';
import { parseNodes } from './parse.mjs';

const seconds = (ms) => (ms / 1000).toFixed(3);
export const pause = (ms) => `sleep ${seconds(ms)}`;
export const swipe = ({ x1, y1, x2, y2, ms }) => `input swipe ${x1} ${y1} ${x2} ${y2} ${ms}`;
// Writes "name before after", with the seconds since boot, the clock that the frames use too.
export const marked = (name, command) =>
  `read a z </proc/uptime; ${command}; read b z </proc/uptime; echo ${name} $a $b`;

export function createApp(device, build, screen, log) {
  const ours = build === 'ours';
  const known = {}; // coordinates from earlier dumps
  const dp = (value) => Math.round((value * screen.density) / 160);

  // One look at the screen, or undefined. uiautomator waits for a screen that does not move, and gives up
  // after 10 seconds. That happens on every screen with an endless animation.
  async function look() {
    const text = await device.read('uiautomator dump /dev/tty', { timeout: 40_000 });
    if (!text.includes('<hierarchy')) return undefined;
    const nodes = parseNodes(text);
    const wait = nodes.find((node) => node.id === 'android:id/aerr_wait');
    if (wait) {
      log('! Android says that an app is not responding. Pressed "Wait".');
      await tap(wait);
      return undefined;
    }
    return nodes;
  }

  async function find(match, { tries = 4, wait = 700 } = {}) {
    const fits = typeof match === 'string' ? (node) => node.id === match : match;
    for (let attempt = 0; attempt < tries; attempt += 1) {
      const node = (await look())?.find(fits);
      if (node) return node;
      await sleep(wait);
    }
    return undefined;
  }

  // The same, with more patience.
  async function lookAgain() {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const nodes = await look();
      if (nodes) return nodes;
      await sleep(1000);
    }
    throw new Error('The screen could not be read. Something keeps moving.');
  }

  async function need(match, options) {
    const node = await find(match, options);
    if (!node)
      throw new Error(`Not on the screen: ${typeof match === 'string' ? match : 'the element'}`);
    return node;
  }

  const tap = ({ x, y }) => device.shell(`input tap ${x} ${y}`);
  const link = (url) => device.shell(`am start -a android.intent.action.VIEW -d ${url} ${PACKAGE}`);
  const pid = async () =>
    Number((await device.shell(`pidof ${PACKAGE}`)).trim().split(' ')[0]) || 0;
  const stop = () => device.shell(`am force-stop ${PACKAGE}`);

  // Waits until the phone itself has nothing to do.
  async function quiet() {
    const read = async () =>
      (await device.shell('head -1 /proc/stat')).trim().split(/\s+/).slice(1, 9).map(Number);
    const end = Date.now() + QUIET.timeout;
    let calm = 0;
    let before = await read();
    let busy = 100;
    while (calm < QUIET.times && Date.now() < end) {
      await sleep(1000);
      const now = await read();
      const spent = now.map((value, index) => value - before[index]);
      const all = spent.reduce((sum, value) => sum + value, 0);
      busy = Math.round((100 * (all - spent[3] - spent[4])) / all);
      calm = busy < QUIET.busyPercent ? calm + 1 : 0;
      before = now;
    }
    if (calm < QUIET.times) log(`! The phone did not become quiet (${busy}% busy). Going on.`);
    return busy;
  }

  // A new process, so every run starts with the same memory and the same list position.
  async function fresh() {
    await stop();
    await quiet();
    await device.shell(`am start -W -n ${ACTIVITY}`);
    await sleep(AFTER_START);
  }

  async function findTabs() {
    if (known.collection) return;
    // ONLY OURS: Today has a flame that never stops, so the first look is at the collection, opened by its link.
    if (ours) await link('pullday-test://collection');
    await sleep(AFTER_SCREEN);
    known.today = await need('tab-today');
    known.collection = await need('tab-collection');
    known.todayButton = { x: known.today.right, y: known.today.top - dp(TODAY_BUTTON_ABOVE_TABS) };
  }

  async function openCollection() {
    await findTabs();
    await tap(known.collection);
    await sleep(AFTER_SCREEN);
    known.grid ??= await need('collection-grid');
    return known.grid;
  }

  // ONLY OURS: a real sign-in, typed on the app's own screen.
  async function signIn(password) {
    const email = await find('login-email');
    if (!email) return;
    await tap(email);
    await sleep(1500);
    await device.shell(
      `input text ${TEST_ACCOUNT}; ${pause(500)}; input keyevent 66; ${pause(800)}; input text ${password}; ${pause(500)}; input keyevent 66`,
    );
    await sleep(8000);
    const still = (await look())?.some(
      (node) => node.id.startsWith('login-') || node.id === 'onboarding-screen',
    );
    if (still) throw new Error('Signing in failed. Look at the screen of the phone.');
  }

  // In a new process, so the menu is always at its top.
  async function openDevMenu() {
    await stop();
    await quiet();
    await link('pullday-test://dev-menu');
    await sleep(AFTER_START);
    return need('dev-reset-today', { tries: 8 });
  }

  // ONLY OURS: the server knows that today is done, so the developer menu makes it new again.
  async function resetToday() {
    const button = await openDevMenu();
    await tap(button);
    await sleep(800);
    await tap(await need('dev-reset-confirm'));
    const result = await need(
      (node) => node.id === 'dev-done-today' || node.id === 'dev-error-today',
      { tries: 15 },
    );
    if (result.id !== 'dev-done-today') throw new Error(`Reset today: ${result.text}`);
  }

  // A new challenge at 0 of 8, with nothing moving.
  async function openChallenge() {
    if (ours) {
      await findTabs();
      await resetToday();
    }
    await fresh(); // The starter keeps its answers in memory only, so a new process is a new challenge.
    if (ours) {
      // ONLY OURS: the challenge is its own screen. The button of Today cannot be looked up (the flame), so its
      // place comes from the tab bar below it.
      await tap(known.todayButton);
      await sleep(AFTER_SCREEN);
    }
    known.card = await need('swipe-card');
    const done = await progress();
    if (done !== 0) throw new Error(`The challenge starts at ${done}, not at 0`);
    return known.card;
  }

  async function progress() {
    const nodes = await look();
    const text = nodes?.find((node) => node.id === 'swipe-progress')?.text;
    return text
      ? Number(text.split('/')[0])
      : nodes?.some((node) => node.id === 'challenge-done')
        ? 8
        : undefined;
  }

  // From the middle of the card.
  function cardSwipe(way, distance, ms, { x, y } = known.card) {
    const far = dp(distance);
    const [dx, dy] = { left: [-far, 0], right: [far, 0], up: [0, -far] }[way];
    return swipe({ x1: x, y1: y, x2: x + dx, y2: y + dy, ms });
  }

  const screenshot = (name) => device.binary('screencap -p').then((data) => ({ name, data }));
  const readFrames = `dumpsys gfxinfo ${PACKAGE} framestats >>${ON_DEVICE}/frames.txt`;

  return {
    ours,
    known,
    dp,
    middle: { x: screen.width / 2, y: screen.height / 2 },
    look,
    lookAgain,
    find,
    need,
    tap,
    link,
    pid,
    stop,
    quiet,
    fresh,
    findTabs,
    openCollection,
    signIn,
    openDevMenu,
    resetToday,
    openChallenge,
    progress,
    cardSwipe,
    screenshot,
    readFrames,
  };
}
