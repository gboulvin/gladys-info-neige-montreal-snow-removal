// -----------------------------------------------------------------------------
// Entry point: SDK wiring only. Handlers are registered BEFORE connect().
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from './src/config.js';
import { MSG } from './src/i18n.js';
import { buildDiscoveredDevices, createPoller } from './src/devices/index.js';
import { readStatus } from './src/devices/streetSide.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

const publishDevices = () =>
  gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await publishDevices();
});

// Gladys polls the device once a minute; the poller applies the user interval.
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  try {
    await pollDevice(gladys, device, config);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Poll failed', err.message);
    await gladys.setConnectionStatus(false, MSG.failed(err.message)).catch(() => {});
    throw err;
  }
});

// Configuration screen button: check the token and the street side id.
gladys.onAction('test_connection', async () => {
  if (!isConfigured(config)) {
    return MSG.notConfigured;
  }
  try {
    const status = await readStatus(gladys, config);
    return MSG.connectionOk(status.label);
  } catch (err) {
    return MSG.failed(err.message);
  }
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, () => handler(gladys, { config }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await publishDevices();
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await publishDevices();
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(
      isConfigured(config),
      isConfigured(config) ? undefined : MSG.notConfigured,
    );
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, prüfen Sie die Logs der Integration.',
        es: 'La inicialización ha fallado, revise los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Info-Neige Montréal integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
