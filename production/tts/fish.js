'use strict';
// fish.audio client with a content-addressed cache.
// The API key is read from the FISH_API_KEY environment variable only.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const CACHE_DIR = path.join(ROOT, 'production', 'cache');
const USAGE_LOG = path.join(CACHE_DIR, 'usage.log');
const BASE_URL = 'https://api.fish.audio';
const MODEL = 's3-pro-free';
const MAX_ATTEMPTS = 6;
const REQUEST_TIMEOUT_MS = 120000;

// Kiro's single narration voice. Reasons are in production/VOICE.md.
const KIRO_VOICE_ID = 'c2623f0c075b4492ac367989aee1576f'; // "Paula"
const DEFAULT_VOICE = KIRO_VOICE_ID;

function apiKey() {
  const key = process.env.FISH_API_KEY;
  if (!key) throw new Error('FISH_API_KEY is not set. Put it in .env (git-ignored).');
  return key;
}

function cachePathFor(text, voiceId) {
  const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify([text, voiceId, MODEL]))
    .digest('hex')
    .slice(0, 32);
  return path.join(CACHE_DIR, `${hash}.mp3`);
}

function logUsage(entry) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.appendFileSync(USAGE_LOG, JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Returns the path of the mp3 for this text and voice. Calls the API only on a cache miss.
async function speak(text, voiceId, { cacheName } = {}) {
  if (!voiceId) throw new Error('No voice id given. Set KIRO_VOICE_ID after choosing a voice.');
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const file = cacheName ? path.join(CACHE_DIR, cacheName) : cachePathFor(text, voiceId);
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return { file, cached: true };

  const body = JSON.stringify({ text, reference_id: voiceId, format: 'mp3', mp3_bitrate: 128 });
  let lastErr = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let res;
    try {
      res = await fetch(`${BASE_URL}/v1/tts`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey()}`,
          model: MODEL,
          'Content-Type': 'application/json',
        },
        body,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      lastErr = `network or timeout: ${err.name === 'TimeoutError' ? 'no response in ' + REQUEST_TIMEOUT_MS / 1000 + ' s' : err.code || err.message}`;
      logUsage({ status: 'network-error', attempt, chars: text.length });
      console.warn(`fish.audio ${lastErr} (attempt ${attempt})`);
      await sleep(2000 * attempt);
      continue;
    }
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      const tmp = file + '.tmp';
      fs.writeFileSync(tmp, buf);
      fs.renameSync(tmp, file);
      logUsage({ status: res.status, attempt, chars: text.length, bytes: buf.length, file: path.basename(file) });
      return { file, cached: false };
    }
    const detail = (await res.text()).slice(0, 200).split(apiKey()).join('[key]');
    logUsage({ status: res.status, attempt, chars: text.length });
    if (res.status === 401 || res.status === 403) {
      throw new Error(`fish.audio rejected the API key (HTTP ${res.status}). Check FISH_API_KEY in .env. ${detail}`);
    }
    if (res.status === 429 || res.status >= 500) {
      const retryAfter = Number(res.headers.get('retry-after'));
      const wait = retryAfter > 0 ? retryAfter * 1000 : 3000 * 2 ** (attempt - 1);
      console.warn(`fish.audio ${res.status}, retrying in ${Math.round(wait / 1000)}s (attempt ${attempt})`);
      lastErr = `HTTP ${res.status}: ${detail}`;
      await sleep(wait);
      continue;
    }
    throw new Error(`fish.audio HTTP ${res.status}: ${detail}`);
  }
  throw new Error(`fish.audio failed after ${MAX_ATTEMPTS} attempts: ${lastErr}`);
}

async function listModels(query) {
  const url = new URL(`${BASE_URL}/model`);
  for (const [k, v] of Object.entries(query || {})) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey()}`, model: MODEL } });
  if (!res.ok) throw new Error(`GET /model HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

module.exports = { speak, cachePathFor, listModels, DEFAULT_VOICE, MODEL, CACHE_DIR, ROOT };
