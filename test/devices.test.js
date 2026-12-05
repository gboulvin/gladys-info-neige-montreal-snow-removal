import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices, createPoller } from '../src/devices/index.js';
import {
  MOVE_CAR_TRIGGER,
  STATUS_CHANGED_TRIGGER,
  onPoll,
  readStatus,
  resetState,
  streetSide,
} from '../src/devices/streetSide.js';
import { normalizeConfig } from '../src/config.js';
import { answer } from './answer.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ token: 'tok', cote_rue_id: 42 });

// A fetch returning a given status code for street side 42.
const serving = (code) => ({
  fetchImpl: async () => ({ ok: true, status: 200, text: async () => answer([[42, code]]) }),
});

test('no device is published until the street side id is set', () => {
  const gladys = createFakeGladys();
  assert.deepEqual(buildDiscoveredDevices(gladys, normalizeConfig()), []);
});

test('Gladys accepts the discovery payload, features carry every column', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(devices[0].poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(devices[0].should_poll, true);
  for (const feature of devices[0].features) {
    assert.ok(feature.name);
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('the external id comes from the street side id', () => {
  const gladys = createFakeGladys();
  assert.notEqual(
    streetSide.deviceExternalId(gladys, config),
    streetSide.deviceExternalId(gladys, normalizeConfig({ cote_rue_id: 43 })),
  );
});

test('the first poll publishes states and fires nothing', async () => {
  resetState();
  const gladys = createFakeGladys();
  await onPoll(gladys, config, serving(2));
  assert.equal(gladys.fake.sceneEvents.length, 0);
  const ids = streetSide.featureIds(gladys, config);
  assert.equal(
    gladys.fake.states.find((s) => s.device_feature_external_id === ids.moveCar)?.state,
    1,
  );
});

test('triggers fire on transitions only', async () => {
  resetState();
  const gladys = createFakeGladys();
  await onPoll(gladys, config, serving(0));
  await onPoll(gladys, config, serving(0));
  assert.equal(gladys.fake.sceneEvents.length, 0, 'no change, no event');

  await onPoll(gladys, config, serving(2));
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [STATUS_CHANGED_TRIGGER, MOVE_CAR_TRIGGER],
  );

  await onPoll(gladys, config, serving(2));
  assert.equal(gladys.fake.sceneEvents.length, 2, 'still planned: no new event');

  await onPoll(gladys, config, serving(3));
  assert.equal(gladys.fake.sceneEvents.length, 3, 'rescheduled: status event only');

  await onPoll(gladys, config, serving(1));
  assert.equal(gladys.fake.sceneEvents.length, 4, 'cleared: status event only');
});

test('event data only carries declared keys, as primitives', async () => {
  resetState();
  const gladys = createFakeGladys();
  await onPoll(gladys, config, serving(0));
  await onPoll(gladys, config, serving(2));
  for (const event of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === event.key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const [key, value] of Object.entries(event.data)) {
      assert.ok(declared.includes(key), `data.${key} is not declared`);
      assert.ok(value === null || typeof value !== 'object');
    }
    assert.equal(event.data.device, streetSide.deviceExternalId(gladys, config));
  }
});

test('an unconfigured poll does nothing', async () => {
  resetState();
  const gladys = createFakeGladys();
  await onPoll(gladys, normalizeConfig(), serving(2));
  assert.equal(gladys.fake.states.length, 0);
});

test('the poller reads at the refresh interval and ignores other devices', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  let reads = 0;
  const pollDevice = createPoller(async () => {
    reads += 1;
  });
  const device = { external_id: streetSide.deviceExternalId(gladys, config) };
  assert.equal(await pollDevice(gladys, { external_id: 'other' }, config), false);
  assert.equal(await pollDevice(gladys, device, config), true);
  for (let minute = 1; minute < 5; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await pollDevice(gladys, device, config), false);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await pollDevice(gladys, device, config), true);
  assert.equal(reads, 2);
});

test('the poller retries a failed read at the next poll', async () => {
  const gladys = createFakeGladys();
  let fail = true;
  const pollDevice = createPoller(async () => {
    if (fail) throw new Error('down');
  });
  const device = { external_id: streetSide.deviceExternalId(gladys, config) };
  await assert.rejects(pollDevice(gladys, device, config), /down/);
  fail = false;
  assert.equal(await pollDevice(gladys, device, config), true);
});

test('the next reads ask for the changes since the previous one and keep the last state', async () => {
  resetState();
  const gladys = createFakeGladys();
  const fromDates = [];
  const reply = (body, status = 200) => ({
    fetchImpl: async (url) => {
      fromDates.push(new URL(url).searchParams.get('fromDate'));
      return { ok: true, status, text: async () => body };
    },
  });
  const t0 = Date.UTC(2026, 11, 5, 12);
  await readStatus(gladys, config, { ...reply(answer([[42, 2]])), now: t0 });
  // Nothing changed since: the street side is absent, its state stays.
  const status = await readStatus(gladys, config, { ...reply('', 204), now: t0 + 300_000 });
  assert.equal(status.code, 2);
  assert.equal(status.moveCar, true);
  assert.deepEqual(fromDates, ['2026-11-28T12:00:00Z', '2026-12-05T11:45:00Z']);
  // Another street side starts over with the full window.
  await readStatus(gladys, normalizeConfig({ token: 'tok', cote_rue_id: 43 }), {
    ...reply('', 204),
    now: t0 + 600_000,
  });
  assert.equal(fromDates[2], '2026-11-28T12:10:00Z');
});

test('a widget or scene read within 5 minutes republishes the known state without a request', async () => {
  resetState();
  const gladys = createFakeGladys();
  let calls = 0;
  const reply = (body) => ({
    fetchImpl: async () => {
      calls += 1;
      return { ok: true, status: 200, text: async () => body };
    },
  });
  const t0 = Date.UTC(2026, 11, 5, 12);
  await readStatus(gladys, config, { ...reply(answer([[42, 2]])), now: t0 });
  const again = await readStatus(gladys, config, { ...reply(''), now: t0 + 60_000 });
  assert.equal(calls, 1);
  assert.equal(again.code, 2);
  // The poller forces its read: it is already paced by poll_frequency.
  await readStatus(
    gladys,
    config,
    { ...reply(answer([[42, 1]])), now: t0 + 61_000 },
    { force: true },
  );
  assert.equal(calls, 2);
  // After 5 minutes the surfaces read again.
  await readStatus(gladys, config, { ...reply(answer([[42, 1]])), now: t0 + 61_000 + 300_000 });
  assert.equal(calls, 3);
});

test('after a long outage the read never asks further back than 7 days', async () => {
  resetState();
  const gladys = createFakeGladys();
  const fromDates = [];
  const reply = {
    fetchImpl: async (url) => {
      fromDates.push(new URL(url).searchParams.get('fromDate'));
      return { ok: true, status: 204, text: async () => '' };
    },
  };
  const t0 = Date.UTC(2026, 11, 5, 12);
  await readStatus(gladys, config, { ...reply, now: t0 });
  await readStatus(gladys, config, { ...reply, now: t0 + 10 * 86_400_000 });
  assert.equal(fromDates[1], '2026-12-08T12:00:00Z');
});
