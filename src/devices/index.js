// Device registry. Each device type lives in its own file and exposes
// `key`, `deviceExternalId(gladys, config)`, `buildDevice(gladys, config)`
// and optionally `sceneTriggers`.

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { streetSide, onPoll as pollStreetSide } from './streetSide.js';

export const DEVICE_BLUEPRINTS = [streetSide];

// Every scene trigger key the devices fire: each must be declared in the manifest.
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

/** The discovery payload: nothing until the street side id is configured. */
export function buildDiscoveredDevices(gladys, config) {
  return config.cote_rue_id > 0
    ? DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config))
    : [];
}

export function isOurDevice(gladys, device, config) {
  return (
    config.cote_rue_id > 0 && streetSide.deviceExternalId(gladys, config) === device.external_id
  );
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher at the refresh interval the user chose
 * (`poll_frequency`, seconds): Gladys polls once a minute, slower intervals
 * skip polls. Resolves `true` when read, `false` when skipped; a read that
 * throws is retried at the next poll.
 */
export function createPoller(poll = pollStreetSide) {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config, fetchOptions) {
    if (!isOurDevice(gladys, device, config)) {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await poll(gladys, config, fetchOptions);
    lastReads.set(device.external_id, now);
    return true;
  };
}
