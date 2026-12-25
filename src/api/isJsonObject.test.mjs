// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isJsonObject } from './isJsonObject.ts';

test('only a JSON object is an answer of the server', () => {
  assert.ok([{}, { ok: true }].every(isJsonObject));
  assert.ok(![undefined, null, '', '<html></html>', 'ok', 1, true, []].some(isJsonObject));
});
