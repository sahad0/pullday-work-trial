// Makes the icon and splash PNGs from icon.svg, with the Chrome of this computer:
//   node assets/source/render.mjs
// Set CHROME to the path of Chrome or Edge if it is somewhere else.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const svg = readFileSync(new URL('icon.svg', import.meta.url), 'utf8');
const out = fileURLToPath(new URL('../images/', import.meta.url));

const SIZE = 1024;
const WHOLE = '0 0 108 108';
const VISIBLE = '18 18 72 72'; // what a launcher shows of an adaptive icon

const images = [
  { file: 'icon.png', groups: ['page', 'icon'], view: VISIBLE },
  { file: 'android-icon-foreground.png', groups: ['icon'], view: WHOLE },
  { file: 'android-icon-monochrome.png', groups: ['mono'], view: WHOLE },
  { file: 'notification-icon.png', groups: ['notification'], view: WHOLE },
  { file: 'splash-icon.png', groups: ['splash'], view: WHOLE },
];

const temp = mkdtempSync(join(tmpdir(), 'pullday-icon-'));
for (const { file, groups, view } of images) {
  const show = ['page', 'icon', 'mono', 'notification', 'splash']
    .map((id) => `#${id}{display:${groups.includes(id) ? 'inline' : 'none'}}`)
    .join('');
  const page = join(temp, 'page.html');
  writeFileSync(
    page,
    `<!doctype html><style>body{margin:0}svg{display:block;width:${SIZE}px;height:${SIZE}px}${show}</style>` +
      svg.replace(`viewBox="${WHOLE}"`, `viewBox="${view}"`),
  );
  execFileSync(chrome, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--default-background-color=00000000',
    `--user-data-dir=${join(temp, 'profile')}`,
    `--window-size=${SIZE},${SIZE}`,
    `--screenshot=${join(out, file)}`,
    pathToFileURL(page).href,
  ], { stdio: 'ignore' });
  console.log(file);
}
rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
