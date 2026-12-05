// Configuration filled in by the user from the manifest `config_schema`.
// Defaults MUST stay consistent with the manifest `default` values.

// The City allows one read of the API every 5 minutes per key.
export const MIN_POLL_FREQUENCY = 300;

export const DEFAULT_CONFIG = {
  // Seconds between two reads of the service (Gladys polls once a minute at
  // most: slower intervals skip polls, see createPoller).
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults, and force the types (a form can
 * send strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const coteRueId = Number(raw.cote_rue_id);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    token: typeof raw.token === 'string' ? raw.token.trim() : '',
    cote_rue_id: Number.isInteger(coteRueId) && coteRueId > 0 ? coteRueId : 0,
    poll_frequency: Math.max(
      MIN_POLL_FREQUENCY,
      Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency) || DEFAULT_CONFIG.poll_frequency,
    ),
  };
}

export function isConfigured(config) {
  return config.token !== '' && config.cote_rue_id > 0;
}
