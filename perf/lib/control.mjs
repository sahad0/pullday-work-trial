// Says which results are spoiled because the device had slowed down. No device calls here.
export const WHAT_TO_DO =
  'Cold boot the emulator (start it with -no-snapshot; restart a real phone), wait 60 seconds and run again.';

// The control values are the p90 of Android's own Settings. A control that gave no number is left out.
export function fastestControl(controls) {
  const values = controls.map((one) => one.p90).filter((p90) => p90 > 0);
  return values.length ? Math.min(...values) : null;
}

export const isSlow = (p90, fastest, factor) => fastest !== null && p90 > fastest * factor;

// The controls themselves that were too slow.
export const slowControls = (summary, fastest, factor) =>
  (summary?.control ?? []).filter((one) => isSlow(one.p90, fastest, factor));

// A path counts as slowed when the control right before it or right after it was too slow.
export function slowPaths(summary, fastest, factor) {
  const controls = summary?.control ?? [];
  return Object.entries(summary?.paths ?? {})
    .filter(([name, result]) => {
      if (result.skipped) return false;
      const at = controls.findIndex((one) => one.when === `after-${name}`);
      // Results from before this was saved with each path: take the neighbours in the list.
      const { before, after } = result.control ?? {
        before: controls[at - 1]?.p90,
        after: controls[at]?.p90,
      };
      return isSlow(before, fastest, factor) || isSlow(after, fastest, factor);
    })
    .map(([name]) => name);
}

export const describe = ({ when, p90 }) =>
  `${when === 'start' ? 'at the start' : when.replace('after-', 'after ')} ${p90} ms`;
