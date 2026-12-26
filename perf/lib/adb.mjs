// Talks to one device through adb. Every call names the device, so other devices are never touched.
import { spawn } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const { env, platform } = process;
const program = (name) => (platform === 'win32' ? `${name}.exe` : name);

// Where Android Studio puts the SDK when nobody chooses another folder.
const USUAL_SDK =
  {
    win32: path.join(
      env.LOCALAPPDATA ?? path.join(homedir(), 'AppData', 'Local'),
      'Android',
      'Sdk',
    ),
    darwin: path.join(homedir(), 'Library', 'Android', 'sdk'),
  }[platform] ?? path.join(homedir(), 'Android', 'Sdk');

const NAMED_SDKS = [env.ANDROID_HOME, env.ANDROID_SDK_ROOT].filter(Boolean);
const firstThatExists = (files) => files.find((file) => existsSync(file));

// ANDROID_HOME or ANDROID_SDK_ROOT, then PATH, then the usual folder.
export const ADB =
  firstThatExists([
    ...NAMED_SDKS.map((sdk) => path.join(sdk, 'platform-tools', program('adb'))),
    ...(env.PATH ?? '')
      .split(path.delimiter)
      .filter(Boolean)
      .map((folder) => path.join(folder, program('adb'))),
    path.join(USUAL_SDK, 'platform-tools', program('adb')),
  ]) ?? program('adb');

// Next to adb in the SDK. An adb from Homebrew or a Linux package is not in the SDK, so the SDK folders are tried too.
export const EMULATOR = firstThatExists(
  [
    ...(existsSync(ADB) ? [path.join(path.dirname(realpathSync(ADB)), '..')] : []),
    ...NAMED_SDKS,
    USUAL_SDK,
  ].map((sdk) => path.join(sdk, 'emulator', program('emulator'))),
);

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Arguments go in as a list, never through a shell of the computer, so this is the same on every system.
export function run(args, { timeout = 60_000, binary = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(ADB, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    const err = [];
    const timer = setTimeout(() => {
      child.kill();
      reject(
        new Error(
          `adb did not answer in ${timeout / 1000} s: ${args.slice(0, 5).join(' ').slice(0, 120)}`,
        ),
      );
    }, timeout);
    child.stdout.on('data', (data) => out.push(data));
    child.stderr.on('data', (data) => err.push(data));
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(
        error.code === 'ENOENT'
          ? new Error(
              `adb not found. Set ANDROID_HOME to the folder of the Android SDK, or put its platform-tools on PATH. Also looked in ${USUAL_SDK}.`,
            )
          : error,
      );
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      const stdout = Buffer.concat(out);
      resolve({
        code,
        out: binary ? stdout : stdout.toString('utf8').replace(/\r+\n/g, '\n'),
        err: Buffer.concat(err).toString('utf8').trim(),
      });
    });
  });
}

export function connect(serial) {
  const on = (args, options) => run(['-s', serial, ...args], options);
  return {
    serial,
    on,
    // Use single quotes only in scripts: double quotes are handled differently on Windows.
    shell: async (script, options) => (await on(['shell', script], options)).out,
    read: async (script, options) => (await on(['exec-out', script], options)).out,
    binary: async (script) => (await on(['exec-out', script], { binary: true })).out,
  };
}
