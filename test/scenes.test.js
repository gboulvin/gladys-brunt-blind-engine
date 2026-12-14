import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { config, setup } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declared = (key) => manifest.scene_actions.find((a) => a.key === key);

test('set_blind_position moves the blind and returns the declared outputs', async () => {
  const { gladys, cloud } = await setup();
  const [device] = await buildDiscoveredDevices(gladys);
  const outputs = await SCENE_ACTIONS.set_blind_position(gladys, {
    fields: { device: device.external_id, position: 70 },
    config,
  });
  assert.deepEqual(outputs, { position: 70 });
  assert.deepEqual(JSON.parse(cloud.calls.at(-1).body), { requestPosition: '70' });
  for (const key of Object.keys(outputs)) {
    assert.ok(declared('set_blind_position').outputs.some((o) => o.key === key));
  }
});

test('set_blind_position fails on an unknown blind', async () => {
  const { gladys } = await setup();
  await assert.rejects(
    SCENE_ACTIONS.set_blind_position(gladys, { fields: { device: 'x', position: 1 }, config }),
  );
});

test('refresh_blinds reads every blind and publishes their states', async () => {
  const { gladys } = await setup();
  await buildDiscoveredDevices(gladys);
  const outputs = await SCENE_ACTIONS.refresh_blinds(gladys, { fields: {}, config });
  assert.deepEqual(outputs, { refreshed: 2 });
  assert.ok(declared('refresh_blinds').outputs.some((o) => o.key === 'refreshed'));
  assert.equal(gladys.fake.states.length, 4);
});

test('the trigger payloads only carry keys the manifest declares', async () => {
  const { gladys, cloud } = await setup();
  await buildDiscoveredDevices(gladys);
  const { refreshAll } = await import('../src/devices/index.js');
  await refreshAll(gladys);
  cloud.state['/thing/aaa'].currentPosition = '10';
  cloud.state['/thing/aaa'].batteryLevel = '5';
  await refreshAll(gladys);
  assert.equal(gladys.fake.sceneEvents.length, 2);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const keys = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const [name, value] of Object.entries(data)) {
      assert.ok(keys.includes(name), `${key}.${name} is not declared`);
      assert.ok(value === null || typeof value !== 'object');
    }
  }
});
