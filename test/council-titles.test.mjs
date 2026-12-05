import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { slimTopic, TITLE_FALLBACK } from '../council.mjs';

const DIGI = 'listing_1794242330254';
const JIMMY = 'listing_1792587394211';
const DMT = 'listing_1792027050235';

function topic({ cards = {}, bracket = true, totals = { [DIGI]: 401, [DMT]: 181, [JIMMY]: 35 } } = {}) {
  const cand = (id, card) => ({ id, listingId: id, card: card ?? null });
  return {
    id: 'next-launch-oct',
    title: 'The final: Jimmy, DMT-CENT REACTIONS or DigiGolds?',
    status: 'closed',
    round: 4,
    ballots: 679,
    snapshot: { height: 977310 },
    totals,
    candidates: [
      cand(JIMMY, cards[JIMMY]),
      cand(DMT, cards[DMT] ?? { title: 'DMT-CENT REACTIONS', artistName: 'mboily', editionSize: 28 }),
      cand(DIGI, cards[DIGI]),
    ],
    rounds: [
      { round: 1, winner: JIMMY, ballots: 1463, closedAt: 1 },
      { round: 2, winner: DMT, ballots: 919, closedAt: 2 },
      { round: 3, winner: DIGI, ballots: 779, closedAt: 3 },
      { round: 4, winner: DIGI, ballots: 679, closedAt: 4 },
    ],
    bracket: bracket ? {
      won: [
        { slot: 1, round: 1, id: JIMMY, title: 'Jimmy', height: 972645 },
        { slot: 2, round: 2, id: DMT, title: 'DMT-CENT REACTIONS', height: 973899 },
        { slot: 3, round: 3, id: DIGI, title: 'DigiGolds', height: 975488 },
      ],
      final: { round: 4, open: false, winner: { id: DIGI, title: 'DigiGolds' } },
    } : undefined,
  };
}

const byId = (t) => Object.fromEntries(t.candidates.map((c) => [c.id, c]));

test('bracket titles fill in when the card is missing, without inventing a card', () => {
  const slim = slimTopic(topic());
  const c = byId(slim);
  assert.equal(c[DIGI].card, null);
  assert.equal(c[DIGI].title, 'DigiGolds');
  assert.equal(c[JIMMY].card, null);
  assert.equal(c[JIMMY].title, 'Jimmy');
  assert.equal(c[DMT].card.title, 'DMT-CENT REACTIONS');
  assert.equal(c[DMT].card.artist, 'mboily');
  assert.equal(c[DMT].title, undefined);
  assert.equal(slim.snapshotHeight, 977310);
  assert.equal(slim.ballots, 679);
  assert.equal(c[DIGI].votes, 401);
});

test('fallback map is used when bracket titles are also missing', () => {
  const slim = slimTopic(topic({ bracket: false }));
  const c = byId(slim);
  assert.equal(c[DIGI].title, TITLE_FALLBACK[DIGI]);
  assert.equal(c[JIMMY].title, TITLE_FALLBACK[JIMMY]);
  assert.equal(c[DIGI].card, null);
  assert.equal(c[JIMMY].card, null);
  assert.equal(c[DMT].card.title, 'DMT-CENT REACTIONS');
});

test('a real card title wins over the fallback map', () => {
  const slim = slimTopic(topic({
    bracket: false,
    cards: { [DIGI]: { title: 'DigiGolds', artistName: 'x' } },
  }));
  const c = byId(slim);
  assert.equal(c[DIGI].card.title, 'DigiGolds');
  assert.equal(c[DIGI].card.artist, 'x');
  assert.equal(c[DIGI].title, undefined);
});

test('the Council page uses card title, then fallback title, and a shield not a question mark', () => {
  const src = fs.readFileSync(new URL('../public/nakadao.js', import.meta.url), 'utf8');
  assert.match(src, /c\.card\?\.title \|\| c\.title/);
  assert.match(src, /c\?\.card\?\.title \|\| c\?\.title \|\| r\.winner/);
  assert.match(src, /dao-ph-shield/);
  assert.match(src, /M16 5 6 9v7c0 6 4\.5 9\.5 10 11 5\.5-1\.5 10-5 10-11V9z/);
  assert.equal(src.includes('dao-ph">?</span>'), false);
});

test('live vote topics (GET only) still resolve DigiGolds and Jimmy', async (t) => {
  let j;
  try {
    const r = await fetch('https://backend-vote-production.up.railway.app/api/vote/topics', { signal: AbortSignal.timeout(8000) });
    j = await r.json();
    assert.equal(r.ok, true);
  } catch (e) {
    t.skip(`vote topics unavailable: ${e.message}`);
    return;
  }
  assert.ok(Array.isArray(j.topics));
  const slim = slimTopic(j.topics[0]);
  const c = byId(slim);
  assert.equal(c[DIGI]?.title || c[DIGI]?.card?.title, 'DigiGolds');
  assert.equal(c[JIMMY]?.title || c[JIMMY]?.card?.title, 'Jimmy');
  assert.equal(c[DMT]?.card?.title, 'DMT-CENT REACTIONS');
  assert.equal(c[DIGI].card, null);
  assert.equal(c[JIMMY].card, null);
  assert.equal(slim.snapshotHeight, 977310);
  assert.equal(slim.ballots, 679);
});
