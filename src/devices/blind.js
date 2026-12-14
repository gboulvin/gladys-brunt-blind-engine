// -----------------------------------------------------------------------------
// Device type: BRUNT BLIND ENGINE (one per thing of the Brunt account).
// Features: position (0 closed - 100 open, controllable), open/close/stop
// state (controllable) and battery level (read-only).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'blind';

export const FEATURE = { POSITION: 'position', STATE: 'state', BATTERY: 'battery' };

// Values of the curtain `state` feature (Gladys window covering state).
export const COVER_STATE = { OPEN: 1, STOP: 0, CLOSE: -1 };

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const BATTERY_LOW_TRIGGER = 'battery_low';
export const BLIND_MOVED_TRIGGER = 'blind_moved';

// Battery percentage under which `battery_low` fires.
export const LOW_BATTERY_THRESHOLD = 20;

/** The platform id of a thing: the last segment of its URI (stable, short). */
export function platformIdOf(thingUri) {
  return String(thingUri).split('/').filter(Boolean).pop() ?? String(thingUri);
}

export function deviceExternalId(gladys, thingUri) {
  return gladys.externalIds(DEVICE_TYPE, platformIdOf(thingUri)).device;
}

export function buildDevice(gladys, thing) {
  const ids = gladys.externalIds(DEVICE_TYPE, platformIdOf(thing.uri));
  return {
    name: thing.name,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Position',
        external_id: ids.feature(FEATURE.POSITION),
        category: DEVICE_FEATURE_CATEGORIES.CURTAIN,
        type: DEVICE_FEATURE_TYPES.CURTAIN.POSITION,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
      {
        name: 'Open / close',
        external_id: ids.feature(FEATURE.STATE),
        category: DEVICE_FEATURE_CATEGORIES.CURTAIN,
        type: DEVICE_FEATURE_TYPES.CURTAIN.STATE,
        min: COVER_STATE.CLOSE,
        max: COVER_STATE.OPEN,
        read_only: false,
        has_feedback: false,
        keep_history: false,
      },
      {
        name: 'Battery',
        external_id: ids.feature(FEATURE.BATTERY),
        category: DEVICE_FEATURE_CATEGORIES.BATTERY,
        type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
    ],
  };
}

/** The `publishState` entries of a parsed thing state (nulls are skipped). */
export function stateEntries(gladys, thingUri, parsed) {
  const ids = gladys.externalIds(DEVICE_TYPE, platformIdOf(thingUri));
  const entries = [];
  if (parsed.position !== null) {
    entries.push({
      device_feature_external_id: ids.feature(FEATURE.POSITION),
      state: parsed.position,
    });
  }
  if (parsed.battery !== null) {
    entries.push({
      device_feature_external_id: ids.feature(FEATURE.BATTERY),
      state: parsed.battery,
    });
  }
  return entries;
}
