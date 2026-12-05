import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRequest,
  fetchStreetStatus,
  formatFromDate,
  mustMoveCar,
  parseResponse,
  statusLabel,
} from '../src/planifneige.js';
import { answer } from './answer.js';

test('the request carries the date and the escaped token', () => {
  const xml = buildRequest('a&b<c', '2026-12-01T00:00:00');
  assert.match(xml, /<fromDate>2026-12-01T00:00:00<\/fromDate>/);
  assert.match(xml, /<tokenString>a&amp;b&lt;c<\/tokenString>/);
});

test('fromDate is an ISO date without milliseconds, one window back', () => {
  assert.equal(formatFromDate(Date.UTC(2026, 11, 8), 7), '2026-12-01T00:00:00');
});

test('parseResponse picks the requested street side', () => {
  const xml = answer([
    [1, 0],
    [42, 2],
  ]);
  assert.deepEqual(parseResponse(xml, 42), { code: 2, updatedAt: '2026-12-05T08:00:00' });
});

test('a street side absent from the answer has no status', () => {
  assert.deepEqual(parseResponse(answer([[1, 0]]), 99), { code: null, updatedAt: null });
});

test('a service error and a SOAP fault throw', () => {
  assert.throws(
    () => parseResponse(answer([], { status: 3, desc: 'Invalid token' }), 1),
    /Invalid token/,
  );
  assert.throws(() => parseResponse('<faultstring>Boom</faultstring>', 1), /Boom/);
  assert.throws(() => parseResponse('<html>nope</html>', 1), /unexpected/);
});

test('only planned, rescheduled and loading statuses require moving the car', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 10, null].map(mustMoveCar), [
    false,
    false,
    true,
    true,
    false,
    true,
    false,
    false,
  ]);
  assert.equal(statusLabel(2).fr, 'Planifié');
  assert.ok(statusLabel(99).en && statusLabel(null).de);
});

test('fetchStreetStatus posts the SOAP request and reads the answer', async () => {
  let call;
  const fetchImpl = async (url, init) => {
    call = { url, init };
    return { ok: true, status: 200, text: async () => answer([[7, 3]]) };
  };
  const status = await fetchStreetStatus({ token: 'tok', coteRueId: 7 }, { fetchImpl });
  assert.equal(status.code, 3);
  assert.equal(call.init.method, 'POST');
  assert.match(call.init.body, /<tokenString>tok<\/tokenString>/);
});

test('fetchStreetStatus reports an HTTP failure and a fault carried by HTTP 500', async () => {
  const http = async () => ({ ok: false, status: 503, text: async () => 'down' });
  await assert.rejects(
    fetchStreetStatus({ token: 't', coteRueId: 1 }, { fetchImpl: http }),
    /HTTP 503/,
  );
  const fault = async () => ({
    ok: false,
    status: 500,
    text: async () => '<faultstring>Bad token</faultstring>',
  });
  await assert.rejects(
    fetchStreetStatus({ token: 't', coteRueId: 1 }, { fetchImpl: fault }),
    /Bad token/,
  );
});
