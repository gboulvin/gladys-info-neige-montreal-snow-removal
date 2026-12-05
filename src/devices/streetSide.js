// -----------------------------------------------------------------------------
// Device type: STREET SIDE (one per configuration).
//
// Two read-only features: "move the car" (0/1) and the snow removal status
// code. Gladys polls the device; each poll reads the City's service, publishes
// the states and fires the scene triggers on a TRANSITION only.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { isConfigured, MIN_POLL_FREQUENCY } from '../config.js';
import { fetchStreetStatus, mustMoveCar, statusLabel, WINDOW_DAYS } from '../planifneige.js';

const DEVICE_TYPE = 'street-side';
const FEATURE = { MOVE_CAR: 'move-car', STATUS: 'status-code' };

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const MOVE_CAR_TRIGGER = 'move_car_required';
export const STATUS_CHANGED_TRIGGER = 'snow_removal_status_changed';

const logger = createLogger({ name: DEVICE_TYPE });

// What the last poll saw, to detect transitions; and the last status read by
// any surface, for the widget. Not persisted: the first read after a start
// fires nothing, to avoid duplicate alerts.
let previous;
let latest = null;
// The last known planning of the street side and when it was read: the API
// only returns the street sides changed since `fromDate`, so the next read
// asks for the changes since then and keeps this one when ours is absent.
let known = null;

// Margin taken before the previous read, for an update stamped a little
// before it was visible.
export const READ_OVERLAP_MS = 15 * 60_000;

export function resetState() {
  previous = undefined;
  latest = null;
  known = null;
}

export function lastStatus() {
  return latest;
}

export const streetSide = {
  key: DEVICE_TYPE,
  sceneTriggers: [MOVE_CAR_TRIGGER, STATUS_CHANGED_TRIGGER],

  // The id of the platform is the street side id: never a label.
  ids(gladys, config) {
    return gladys.externalIds(DEVICE_TYPE, String(config.cote_rue_id));
  },

  deviceExternalId(gladys, config) {
    return this.ids(gladys, config).device;
  },

  buildDevice(gladys, config) {
    const ids = this.ids(gladys, config);
    return {
      name: `Info-Neige ${config.cote_rue_id}`,
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Move the car',
          external_id: ids.feature(FEATURE.MOVE_CAR),
          category: DEVICE_FEATURE_CATEGORIES.SIGNAL,
          type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
          min: 0,
          max: 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Snow removal status',
          external_id: ids.feature(FEATURE.STATUS),
          category: DEVICE_FEATURE_CATEGORIES.UNKNOWN,
          type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
          min: 0,
          max: 10,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  featureIds(gladys, config) {
    const ids = this.ids(gladys, config);
    return { moveCar: ids.feature(FEATURE.MOVE_CAR), status: ids.feature(FEATURE.STATUS) };
  },
};

/**
 * Read the service and publish the states. Throws when the service fails.
 * Never fires a scene event: a scene action must not trigger scenes.
 *
 * The City allows one read per key every 5 minutes: unless `force` is set (the
 * poller, already paced by `poll_frequency`), a read asked sooner than that by
 * the widget or a scene republishes the last known state without any request.
 */
export async function readStatus(gladys, config, fetchOptions, { force = false } = {}) {
  const coteRueId = config.cote_rue_id;
  const readAt = fetchOptions?.now ?? Date.now();
  const same = known?.coteRueId === coteRueId;
  const fresh = same && readAt - known.readAt < MIN_POLL_FREQUENCY * 1000;
  if (!force && fresh) {
    return publish(gladys, config);
  }
  // Never ask further back than the full window, after a long outage.
  const since = same
    ? Math.max(known.readAt - READ_OVERLAP_MS, readAt - WINDOW_DAYS * 86_400_000)
    : undefined;
  const result = await fetchStreetStatus({ token: config.token, coteRueId, since }, fetchOptions);
  known = result.found || !same ? { ...result, coteRueId, readAt } : { ...known, readAt };
  return publish(gladys, config);
}

async function publish(gladys, config) {
  const { code, updatedAt, startsAt } = known;
  const moveCar = mustMoveCar(code, startsAt);
  latest = { code, moveCar, updatedAt, label: statusLabel(code) };
  const ids = streetSide.featureIds(gladys, config);
  await gladys.publishState(ids.moveCar, moveCar ? 1 : 0);
  // "No operation" has no code: 1 (cleared) would lie, so nothing is published.
  if (code !== null) {
    await gladys.publishState(ids.status, code);
  }
  return latest;
}

/** Periodic read: publish, then fire the triggers on a transition. */
export async function onPoll(gladys, config, fetchOptions) {
  if (!isConfigured(config)) {
    return;
  }
  const status = await readStatus(gladys, config, fetchOptions, { force: true });
  const before = previous;
  previous = { code: status.code, moveCar: status.moveCar };
  if (before === undefined) {
    return;
  }
  const device = streetSide.deviceExternalId(gladys, config);
  const data = {
    device,
    status_code: status.code ?? -1,
    status: status.label.en,
    status_fr: status.label.fr,
    updated_at: status.updatedAt,
  };
  if (before.code !== status.code) {
    logger.info(`Status changed: ${before.code} -> ${status.code}`);
    await gladys.publishSceneEvent(STATUS_CHANGED_TRIGGER, data);
  }
  if (!before.moveCar && status.moveCar) {
    await gladys.publishSceneEvent(MOVE_CAR_TRIGGER, data);
  }
}
