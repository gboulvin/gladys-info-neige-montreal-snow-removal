import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { resetState } from '../src/devices/streetSide.js';
import { STREET_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { answer } from './answer.js';

const gladys = createFakeGladys();
const config = normalizeConfig({ token: 'tok', cote_rue_id: 42 });
const widget = WIDGETS[STREET_STATUS_WIDGET];
const get = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });
const realFetch = globalThis.fetch;

test('the content is valid, before and after a read', async (t) => {
  resetState();
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  assert.deepEqual(validateWidgetContent(await get()), []);
  globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => answer([[42, 2]]) });
  const message = await widget.action(gladys, { actionKey: 'refresh', params: {}, config });
  assert.ok(message.en.length <= 200);
  const content = await get();
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'danger');
});

test('the live tile references a published feature', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await get()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('an unconfigured widget says what to do', async () => {
  const content = await get(normalizeConfig());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
  await assert.rejects(
    widget.action(gladys, { actionKey: 'refresh', params: {}, config: normalizeConfig() }),
    /token/,
  );
});

test('an unknown widget action fails', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', params: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
