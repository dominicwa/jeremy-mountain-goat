import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPlayer } from '../src/net/scoreboard.js';

test('who is playing: the player the Pilot Arcade logged in, from its tags in the page, or a guest', () => {
  const doc = (tags) => ({ querySelector: (q) => { const n = q.match(/name="([^"]+)"/)[1]; return n in tags ? { getAttribute: () => tags[n] } : null; } });
  assert.equal(findPlayer(null), null);
  assert.equal(findPlayer(doc({})), null);
  assert.equal(findPlayer(doc({ 'pilot-player': 'Ace' })), null, 'a name without a token proves nothing');
  assert.deepEqual(findPlayer(doc({ 'pilot-player': ' Ace ', 'pilot-token': 'abc123' })), { name: 'Ace', token: 'abc123' });
});
