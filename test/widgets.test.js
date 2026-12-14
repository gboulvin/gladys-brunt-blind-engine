import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { buildDiscoveredDevices, refreshAll, setClient } from '../src/devices/index.js';
import { createBruntClient } from '../src/brunt.js';
import { BLINDS_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { config, createFakeCloud, setup } from './helpers.js';

const widget = WIDGETS[BLINDS_STATUS_WIDGET];
const get = (gladys) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('without an account the widget asks for it, and stays valid', async () => {
  const { gladys } = await setup();
  setClient(createBruntClient({ fetchImpl: createFakeCloud().fetch }));
  const content = await get(gladys);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the widget lists every blind with position and battery', async () => {
  const { gladys, cloud } = await setup();
  await buildDiscoveredDevices(gladys);
  cloud.state['/thing/bbb'].batteryLevel = '10';
  await refreshAll(gladys);
  const content = await get(gladys);
  assert.deepEqual(validateWidgetContent(content), []);
  const [status, button] = content.components;
  assert.deepEqual(
    status.items.map((i) => [i.label, i.value]),
    [
      ['Living room', '100% · 80%'],
      ['Bedroom', '0% · 10%'],
    ],
  );
  assert.equal(status.items[1].color, 'warning');
  assert.equal(button.type, 'button');
});

test('the refresh button re-reads the blinds and answers with a toast', async () => {
  const { gladys, cloud } = await setup();
  await buildDiscoveredDevices(gladys);
  const toast = await widget.action(gladys, { actionKey: 'refresh', params: {}, config });
  assert.ok(toast.en && toast.fr && toast.de && toast.es);
  assert.ok(cloud.calls.some((c) => c.path === '/thing/aaa'));
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }));
});

test('refreshWidgets nudges the core', async () => {
  const { gladys } = await setup();
  refreshWidgets(gladys);
});
