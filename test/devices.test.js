import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import {
  buildDiscoveredDevices,
  createPoller,
  moveBlind,
  refreshAll,
  setDeviceValue,
} from '../src/devices/index.js';
import { COVER_STATE } from '../src/devices/blind.js';
import { config, setup } from './helpers.js';

test('Gladys accepts the discovery payload, one device per blind', async () => {
  const { gladys } = await setup();
  await gladys.publishDiscoveredDevices(await buildDiscoveredDevices(gladys));
  assert.deepEqual(
    gladys.fake.discoveredDevices.map((d) => d.name),
    ['Living room', 'Bedroom'],
  );
});

test('every feature carries the columns Gladys needs to create it', async () => {
  const { gladys } = await setup();
  for (const device of await buildDiscoveredDevices(gladys)) {
    assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean');
      assert.equal(typeof feature.has_feedback, 'boolean');
    }
  }
});

test('without credentials nothing is discovered and the cloud is not called', async () => {
  const { gladys, cloud } = await setup();
  const { setClient } = await import('../src/devices/index.js');
  const { createBruntClient } = await import('../src/brunt.js');
  setClient(createBruntClient({ fetchImpl: cloud.fetch }));
  assert.deepEqual(await buildDiscoveredDevices(gladys), []);
  assert.equal(cloud.calls.length, 0);
});

test('a poll publishes position and battery, and skips repeated values', async () => {
  const { gladys } = await setup();
  const [device] = await buildDiscoveredDevices(gladys);
  const pollDevice = createPoller();
  assert.equal(await pollDevice(gladys, device, config), true);
  const id = device.external_id;
  assert.equal(gladys.fake.lastState(`${id}:position`), 100);
  assert.equal(gladys.fake.lastState(`${id}:battery`), 80);
  // Not due yet at the 300 s interval.
  assert.equal(await pollDevice(gladys, device, config), false);
});

test('a poll for an unknown device is ignored', async () => {
  const { gladys } = await setup();
  assert.equal(await createPoller()(gladys, { external_id: 'nope' }, config), false);
});

test('blind_moved fires on an external move, not on the first read nor on our own command', async () => {
  const { gladys, cloud } = await setup();
  const [device] = await buildDiscoveredDevices(gladys);
  await refreshAll(gladys);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read: no event');

  cloud.state['/thing/aaa'].currentPosition = '30';
  await refreshAll(gladys);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, 'blind_moved');
  assert.deepEqual(event.data, {
    device: device.external_id,
    name: 'Living room',
    direction: 'closing',
    position: 30,
    previous_position: 100,
  });

  await moveBlind(gladys, device.external_id, 60);
  cloud.state['/thing/aaa'].currentPosition = '60';
  await refreshAll(gladys);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'our own command fires nothing');
});

test('battery_low fires once when the level crosses the threshold', async () => {
  const { gladys, cloud } = await setup();
  await buildDiscoveredDevices(gladys);
  await refreshAll(gladys);
  cloud.state['/thing/bbb'].batteryLevel = '15';
  await refreshAll(gladys);
  await refreshAll(gladys);
  const lows = gladys.fake.sceneEvents.filter((e) => e.key === 'battery_low');
  assert.equal(lows.length, 1);
  assert.equal(lows[0].data.battery, 15);
  assert.equal(lows[0].data.name, 'Bedroom');
});

test('setting the position, opening and closing go through the cloud', async () => {
  const { gladys, cloud } = await setup();
  const [device] = await buildDiscoveredDevices(gladys);
  const feature = (key) => ({ external_id: `${device.external_id}:${key}` });
  await setDeviceValue(gladys, { device, feature: feature('position'), value: 35 });
  await setDeviceValue(gladys, { device, feature: feature('state'), value: COVER_STATE.CLOSE });
  await setDeviceValue(gladys, { device, feature: feature('state'), value: COVER_STATE.OPEN });
  const puts = cloud.calls.filter((c) => c.method === 'PUT').map((c) => JSON.parse(c.body));
  assert.deepEqual(puts, [
    { requestPosition: '35' },
    { requestPosition: '0' },
    { requestPosition: '100' },
  ]);
  assert.equal(gladys.fake.lastState(`${device.external_id}:position`), 100);
});

test('stop keeps the blind where it is', async () => {
  const { gladys, cloud } = await setup();
  const [device] = await buildDiscoveredDevices(gladys);
  cloud.state['/thing/aaa'].currentPosition = '55';
  await setDeviceValue(gladys, {
    device,
    feature: { external_id: `${device.external_id}:state` },
    value: COVER_STATE.STOP,
  });
  assert.deepEqual(JSON.parse(cloud.calls.at(-1).body), { requestPosition: '55' });
});

test('a command on an unknown blind or a read-only feature is refused', async () => {
  const { gladys } = await setup();
  const [device] = await buildDiscoveredDevices(gladys);
  await assert.rejects(
    setDeviceValue(gladys, {
      device: { external_id: 'x' },
      feature: { external_id: 'x:position' },
      value: 1,
    }),
  );
  await assert.rejects(
    setDeviceValue(gladys, {
      device,
      feature: { external_id: `${device.external_id}:battery` },
      value: 1,
    }),
  );
});
