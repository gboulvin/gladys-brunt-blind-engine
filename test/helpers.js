// Fake Brunt cloud for the tests: no network.
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createBruntClient } from '../src/brunt.js';
import { setClient, configureClient } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';

export const config = normalizeConfig({ username: 'me@example.com', password: 'secret' });

export function jsonResponse(body, { status = 200, cookies = [] } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { getSetCookie: () => cookies },
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  };
}

/** A fake Brunt cloud with two blinds; `state` is editable by the tests. */
export function createFakeCloud() {
  const cloud = {
    calls: [],
    things: [
      { NAME: 'Living room', thingUri: '/thing/aaa' },
      { NAME: 'Bedroom', thingUri: '/thing/bbb' },
    ],
    state: {
      '/thing/aaa': { currentPosition: '100', requestPosition: '100', batteryLevel: '80' },
      '/thing/bbb': { currentPosition: '0', requestPosition: '0', batteryLevel: '50' },
    },
    fetch: async (url, init) => {
      const path = new URL(url).pathname;
      cloud.calls.push({ method: init.method, path, body: init.body, cookie: init.headers.Cookie });
      if (path === '/session') {
        return jsonResponse({}, { cookies: ['sid=abc; Path=/; HttpOnly'] });
      }
      if (path === '/thing') {
        return jsonResponse(cloud.things);
      }
      if (init.method === 'PUT') {
        return jsonResponse({});
      }
      return cloud.state[path]
        ? jsonResponse({ thing: cloud.state[path] })
        : jsonResponse({}, { status: 404 });
    },
  };
  return cloud;
}

/** Fake Gladys wired to a fake cloud, with the blinds discovered. */
export async function setup() {
  const cloud = createFakeCloud();
  setClient(createBruntClient({ fetchImpl: cloud.fetch }));
  configureClient(config);
  return { cloud, gladys: createFakeGladys() };
}
