import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBruntClient, parseThingState, BruntError } from '../src/brunt.js';
import { createFakeCloud, jsonResponse } from './helpers.js';

test('the client logs in once, then reuses the session cookie', async () => {
  const cloud = createFakeCloud();
  const client = createBruntClient({ fetchImpl: cloud.fetch });
  client.configure({ username: 'me@example.com', password: 'pw' });
  const things = await client.listThings();
  await client.getThingState('/thing/aaa');
  assert.deepEqual(things, [
    { name: 'Living room', uri: '/thing/aaa' },
    { name: 'Bedroom', uri: '/thing/bbb' },
  ]);
  assert.equal(cloud.calls.filter((c) => c.path === '/session').length, 1);
  assert.equal(cloud.calls.at(-1).cookie, 'sid=abc');
  assert.deepEqual(JSON.parse(cloud.calls[0].body), { ID: 'me@example.com', PASS: 'pw' });
});

test('setPosition sends the requested position as a string', async () => {
  const cloud = createFakeCloud();
  const client = createBruntClient({ fetchImpl: cloud.fetch });
  client.configure({ username: 'a', password: 'b' });
  await client.setPosition('/thing/aaa', 42.4);
  const call = cloud.calls.at(-1);
  assert.equal(call.method, 'PUT');
  assert.equal(call.path, '/thing/aaa/position');
  assert.deepEqual(JSON.parse(call.body), { requestPosition: '42' });
});

test('an expired session triggers one transparent re-login', async () => {
  const cloud = createFakeCloud();
  let expired = true;
  const client = createBruntClient({
    fetchImpl: async (url, init) => {
      if (new URL(url).pathname === '/thing' && expired) {
        expired = false;
        return jsonResponse({}, { status: 401 });
      }
      return cloud.fetch(url, init);
    },
  });
  client.configure({ username: 'a', password: 'b' });
  assert.equal((await client.listThings()).length, 2);
  assert.equal(cloud.calls.filter((c) => c.path === '/session').length, 2);
});

test('a refused login and a missing account are explicit errors', async () => {
  const client = createBruntClient({ fetchImpl: async () => jsonResponse({}, { status: 401 }) });
  await assert.rejects(client.login(), BruntError);
  client.configure({ username: 'a', password: 'wrong' });
  await assert.rejects(client.listThings(), (err) => err.status === 401);
});

test('a network failure never leaks the credentials', async () => {
  const client = createBruntClient({
    fetchImpl: async () => {
      throw new Error('offline');
    },
  });
  client.configure({ username: 'a', password: 'topsecret' });
  await assert.rejects(client.listThings(), (err) => !err.message.includes('topsecret'));
});

test('parseThingState normalizes strings, clamps and detects movement', () => {
  assert.deepEqual(
    parseThingState({ currentPosition: '40', requestPosition: '100', batteryLevel: '150' }),
    { position: 40, target: 100, battery: 100, moving: true },
  );
  assert.deepEqual(parseThingState({}), {
    position: null,
    target: null,
    battery: null,
    moving: false,
  });
  assert.equal(parseThingState({ currentPosition: 5, requestPosition: 5 }).moving, false);
});
