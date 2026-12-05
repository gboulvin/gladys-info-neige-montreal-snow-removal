import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  API_URL,
  PAGE_SIZE,
  buildUrl,
  fetchStreetStatus,
  formatFromDate,
  mustMoveCar,
  parsePage,
  statusLabel,
} from '../src/planifneige.js';
import { answer } from './answer.js';

test('the request targets the v1.1 REST API with an encoded date and the key', () => {
  const url = new URL(buildUrl('a&b c', '2026-12-01T00:00:00Z', 20));
  assert.equal(`${url.origin}${url.pathname}`, API_URL);
  assert.equal(url.searchParams.get('apikey'), 'a&b c');
  assert.equal(url.searchParams.get('fromDate'), '2026-12-01T00:00:00Z');
  assert.equal(url.searchParams.get('limit'), String(PAGE_SIZE));
  assert.equal(url.searchParams.get('offset'), '20');
  // The API refuses raw colons in fromDate.
  assert.match(url.search, /fromDate=2026-12-01T00%3A00%3A00Z/);
});

test('fromDate is a UTC date without milliseconds, ending with Z', () => {
  assert.equal(formatFromDate(Date.UTC(2026, 11, 1, 8, 30, 5, 123)), '2026-12-01T08:30:05Z');
});

test('parsePage reads the items and the total, and refuses anything else', () => {
  assert.deepEqual(parsePage(answer([[1, 0]], { totalCount: 9 })).totalCount, 9);
  assert.deepEqual(parsePage(''), { items: [], totalCount: 0 });
  assert.throws(() => parsePage('<html>nope</html>'), /unexpected/);
  assert.throws(() => parsePage('{"paging":{}}'), /unexpected/);
});

test('only scheduled, loading and rescheduled with dates require moving the car', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 9, 10, null].map((code) => mustMoveCar(code)),
    [false, false, true, false, false, true, false, false, false],
  );
  assert.equal(mustMoveCar(3, '2026-12-06T12:00:00Z'), true);
  assert.equal(mustMoveCar(4, '2026-12-06T12:00:00Z'), true);
  assert.equal(statusLabel(2).fr, 'Planifiée');
  assert.equal(statusLabel(4).en, 'Rescheduled');
  assert.equal(statusLabel(9).en, 'Awaiting information');
  assert.equal(statusLabel(10).fr, 'Aucun');
  assert.ok(statusLabel(99).en && statusLabel(null).de);
});

test('fetchStreetStatus sends a GET with the key and reads the answer', async () => {
  let call;
  const fetchImpl = async (url, init) => {
    call = { url: new URL(url), init };
    return { ok: true, status: 200, text: async () => answer([[7, 2, '2026-12-06T12:00:00Z']]) };
  };
  const now = Date.UTC(2026, 11, 8);
  const status = await fetchStreetStatus({ token: 'tok', coteRueId: 7 }, { fetchImpl, now });
  assert.equal(status.found, true);
  assert.equal(status.code, 2);
  assert.equal(status.startsAt, '2026-12-06T12:00:00Z');
  assert.equal(status.updatedAt, '2026-12-05T08:00:00.000Z');
  assert.equal(call.init.method, undefined, 'GET');
  assert.equal(call.init.headers.Accept, 'application/json');
  assert.equal(call.url.searchParams.get('apikey'), 'tok');
  assert.equal(call.url.searchParams.get('fromDate'), '2026-12-01T00:00:00Z');
});

test('fetchStreetStatus asks for the changes since the given date', async () => {
  let url;
  const fetchImpl = async (u) => {
    url = new URL(u);
    return { ok: true, status: 204, text: async () => '' };
  };
  const status = await fetchStreetStatus(
    { token: 't', coteRueId: 7, since: Date.UTC(2026, 11, 5, 10) },
    { fetchImpl },
  );
  assert.equal(url.searchParams.get('fromDate'), '2026-12-05T10:00:00Z');
  assert.deepEqual(status, {
    found: false,
    code: null,
    updatedAt: null,
    startsAt: null,
    endsAt: null,
  });
});

test('fetchStreetStatus walks the pages until the street side shows up', async () => {
  const offsets = [];
  const pages = [
    answer([[1, 0]], { totalCount: 3 }),
    answer([[2, 0]], { totalCount: 3, offset: 1 }),
    answer([[7, 5]], { totalCount: 3, offset: 2 }),
  ];
  const fetchImpl = async (url) => {
    const offset = Number(new URL(url).searchParams.get('offset'));
    offsets.push(offset);
    return { ok: true, status: 200, text: async () => pages[offset] };
  };
  const status = await fetchStreetStatus({ token: 't', coteRueId: 7 }, { fetchImpl });
  assert.equal(status.code, 5);
  assert.deepEqual(offsets, [0, 1, 2]);
});

test('fetchStreetStatus stops at the last page when the street side is absent', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return { ok: true, status: 200, text: async () => answer([[1, 0]], { totalCount: 2 }) };
  };
  const status = await fetchStreetStatus({ token: 't', coteRueId: 7 }, { fetchImpl });
  assert.equal(status.found, false);
  assert.equal(calls, 2);
});

test('fetchStreetStatus reports the API and gateway errors without the key', async () => {
  const http = async () => ({ ok: false, status: 503, text: async () => 'down' });
  await assert.rejects(
    fetchStreetStatus({ token: 't', coteRueId: 1 }, { fetchImpl: http }),
    /^Error: HTTP 503$/,
  );
  const badKey = async () => ({
    ok: false,
    status: 401,
    text: async () => '{\n  "message":"Invalid authentication credentials"\n}',
  });
  await assert.rejects(
    fetchStreetStatus({ token: 'secret-key', coteRueId: 1 }, { fetchImpl: badKey }),
    /HTTP 401: Invalid authentication credentials/,
  );
  const invalid = async () => ({
    ok: false,
    status: 400,
    text: async () =>
      JSON.stringify({
        error: {
          code: 'openApiValidationError',
          message: 'validation failed',
          details: [{ code: 'invalidQueryStringParameter', message: 'bad secret-key here' }],
        },
      }),
  });
  await assert.rejects(
    fetchStreetStatus({ token: 'secret-key', coteRueId: 1 }, { fetchImpl: invalid }),
    (err) => err.message === 'HTTP 400: bad *** here',
  );
});
