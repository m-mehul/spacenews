#!/usr/bin/env node
/**
 * Fetches today's NASA data and writes public/data/daily.json, which the site
 * reads at runtime. Runs in GitHub Actions on a schedule (and before `npm run dev`),
 * so the NASA API key stays on the server and never ships to the browser.
 *
 * Sources: APOD, NeoWs feed, EPIC natural, and the nasa.gov news RSS feed.
 * Any source that fails falls back to the previous daily.json (the live site's
 * copy in CI, the local file otherwise), so one NASA outage never blanks a section.
 *
 * Usage: node scripts/fetch-daily.mjs [--max-age=<minutes>]
 *   --max-age  skip fetching if the existing file is newer than this
 * Env:   NASA_API_KEY (falls back to DEMO_KEY), PREVIOUS_DATA_URL (optional)
 */
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_FILE = fileURLToPath(new URL('../public/data/daily.json', import.meta.url));
const KEY = process.env.NASA_API_KEY || 'DEMO_KEY';
const API = 'https://api.nasa.gov';
const NEWS_FEED = 'https://www.nasa.gov/news-release/feed/';
const NEWS_LIMIT = 9;

/* ── helpers ── */

const redact = (s) => String(s).split(KEY).join('***');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, { as = 'json', tries = 3 } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(20_000),
        headers: { 'User-Agent': 'space-hopper-daily (+https://github.com/m-mehul/spacenews)' },
      });
      if (res.status === 429) throw Object.assign(new Error('429 rate limited'), { fatal: true });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return as === 'json' ? await res.json() : await res.text();
    } catch (err) {
      lastErr = err;
      if (err.fatal || attempt === tries) break;
      await sleep(1500 * attempt);
    }
  }
  throw new Error(redact(lastErr?.message ?? lastErr));
}

/** UTC calendar date as YYYY-MM-DD (NeoWs dates are UTC). */
function isoDate(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

const unwrapCdata = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');

const decode = (s = '') =>
  unwrapCdata(s)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp|rsquo|lsquo|ldquo|rdquo|ndash|mdash|hellip);/g, (_, e) => ({
      amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘',
      ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…',
    })[e]);

// Unwrap CDATA before stripping tags, or `<![CDATA[...]]>` itself is removed as a tag.
const stripTags = (s) => decode(unwrapCdata(s).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const tag = (xml, name) => xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? '';

/** Ask NASA's image CDN for a given width (it serves `?w=20` thumbnails in the feed). */
function sized(url, width) {
  const u = new URL(url);
  u.search = '';
  u.searchParams.set('w', String(width));
  return u.toString();
}

function firstContentImage(html) {
  for (const [, src] of html.matchAll(/<img[^>]+src="([^"]+)"/g)) {
    if (/assets\.science\.nasa\.gov|nasa\.gov\/wp-content\/uploads/.test(src) && !/logo|icon|meatball|\.svg/i.test(src)) {
      return decode(src);
    }
  }
  return null;
}

/* ── sources ── */

async function fetchNewsFeed() {
  const xml = await get(NEWS_FEED, { as: 'text' });
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    const content = decode(tag(it, 'content:encoded'));
    return {
      title: stripTags(tag(it, 'title')),
      link: stripTags(tag(it, 'link')),
      date: new Date(stripTags(tag(it, 'pubDate'))).toISOString(),
      categories: [...it.matchAll(/<category>([\s\S]*?)<\/category>/g)].map(([, c]) => stripTags(c)),
      summary: stripTags(tag(it, 'description')).replace(/\s*\[…\]$/, '…'),
      image: firstContentImage(content),
      content,
    };
  });
}

/** APOD from the API; rejects the logo placeholder the API has been returning. */
async function apodFromApi() {
  const d = await get(`${API}/planetary/apod?api_key=${KEY}`);
  if (!d?.url || !d?.title || /nasa-logo/i.test(d.url) || d.title === 'NASA Science') {
    throw new Error('APOD API returned placeholder data');
  }
  const { date, title, explanation, url, hdurl, media_type, copyright, thumbnail_url } = d;
  return { date, title, explanation, url, hdurl, media_type, copyright, thumbnail_url, source: 'apod-api' };
}

/** APOD rebuilt from today's "APOD: <date> – <title>" post in the nasa.gov feed. */
function apodFromFeed(feed) {
  const post = feed.find((i) => i.categories.includes('APOD') || /^APOD:/.test(i.title));
  if (!post) throw new Error('no APOD post in the NASA news feed');
  const img = firstContentImage(post.content);
  if (!img) throw new Error('APOD post has no image');
  const explanation =
    [...post.content.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)]
      .map(([, p]) => stripTags(p))
      .find((p) => p.startsWith('Explanation:'))
      ?.replace(/^Explanation:\s*/, '') ?? post.summary;
  return {
    date: post.date.slice(0, 10),
    title: post.title.replace(/^APOD:\s*[^–-]*[–-]\s*/, ''),
    explanation,
    url: sized(img, 1600),
    hdurl: sized(img, 4096),
    media_type: 'image',
    link: post.link,
    source: 'nasa-feed',
  };
}

