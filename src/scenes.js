// Scene actions (manifest `scene_actions`). Triggers need no handler: the
// poll fires them (src/devices/streetSide.js).
//
// A scene action never fires a scene event itself (a scene bound to it would
// loop): it reads, publishes the states and returns its outputs.

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { MSG } from './i18n.js';
import { readStatus } from './devices/streetSide.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_status(gladys, { config, fetchOptions }) {
    logger.info('Scene action refresh_status');
    if (!isConfigured(config)) {
      throw new Error(MSG.notConfigured.en);
    }
    const status = await readStatus(gladys, config, fetchOptions);
    return {
      move_car: status.moveCar,
      status_code: status.code ?? -1,
      status: status.label.en,
    };
  },
};
