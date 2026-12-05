// One page of the API answer: `[[streetSideId, state, startsAt?], ...]`.
export const answer = (items, { totalCount = items.length, offset = 0 } = {}) =>
  JSON.stringify({
    paging: { totalCount, limit: 10000, offset },
    items: items.map(([streetSideId, state, startsAt = null]) => ({
      streetSideId,
      state,
      stateName: 'X',
      startsAt,
      endsAt: startsAt,
      updatedAt: '2026-12-05T08:00:00.000Z',
    })),
  });
