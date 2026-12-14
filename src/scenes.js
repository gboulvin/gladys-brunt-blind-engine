// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Each is declared
// in the manifest `scene_actions` field and handled here, keyed by that `key`.
// Scene TRIGGERS (`battery_low`, `blind_moved`) are fired by src/devices/index.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { moveBlind, refreshAll } from './devices/index.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Move a blind to a position: 0 closed, 100 open.
  async set_blind_position(gladys, { fields }) {
    logger.info(`Scene action set_blind_position <- ${fields.device}`);
    const position = await moveBlind(gladys, fields.device, fields.position);
    return { position };
  },

  // Re-read every blind from the Brunt cloud.
  async refresh_blinds(gladys) {
    logger.info('Scene action refresh_blinds');
    return { refreshed: await refreshAll(gladys) };
  },
};
