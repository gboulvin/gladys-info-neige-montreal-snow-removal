// Dashboard widget: the snow removal status of the configured street side.

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { MSG } from './i18n.js';
import { readStatus, lastStatus, streetSide } from './devices/streetSide.js';

const logger = createLogger({ name: 'widgets' });

export const STREET_STATUS_WIDGET = 'street_status';
const ACTIONS = { REFRESH: 'refresh' };

const text = (en, fr, de, es) => ({ en, fr, de, es });

export const WIDGETS = {
  [STREET_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${STREET_STATUS_WIDGET}`);
      if (!isConfigured(config)) {
        return { ttl_seconds: 60, components: [{ type: 'text', text: MSG.notConfigured }] };
      }
      const ids = streetSide.featureIds(gladys, config);
      const status = lastStatus();
      const components = [
        // Live tiles, following the published states.
        {
          type: 'value',
          label: text('Move the car', 'Déplacer la voiture', 'Auto umstellen', 'Mover el coche'),
          icon: 'truck',
          device_feature: ids.moveCar,
        },
        {
          type: 'status',
          items: [
            {
              label: text('Status', 'État', 'Status', 'Estado'),
              icon: 'cloud-snow',
              value: status ? status.label : text('Unknown', 'Inconnu', 'Unbekannt', 'Desconocido'),
              color: !status
                ? WIDGET_COLORS.NEUTRAL
                : status.moveCar
                  ? WIDGET_COLORS.DANGER
                  : WIDGET_COLORS.SUCCESS,
            },
            ...(status?.updatedAt
              ? [
                  {
                    label: text('Updated', 'Mis à jour', 'Aktualisiert', 'Actualizado'),
                    icon: 'clock',
                    value: status.updatedAt.slice(0, 16).replace('T', ' '),
                    color: WIDGET_COLORS.NEUTRAL,
                  },
                ]
              : []),
          ],
        },
        {
          type: 'button',
          label: text('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
          icon: 'refresh-cw',
          style: 'secondary',
          action: { key: ACTIONS.REFRESH },
        },
      ];
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config, fetchOptions }) {
      logger.info(`onWidgetAction <- ${STREET_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      if (!isConfigured(config)) {
        throw new Error(MSG.notConfigured.en);
      }
      const status = await readStatus(gladys, config, fetchOptions);
      return MSG.refreshed(status.label);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
