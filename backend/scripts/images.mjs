// Makes small versions of every card image and stores them in the `cards` bucket.
// Safe to stop and run again: finished cards are skipped.
//   npm run images -- [--limit 20] [--ids c_0001,c_0002] [--retry-failed]
import { parseArgs } from 'node:util';
import { setTimeout as sleep } from 'node:timers/promises';
import postgres from 'postgres';
import sharp from 'sharp';
import { rgbaToThumbHash } from 'thumbhash';

const CONCURRENCY = 6;
const DOWNLOAD_TIMEOUT_MS = 60_000;
const ATTEMPTS = 3;

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL_SESSION } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !DATABASE_URL_SESSION) {
  throw new Error('Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and DATABASE_URL_SESSION');
}

const { values: args } = parseArgs({
  options: {
    limit: { type: 'string' },
    ids: { type: 'string' },
    'retry-failed': { type: 'boolean', default: false },
  },
});

const sql = postgres(DATABASE_URL_SESSION, { max: 2 });
const startedAt = Date.now();
const failed = [];
let done = 0;
let bytesDownloaded = 0;
let bytesUploaded = 0;
let stopError = null;

async function download(url) {
  for (let attempt = 1; ; attempt++) {
    let problem;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
      const body = Buffer.from(await response.arrayBuffer());
      bytesDownloaded += body.length;
      if (response.ok) return body;
      problem = `HTTP ${response.status}`;
      // A 4xx will not change if we ask again, except 429 (too many requests).
      if (response.status < 500 && response.status !== 429) throw new Error(problem);
    } catch (error) {
      if (error.message === problem) throw error;
      problem = error.cause?.code ?? error.message;
    }
    if (attempt === ATTEMPTS) throw new Error(problem);
    await sleep(attempt * 2000);
  }
}

// Decoding is the real test: sharp throws if the bytes are not a complete image.
async function makeVersions(original) {
  const resize = (width, quality) =>
    sharp(original)
      .rotate() // apply the EXIF orientation; metadata is dropped on output
      .resize({ width, withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
  const large = await resize(1080, 80);
  const thumb = await resize(360, 70);

  const tiny = await sharp(thumb)
    .resize(100, 100, { fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const hash = rgbaToThumbHash(tiny.info.width, tiny.info.height, tiny.data);

  return { thumb, large, placeholder: Buffer.from(hash).toString('base64') };
}

async function upload(path, body) {
  for (let attempt = 1; ; attempt++) {
    let problem;
    try {
      const response = await fetch(`${SUPABASE_URL}/storage/v1/object/cards/${path}`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'content-type': 'image/webp',
          'cache-control': 'max-age=31536000',
          'x-upsert': 'true',
        },
        body,
        signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
      });
      if (response.ok) {
        bytesUploaded += body.length;
        return `${SUPABASE_URL}/storage/v1/object/public/cards/${path}`;
      }
      problem = `HTTP ${response.status} ${await response.text()}`;
    } catch (error) {
      problem = error.cause?.code ?? error.message;
    }
    if (attempt === ATTEMPTS) throw new Error(`upload of ${path} failed: ${problem}`);
    await sleep(attempt * 2000);
  }
}

async function processCard(card) {
  let versions;
  try {
    versions = await makeVersions(await download(card.image_url));
  } catch (error) {
    const reason = error.message.split('\n')[0];
    failed.push(`${card.id} (${new URL(card.image_url).host}): ${reason}`);
    await sql`
      insert into card_images (card_id, image_ok) values (${card.id}, false)
      on conflict (card_id) do update
        set image_ok = false, thumb_url = null, large_url = null, placeholder = null`;
    return;
  }

  const thumbUrl = await upload(`thumb/${card.id}.webp`, versions.thumb);
  const largeUrl = await upload(`large/${card.id}.webp`, versions.large);
  await sql`
    insert into card_images (card_id, thumb_url, large_url, placeholder, image_ok)
    values (${card.id}, ${thumbUrl}, ${largeUrl}, ${versions.placeholder}, true)
    on conflict (card_id) do update
      set thumb_url = excluded.thumb_url, large_url = excluded.large_url,
          placeholder = excluded.placeholder, image_ok = true`;
  done++;
}

async function worker(queue) {
  while (queue.length > 0 && !stopError) {
    try {
      await processCard(queue.shift());
    } catch (error) {
      // Our own storage or database is failing, not one image. Stop; the card stays not done.
      stopError ??= error;
      return;
    }
    const finished = done + failed.length;
    if (finished % 50 === 0)
      console.log(`${finished} cards, ${failed.length} failed, ${seconds()} s`);
  }
}

const seconds = () => Math.round((Date.now() - startedAt) / 1000);
const megabytes = (bytes) => (bytes / 1e6).toFixed(1);

try {
  const queue = await sql`
    select id, image_url from cards
    left join card_images on card_id = cards.id
    where thumb_url is null
      ${args['retry-failed'] ? sql`` : sql`and coalesce(image_ok, true)`}
      ${args.ids ? sql`and id in ${sql(args.ids.split(','))}` : sql``}
    order by id
    limit ${args.limit ? Number(args.limit) : null}`;
  console.log(`${queue.length} cards to do`);

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(queue)));

  console.log(`done ${done}, failed ${failed.length}, ${seconds()} s`);
  console.log(
    `downloaded ${megabytes(bytesDownloaded)} MB, uploaded ${megabytes(bytesUploaded)} MB`,
  );
  for (const line of failed.sort()) console.log(`  ${line}`);
  if (stopError) {
    console.error(`stopped early: ${stopError.message}`);
    process.exitCode = 1;
  }
} finally {
  await sql.end();
}
