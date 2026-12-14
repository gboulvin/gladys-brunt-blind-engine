// -----------------------------------------------------------------------------
// Blind registry and Brunt cloud logic.
//
// The devices are not static: one Gladys device per blind engine of the Brunt
// account, found by asking the cloud. This module keeps the client, a cache
// of the last known readings (for the widget and the scene triggers) and the
// operations the SDK handlers of index.js, src/scenes.js and src/widgets.js
// share.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES, createLogger } from '@gladysassistant/integration-sdk';
import { createBruntClient, parseThingState } from '../brunt.js';
import {
  BATTERY_LOW_TRIGGER,
  BLIND_MOVED_TRIGGER,
  COVER_STATE,
  DEVICE_TYPE,
  FEATURE,
  LOW_BATTERY_THRESHOLD,
  buildDevice,
  deviceExternalId,
  platformIdOf,
  stateEntries,
} from './blind.js';

const logger = createLogger({ name: DEVICE_TYPE });

// Every scene trigger key the code fires: each one must be declared in the
// manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = [BATTERY_LOW_TRIGGER, BLIND_MOVED_TRIGGER];

let client = createBruntClient();

// external_id -> { externalId, name, uri, reading, lowBattery }
const blinds = new Map();

/** Replace the Brunt client (tests inject a fake one). */
export function setClient(newClient) {
  client = newClient;
  blinds.clear();
}

/** Apply the user's credentials to the client. */
export function configureClient(config) {
  client.configure({ username: config.username, password: config.password });
}

export function isConfigured() {
  return client.isConfigured();
}

/** Snapshot of the known blinds, for the dashboard widget. */
export function listBlinds() {
  return [...blinds.values()].map(({ externalId, name, uri, reading }) => ({
    externalId,
    name,
    uri,
    ...reading,
  }));
}

async function fire(gladys, key, data) {
  try {
    await gladys.publishSceneEvent(key, data);
  } catch (err) {
    logger.warn(`Scene event ${key} not delivered: ${err.message}`);
  }
}

// Publish the new reading and fire the triggers for what changed. The first
// reading of a blind only fills the cache: no event for a state we never saw.
async function applyReading(gladys, blind, reading) {
  const previous = blind.reading;
  blind.reading = reading;
  await gladys.publishChangedStates(stateEntries(gladys, blind.uri, reading));
  if (!previous) {
    blind.lowBattery = reading.battery !== null && reading.battery < LOW_BATTERY_THRESHOLD;
    return;
  }
  if (
    reading.position !== null &&
    previous.position !== null &&
    reading.position !== previous.position
  ) {
    await fire(gladys, BLIND_MOVED_TRIGGER, {
      device: blind.externalId,
      name: blind.name,
      direction: reading.position > previous.position ? 'opening' : 'closing',
      position: reading.position,
      previous_position: previous.position,
    });
  }
  if (reading.battery !== null) {
    const low = reading.battery < LOW_BATTERY_THRESHOLD;
    if (low && !blind.lowBattery) {
      await fire(gladys, BATTERY_LOW_TRIGGER, {
        device: blind.externalId,
        name: blind.name,
        battery: reading.battery,
      });
    }
    blind.lowBattery = low;
  }
}

async function readBlind(gladys, blind) {
  const reading = parseThingState(await client.getThingState(blind.uri));
  await applyReading(gladys, blind, reading);
  return reading;
}

/**
 * Discovery payload: one device per blind engine of the account. Resolves an
 * empty list while the credentials are missing; a cloud error is thrown.
 */
export async function buildDiscoveredDevices(gladys) {
  if (!client.isConfigured()) {
    return [];
  }
  const things = await client.listThings();
  const devices = [];
  for (const thing of things) {
    const externalId = deviceExternalId(gladys, thing.uri);
    const known = blinds.get(externalId);
    blinds.set(externalId, { ...known, externalId, name: thing.name, uri: thing.uri });
    devices.push(buildDevice(gladys, thing));
  }
  return devices;
}

/** Re-read every known blind. Resolves the number of blinds read. */
export async function refreshAll(gladys) {
  let count = 0;
  for (const blind of blinds.values()) {
    try {
      await readBlind(gladys, blind);
      count += 1;
    } catch (err) {
      logger.warn(`Reading ${blind.externalId} failed: ${err.message}`);
    }
  }
  return count;
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher: read the polled blind at the refresh
 * interval the user chose (`poll_frequency`, seconds). Gladys polls once a
 * minute at most; the slower interval is applied by skipping polls.
 * Resolves `true` when the blind was read, `false` when skipped.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const blind = blinds.get(device.external_id);
    if (!blind) {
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
    await readBlind(gladys, blind);
    lastReads.set(device.external_id, now);
    return true;
  };
}

/**
 * Move a blind to a position (0 closed - 100 open) and publish it as the new
 * target. The cache follows, so our own command never fires `blind_moved`.
 */
export async function moveBlind(gladys, externalId, position) {
  const blind = blinds.get(externalId);
  if (!blind) {
    throw new Error(`Unknown blind ${externalId}`);
  }
  const target = Math.max(0, Math.min(100, Math.round(Number(position))));
  if (!Number.isFinite(target)) {
    throw new Error('Invalid position');
  }
  await client.setPosition(blind.uri, target);
  if (blind.reading) {
    blind.reading = { ...blind.reading, position: target, target };
  }
  const ids = gladys.externalIds(DEVICE_TYPE, platformIdOf(blind.uri));
  await gladys.publishState(ids.feature(FEATURE.POSITION), target);
  return target;
}

/** Handler of onSetValue: the user acts on a feature of a blind. */
export async function setDeviceValue(gladys, { device, feature, value }) {
  const blind = blinds.get(device.external_id);
  if (!blind) {
    throw new Error(`No blind for ${device.external_id}`);
  }
  if (feature.external_id.endsWith(`:${FEATURE.POSITION}`)) {
    await moveBlind(gladys, blind.externalId, value);
  } else if (feature.external_id.endsWith(`:${FEATURE.STATE}`)) {
    if (value === COVER_STATE.OPEN) {
      await moveBlind(gladys, blind.externalId, 100);
    } else if (value === COVER_STATE.CLOSE) {
      await moveBlind(gladys, blind.externalId, 0);
    } else {
      // STOP: ask the blind to stay where it is now.
      const reading = await readBlind(gladys, blind);
      await moveBlind(gladys, blind.externalId, reading.position ?? 0);
    }
  } else {
    throw new Error(`Feature ${feature.external_id} is read-only`);
  }
}
