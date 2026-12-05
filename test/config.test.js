import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, isConfigured, normalizeConfig } from '../src/config.js';

test('normalizeConfig returns the defaults, unconfigured', () => {
  const config = normalizeConfig();
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
  assert.equal(isConfigured(config), false);
});

test('normalizeConfig coerces the form values', () => {
  const config = normalizeConfig({ token: ' abc ', cote_rue_id: '123', poll_frequency: '600' });
  assert.equal(config.token, 'abc');
  assert.equal(config.cote_rue_id, 123);
  assert.equal(config.poll_frequency, 600);
  assert.equal(isConfigured(config), true);
});

test('an invalid street side id counts as not configured', () => {
  assert.equal(normalizeConfig({ token: 't', cote_rue_id: 'abc' }).cote_rue_id, 0);
  assert.equal(normalizeConfig({ token: 't', cote_rue_id: -4 }).cote_rue_id, 0);
});

test('the refresh interval never goes below the 5 minutes the City allows', () => {
  assert.equal(normalizeConfig({ poll_frequency: 60 }).poll_frequency, 300);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 300);
});
