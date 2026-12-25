// Talks to one device through adb. Every call names the device, so other devices are never touched.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const EXE = process.platform === 'win32' ? 'adb.exe' : 'adb';

function findAdb() {
  for (const sdk of [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT]) {
    const file = sdk && path.join(sdk, 'platform-tools', EXE);
    if (file && existsSync(file)) return file;
  }
  return EXE; // from PATH
}

export const ADB = findAdb();
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Arguments go in as a list, never through a shell of the computer, so this is the same on every system.
export function run(args, { timeout = 60_000, binary = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(ADB, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    const err = [];
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`adb did not answer in ${timeout / 1000} s: ${args.slice(0, 5).join(' ').slice(0, 120)}`));
    }, timeout);
    child.stdout.on('data', (data) => out.push(data));
    child.stderr.on('data', (data) => err.push(data));
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error.code === 'ENOENT' ? new Error('adb not found. Set ANDROID_HOME, or put platform-tools on PATH.') : error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      const stdout = Buffer.concat(out);
      resolve({
        code,
        out: binary ? stdout : stdout.toString('utf8').replace(/\r\n/g, '\n'),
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
