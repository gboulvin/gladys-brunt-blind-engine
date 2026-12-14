// -----------------------------------------------------------------------------
// Client of the Brunt cloud (the API behind the Brunt app and Sky), the same
// unofficial API the Home Assistant `brunt` integration uses:
//   POST /session            {ID, PASS}   -> session cookie
//   GET  /thing                           -> [{ NAME, thingUri }]
//   GET  <thingUri>                       -> state of one blind engine
//   PUT  <thingUri>/position {requestPosition} -> move the blind
// There is no local API: everything goes through the cloud.
//
// `fetch` is injected so the tests never touch the network. The credentials
// stay in memory and are never logged.
// -----------------------------------------------------------------------------

export const BRUNT_BASE_URL = 'https://sky.brunt.co';

export class BruntError extends Error {
  constructor(message, { status } = {}) {
    super(message);
    this.name = 'BruntError';
    this.status = status;
  }
}

export function createBruntClient({ fetchImpl = globalThis.fetch, baseUrl = BRUNT_BASE_URL } = {}) {
  let credentials = null;
  let cookie = '';

  async function request(method, path, body) {
    let response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(cookie ? { Cookie: cookie } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
      });
    } catch (err) {
      throw new BruntError(`Brunt cloud unreachable: ${err.message}`);
    }
    return response;
  }

  async function login() {
    if (!credentials?.username || !credentials?.password) {
      throw new BruntError('Brunt credentials are not configured');
    }
    const response = await request('POST', '/session', {
      ID: credentials.username,
      PASS: credentials.password,
    });
    if (!response.ok) {
      throw new BruntError(`Brunt login refused (HTTP ${response.status})`, {
        status: response.status,
      });
    }
    // Keep only the "name=value" part of each cookie.
    const cookies = response.headers.getSetCookie?.() ?? [];
    cookie = cookies.map((entry) => entry.split(';')[0]).join('; ');
  }

  // One transparent re-login when the session expired.
  async function authed(method, path, body) {
    if (!cookie) {
      await login();
    }
    let response = await request(method, path, body);
    if (response.status === 401 || response.status === 403) {
      await login();
      response = await request(method, path, body);
    }
    if (!response.ok) {
      throw new BruntError(`Brunt request failed (HTTP ${response.status})`, {
        status: response.status,
      });
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }

  return {
    /** Set (or change) the account; forgets the current session. */
    configure({ username, password }) {
      if (credentials?.username !== username || credentials?.password !== password) {
        cookie = '';
      }
      credentials = { username, password };
    },
    isConfigured: () => Boolean(credentials?.username && credentials?.password),
    login,
    /** @returns {Promise<{name: string, uri: string}[]>} */
    async listThings() {
      const things = await authed('GET', '/thing');
      return (Array.isArray(things) ? things : []).map((thing) => ({
        name: String(thing.NAME ?? thing.name ?? 'Brunt blind'),
        uri: String(thing.thingUri ?? thing.uri),
      }));
    },
    /** Raw state of one thing (position 0 = closed, 100 = open). */
    async getThingState(uri) {
      const state = await authed('GET', uri);
      return state?.thing ?? state ?? {};
    },
    async setPosition(uri, position) {
      await authed('PUT', `${uri}/position`, { requestPosition: String(Math.round(position)) });
    },
  };
}

/**
 * Normalize the raw state of a thing.
 * @returns {{position: number|null, target: number|null, battery: number|null, moving: boolean}}
 */
export function parseThingState(raw = {}) {
  const num = (value) => {
    const n = Number(value);
    return value === undefined || value === null || value === '' || !Number.isFinite(n) ? null : n;
  };
  const clamp = (n) => (n === null ? null : Math.max(0, Math.min(100, n)));
  const position = clamp(num(raw.currentPosition ?? raw.CURRENT_POSITION));
  const target = clamp(num(raw.requestPosition ?? raw.REQUEST_POSITION));
  const battery = clamp(num(raw.batteryLevel ?? raw.BATTERY_LEVEL));
  const moveState = String(raw.moveState ?? raw.MOVE_STATE ?? '').toLowerCase();
  const moving =
    moveState === 'moving' ||
    moveState === 'opening' ||
    moveState === 'closing' ||
    (position !== null && target !== null && position !== target);
  return { position, target, battery, moving };
}
