import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { resetState } from '../src/devices/streetSide.js';
import { answer } from './answer.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ token: 'tok', cote_rue_id: 42 });
const realFetch = globalThis.fetch;

test('refresh_status returns the declared outputs and fires no scene event', async (t) => {
  resetState();
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => answer([[42, 2]]) });
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_status(gladys, { config });
  assert.deepEqual(outputs, { move_car: true, status_code: 2, status: 'Scheduled' });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
  for (const key of Object.keys(outputs)) assert.ok(declared.includes(key));
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('refresh_status fails when not configured or when the service fails', async (t) => {
  resetState();
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  const gladys = createFakeGladys();
  await assert.rejects(
    SCENE_ACTIONS.refresh_status(gladys, { config: normalizeConfig() }),
    /token/,
  );
  globalThis.fetch = async () => ({ ok: false, status: 503, text: async () => '' });
  await assert.rejects(SCENE_ACTIONS.refresh_status(gladys, { config }), /HTTP 503/);
});
