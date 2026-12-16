import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePattern, degree, INST } from '../src/audio/music.js';
import { SONGS } from '../src/audio/songs.js';
import { CHAPTERS } from '../src/chapters.js';

test('patterns read notes, holds, rests and hits', () => {
  const s = parsePattern('1_. 3 x o');
  assert.equal(s.length, 6);
  assert.deepEqual(s[0], { deg: 1, len: 2, vel: 1 });
  assert.equal(s[1], null);
  assert.equal(s[2], null);
  assert.deepEqual(s[3], { deg: 3, len: 1, vel: 1 });
  assert.deepEqual(s[4], { deg: 0, len: 1, vel: 1 });
  assert.deepEqual(s[5], { deg: 0, len: 1, vel: 0.5 });
  assert.equal(parsePattern('q')[0].deg, -6);
  assert.equal(parsePattern('a')[0].deg, 10);
});

test('degrees climb and fall by octaves', () => {
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];
  assert.equal(degree(MAJOR, 1), 0);
  assert.equal(degree(MAJOR, 5), 7);
  assert.equal(degree(MAJOR, 8), 12);
  assert.equal(degree(MAJOR, 0), -1);
  assert.equal(degree(MAJOR, -6), -12);
});

test('the title and every chapter have a song, played on instruments that exist', () => {
  for (const id of ['intro', ...CHAPTERS.map((c) => c.id)]) {
    const song = SONGS[id];
    assert.ok(song, `a song for ${id}`);
    assert.ok(song.bpm > 0 && song.tracks.length > 0);
    for (const tr of song.tracks) {
      assert.ok(INST[tr.inst], `${id}: instrument ${tr.inst}`);
      const steps = parsePattern(tr.pat);
      assert.ok(steps.length > 0 && steps.some(Boolean), `${id}: ${tr.inst} plays something`);
    }
  }
});
