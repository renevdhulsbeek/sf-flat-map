// Generates the guided tour's voice-over with ElevenLabs: one MP3 per step of data/tour.json.
//
//   npm run voice-over                 generate the steps whose text, voice or model changed
//   npm run voice-over -- --force      generate every step again
//   npm run voice-over -- --only intro,header
//   npm run voice-over -- --dry-run    list what would be generated, without calling ElevenLabs
//
// Settings come from the environment, or from a .env file in the project root (never committed):
//   ELEVENLABS_API_KEY     your API key (required, except for --dry-run)
//   ELEVENLABS_VOICE_ID    the voice to use (required, except for --dry-run)
//   ELEVENLABS_MODEL       optional, default eleven_multilingual_v2
//
// For each step it writes:
//   assets/tour/<id>.mp3          the clip
//   assets/tour/timings.json      when each word starts and ends in each clip, in seconds
//   data/tour.json                the step's `audio` path and its `duration`: the clip's length plus
//                                 a short pause before the next step
// assets/tour/manifest.json remembers what each clip was made from, so unchanged steps are skipped.
//
// Every request also sends the text of the steps before and after it, so the voice keeps one tone
// and pace across the separate clips.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOUR = join(ROOT, 'data/tour.json');
const OUT = join(ROOT, 'assets/tour');
const MANIFEST = join(OUT, 'manifest.json');
const TIMINGS = join(OUT, 'timings.json');
const PAUSE = 0.6;                                     // seconds of silence after each clip
const API = process.env.ELEVENLABS_API_URL ?? 'https://api.elevenlabs.io';

const args = process.argv.slice(2);
const force = args.includes('--force');
const dryRun = args.includes('--dry-run');
const onlyArg = args.find(a => a.startsWith('--only'));
const only = onlyArg ? (onlyArg.includes('=') ? onlyArg.split('=')[1] : args[args.indexOf(onlyArg) + 1]).split(',') : null;

const key = process.env.ELEVENLABS_API_KEY;
const voice = process.env.ELEVENLABS_VOICE_ID;
const model = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';

const readJson = async (path, fallback) => {
  try { return JSON.parse(await readFile(path, 'utf8')); } catch (e) { if (fallback !== undefined && e.code === 'ENOENT') return fallback; throw e; }
};

// Group ElevenLabs' character timings into words.
function words(alignment) {
  const { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } = alignment;
  const out = [];
  let word = null;
  characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { word = null; return; }
    if (!word) { word = { word: '', start: starts[i], end: ends[i] }; out.push(word); }
    word.word += ch;
    word.end = ends[i];
  });
  return out.map(w => ({ ...w, start: +w.start.toFixed(3), end: +w.end.toFixed(3) }));
}

async function speak(text, previous, next) {
  const res = await fetch(`${API}/v1/text-to-speech/${encodeURIComponent(voice)}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ text, model_id: model, previous_text: previous || undefined, next_text: next || undefined }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status} ${res.statusText}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return { audio: Buffer.from(data.audio_base64, 'base64'), alignment: data.alignment };
}

const tour = await readJson(TOUR);
const manifest = await readJson(MANIFEST, {});
const timings = await readJson(TIMINGS, {});
const steps = tour.steps;

const fingerprint = step => createHash('sha1').update(JSON.stringify([step.text, voice ?? '', model])).digest('hex').slice(0, 12);
const todo = steps.filter(s => (!only || only.includes(s.id)) && (force || only || manifest[s.id]?.hash !== fingerprint(s)));

if (only) {
  const unknown = only.filter(id => !steps.some(s => s.id === id));
  if (unknown.length) { console.error(`No step with id: ${unknown.join(', ')}`); process.exit(1); }
}

const chars = todo.reduce((n, s) => n + s.text.length, 0);
console.log(`${todo.length} of ${steps.length} steps to generate (${chars} characters), voice ${voice ?? '(not set)'}, model ${model}.`);
for (const s of todo) console.log(`  ${s.id}: ${s.text.length} characters`);
if (dryRun || !todo.length) process.exit(0);

if (!key || !voice) {
  console.error('Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID (in the environment or in .env) first.');
  process.exit(1);
}

await mkdir(OUT, { recursive: true });
for (const step of todo) {
  const i = steps.indexOf(step);
  process.stdout.write(`Generating ${step.id}… `);
  let audio, alignment;
  try {
    ({ audio, alignment } = await speak(step.text, steps[i - 1]?.text, steps[i + 1]?.text));
  } catch (err) {
    console.log('failed.');
    console.error(err.cause ? `${err.message}: ${err.cause.code ?? err.cause.message} (no answer from ${API})` : err.message);
    console.error('The steps generated before this one are saved; run the command again to continue.');
    process.exit(1);
  }
  const file = `${step.id}.mp3`;
  await writeFile(join(OUT, file), audio);
  const spoken = words(alignment);
  const length = alignment.character_end_times_seconds.at(-1) ?? 0;
  timings[step.id] = { length: +length.toFixed(3), words: spoken };
  // Keep the step's keys in a readable order: id, text, audio, duration, actions.
  const { id, text, actions, ...rest } = step;
  delete rest.audio; delete rest.duration;
  for (const k of Object.keys(step)) delete step[k];
  Object.assign(step, { id, text, audio: `assets/tour/${file}`, duration: +(length + PAUSE).toFixed(2), ...rest, actions });
  manifest[step.id] = { hash: fingerprint(step), voice, model, generated: new Date().toISOString() };
  // Save after every clip, so an error halfway keeps the clips already made.
  await writeFile(TIMINGS, JSON.stringify(timings, null, 2) + '\n');
  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  await writeFile(TOUR, formatTour(tour));
  console.log(`${length.toFixed(1)}s, ${spoken.length} words`);
}
console.log('Done. Total tour length:', steps.reduce((t, s) => t + s.duration, 0).toFixed(1), 's');

// Same layout as the hand-written file: one action per line.
function formatTour(data) {
  return JSON.stringify(data, null, 2)
    .replace(/\[\s*(-?[\d.]+),\s*(-?[\d.]+)\s*\]/g, '[$1, $2]')
    .replace(/\{\n\s+("(?:at|word)"[^{}]*?)\n\s+\}/g, (_, body) => `{ ${body.replace(/,\n\s+/g, ', ')} }`) + '\n';
}
