'use strict';

// A day's showtimes at an AMC theatre from AMC's catalog API, trimmed to what
// the app needs before any seat map loads: the auditorium number, plus
// sold-out and cancelled. Keyed by Fandango theater id, since that is what
// the app knows. AMC_API_KEY stays on this server.

const BASE = 'https://api.amctheatres.com';
const CACHE_MS = 10 * 60 * 1000;
const PAGE_SIZE = 100;

// Fandango theater id -> AMC theatre id.
const AMC_THEATRES = {
  AANEM: 2325, // AMC Metreon 16
  AAQCX: 705, // AMC Southdale 16
  AAUFJ: 651, // AMC Rosedale 14
  AAQIU: 650 // AMC Eden Prairie Mall 18
};

const cache = new Map(); // `${amcId}/${date}` -> { at, promise }

function trim(s) {
  return {
    id: s.id,
    movie: s.movieName,
    // Theatre-local wall time, minutes precision: "2026-12-11T18:00".
    start: String(s.showDateTimeLocal || '').slice(0, 16),
    auditorium: s.auditorium == null ? null : String(s.auditorium),
    formats: (s.attributes || []).map((a) => a.code).filter(Boolean),
    soldOut: !!s.isSoldOut,
    canceled: !!s.isCanceled
  };
}

async function fetchDay(amcId, date, apiKey) {
  const out = [];
  for (let page = 1; page <= 10; page++) {
    const url = `${BASE}/v2/theatres/${amcId}/showtimes/${date}?page-size=${PAGE_SIZE}&page-number=${page}`;
    const r = await fetch(url, { headers: { 'X-AMC-Vendor-Key': apiKey, Accept: 'application/json' } });
    // Treat a 404 on the first page as a day with no shows.
    if (r.status === 404 && page === 1) return [];
    if (!r.ok) throw new Error(`AMC ${r.status}`);
    const body = await r.json();
    const list = (body._embedded && body._embedded.showtimes) || [];
    out.push(...list.map(trim));
    const count = Number(body.count) || 0;
    if (list.length < PAGE_SIZE || out.length >= count) break;
  }
  return out;
}

// Resolves to the trimmed list, or null when the theater isn't an AMC.
function showtimes(fandangoTheaterId, date, apiKey = process.env.AMC_API_KEY, now = Date.now()) {
  const amcId = AMC_THEATRES[fandangoTheaterId];
  if (!amcId) return Promise.resolve(null);
  if (!apiKey) return Promise.reject(new Error('AMC_API_KEY not set'));
  const key = `${amcId}/${date}`;
  const hit = cache.get(key);
  if (hit && now - hit.at < CACHE_MS) return hit.promise;
  const promise = fetchDay(amcId, date, apiKey);
  cache.set(key, { at: now, promise });
  promise.catch(() => cache.delete(key));
  if (cache.size > 200) cache.delete(cache.keys().next().value);
  return promise;
}

module.exports = { showtimes, AMC_THEATRES, trim };