async function fetchNeo(date) {
  const feed = await get(`${API}/neo/rest/v1/feed?start_date=${date}&end_date=${date}&api_key=${KEY}`);
  // `links` echoes the request URL including api_key, so only the objects are kept.
  const asteroids = Object.values(feed.near_earth_objects ?? {}).flat().map((a) => ({
    id: a.id,
    name: a.name,
    nasa_jpl_url: a.nasa_jpl_url,
    absolute_magnitude_h: a.absolute_magnitude_h,
    estimated_diameter: { meters: a.estimated_diameter.meters },
    is_potentially_hazardous_asteroid: a.is_potentially_hazardous_asteroid,
    close_approach_data: a.close_approach_data.slice(0, 1).map((c) => ({
      close_approach_date: c.close_approach_date,
      close_approach_date_full: c.close_approach_date_full,
      relative_velocity: {
        kilometers_per_second: c.relative_velocity.kilometers_per_second,
        kilometers_per_hour: c.relative_velocity.kilometers_per_hour,
      },
      miss_distance: { kilometers: c.miss_distance.kilometers, lunar: c.miss_distance.lunar },
      orbiting_body: c.orbiting_body,
    })),
  }));
  return { date, element_count: feed.element_count, asteroids };
}

async function fetchEpic() {
  const imgs = await get(`${API}/EPIC/api/natural?api_key=${KEY}`);
  if (!Array.isArray(imgs) || imgs.length === 0) throw new Error('EPIC returned no images');
  return imgs.map(({ identifier, caption, image, version, date, centroid_coordinates }) => ({
    identifier, caption, image, version, date, centroid_coordinates,
  }));
}

async function loadPrevious() {
  if (process.env.PREVIOUS_DATA_URL) {
    try {
      return await get(process.env.PREVIOUS_DATA_URL, { tries: 2 });
    } catch (err) {
      console.warn(`previous data unavailable from site: ${err.message}`);
    }
  }
  try {
    return JSON.parse(await readFile(OUT_FILE, 'utf8'));
  } catch {
    return null;
  }
}

/* ── main ── */

async function main() {
  const maxAge = Number(process.argv.find((a) => a.startsWith('--max-age='))?.split('=')[1]);
  if (maxAge > 0) {
    const age = await stat(OUT_FILE).then((s) => (Date.now() - s.mtimeMs) / 60_000, () => Infinity);
    if (age < maxAge) {
      console.log(`daily.json is ${Math.round(age)} min old (< ${maxAge}); skipping fetch`);
      return;
    }
  }

  const now = new Date();
  const previous = await loadPrevious();
  const data = { generatedAt: now.toISOString(), updatedAt: {}, apod: null, neo: null, epic: null, news: null };
  const failures = [];

  const keep = (section, err) => {
    failures.push(`${section}: ${redact(err.message)}`);
    data[section] = previous?.[section] ?? null;
    data.updatedAt[section] = previous?.updatedAt?.[section] ?? null;
  };

  const [feedRes, apodRes, neoRes, epicRes] = await Promise.allSettled([
    fetchNewsFeed(),
    apodFromApi(),
    fetchNeo(isoDate(now)),
    fetchEpic(),
  ]);

  // News
  if (feedRes.status === 'fulfilled') {
    data.news = feedRes.value
      .filter((i) => !i.categories.includes('APOD'))
      .slice(0, NEWS_LIMIT)
      .map(({ content: _content, ...item }) => ({ ...item, image: item.image && sized(item.image, 800) }));
    data.updatedAt.news = data.generatedAt;
  } else keep('news', feedRes.reason);

  // APOD: API first, then the feed's APOD post, then yesterday's file
  if (apodRes.status === 'fulfilled') {
    data.apod = apodRes.value;
    data.updatedAt.apod = data.generatedAt;
  } else {
    console.warn(`APOD API: ${redact(apodRes.reason.message)}; trying the NASA feed`);
    try {
      if (feedRes.status !== 'fulfilled') throw feedRes.reason;
      data.apod = apodFromFeed(feedRes.value);
      data.updatedAt.apod = data.generatedAt;
    } catch (err) {
      keep('apod', err);
    }
  }

  if (neoRes.status === 'fulfilled') {
    data.neo = neoRes.value;
    data.updatedAt.neo = data.generatedAt;
  } else keep('neo', neoRes.reason);

  if (epicRes.status === 'fulfilled') {
    data.epic = epicRes.value;
    data.updatedAt.epic = data.generatedAt;
  } else keep('epic', epicRes.reason);

  const json = JSON.stringify(data);
  if (KEY !== 'DEMO_KEY' && json.includes(KEY)) throw new Error('refusing to write: output contains the API key');

  await mkdir(dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, json);

  console.log(
    `wrote ${OUT_FILE.split('/').slice(-3).join('/')} (${(json.length / 1024).toFixed(1)} KB): ` +
      `apod=${data.apod?.source ?? 'none'}, neo=${data.neo?.asteroids.length ?? 0}, ` +
      `epic=${data.epic?.length ?? 0}, news=${data.news?.length ?? 0}`,
  );
  for (const f of failures) console.warn(`kept previous data for ${f}`);
  if (!data.apod && !data.neo && !data.epic && !data.news) {
    throw new Error('every source failed and no previous data exists');
  }
}

main().catch((err) => {
  console.error(redact(err.stack ?? err));
  process.exit(1);
});
