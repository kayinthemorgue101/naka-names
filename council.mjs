// Naka Council tally helpers. Display names come from the vote-topics payload
// (candidate card, then bracket titles, then a small id fallback). No writes.

export const TITLE_FALLBACK = {
  listing_1794242330254: 'DigiGolds',
  listing_1792587394211: 'Jimmy',
};

export const slimCard = (c) => c && { title: c.title ?? null, artist: c.artistName ?? null, artistSocial: c.artistSocial ?? null, price: c.price ?? null, editionSize: c.editionSize ?? null };

function bracketTitles(t) {
  const map = {};
  for (const w of t?.bracket?.won || []) {
    if (w?.id && w.title) map[w.id] = w.title;
  }
  const win = t?.bracket?.final?.winner;
  if (win?.id && win.title) map[win.id] = win.title;
  return map;
}

export function candidateTitle(c, t, card) {
  if (card?.title) return card.title;
  const fromBracket = bracketTitles(t);
  return fromBracket[c.id] || fromBracket[c.listingId] || TITLE_FALLBACK[c.id] || TITLE_FALLBACK[c.listingId] || null;
}

export function slimTopic(t) {
  const totals = t.totals || {};
  return {
    id: t.id, title: t.title, titleZh: t.titleZh ?? null, blurb: t.blurb ?? null, blurbZh: t.blurbZh ?? null,
    status: t.status, round: t.round, openedAt: t.openedAt ?? null, closesAt: t.closesAt ?? null, showTotalsLive: t.showTotalsLive !== false,
    snapshotHeight: t.snapshot?.height ?? null, ballots: t.ballots ?? null, none: totals.none ?? 0,
    candidates: (t.candidates || []).filter((c) => c.id !== 'none').map((c) => {
      const card = slimCard(c.card);
      // title is set only when the card has no name, so the UI never treats a
      // fallback as a real marketplace card (which would request a dead thumbnail).
      const title = card?.title ? undefined : (candidateTitle(c, t, card) || undefined);
      return { id: c.id, listingId: c.listingId ?? null, votes: totals[c.id] ?? 0, card, ...(title ? { title } : {}) };
    }),
    rounds: (t.rounds || []).map((r) => ({ round: r.round, winner: r.winner ?? null, ballots: r.ballots ?? null, closedAt: r.closedAt ?? null })),
  };
}
