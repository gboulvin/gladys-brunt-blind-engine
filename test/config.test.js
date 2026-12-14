import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the e-mail and coerces the poll interval', () => {
  const config = normalizeConfig({
    username: ' me@example.com ',
    password: 'pw',
    poll_frequency: '600',
  });
  assert.equal(config.username, 'me@example.com');
  assert.equal(config.password, 'pw');
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to the default for an invalid interval', () => {
  assert.equal(
    normalizeConfig({ poll_frequency: 'abc' }).poll_frequency,
    DEFAULT_CONFIG.poll_frequency,
  );
});
