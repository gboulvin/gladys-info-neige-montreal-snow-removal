// -----------------------------------------------------------------------------
// Client of the snow removal API of the City of Montreal (Planif-Neige data,
// "Street-Snow-Removal-API" v1.1, REST/JSON, published on
// donnees.montreal.ca/dataset/deneigement). One resource is enough here:
// GET /v1/street-planning returns, page by page, every street side whose
// planning changed since `fromDate`, with its state and its dates.
//
// The former SOAP service (v1.0, end of life on 15 April 2026) refuses the
// keys the City now issues: "Accès refusé".
//
// The service needs an API key (request one each season from the City's open
// data page). It travels in the `apikey` query parameter, the only place the
// API accepts it: never log the request URL.
// -----------------------------------------------------------------------------

export const API_URL =
  'https://api.montreal.ca/api/public-works/operations/snow-removal/v1/street-planning';

// A street side that was not modified since `fromDate` is absent from the
// answer: the first read looks this far back, the next ones only ask for what
// changed since the previous read (see src/devices/streetSide.js).
export const WINDOW_DAYS = 7;
// The largest page the API serves. A 7-day window can hold the whole island
// (42,000 street sides on 2026-12-05), hence the paging.
export const PAGE_SIZE = 10_000;
const MAX_PAGES = 10;
const TIMEOUT_MS = 30_000;

// States of the API (`state`), with a label in each language, from the table
// of the City's documentation (v1.1, 2026-11-15).
export const STATUS = {
  0: { en: 'Snowy', fr: 'Enneigée', de: 'Verschneit', es: 'Con nieve' },
  1: { en: 'Cleared', fr: 'Déneigée', de: 'Geräumt', es: 'Despejada' },
  2: { en: 'Scheduled', fr: 'Planifiée', de: 'Geplant', es: 'Planificada' },
  3: {
    en: 'To be rescheduled',
    fr: 'À replanifier',
    de: 'Neu zu planen',
    es: 'Por replanificar',
  },
  4: { en: 'Rescheduled', fr: 'Replanifiée', de: 'Neu geplant', es: 'Replanificada' },
  5: {
    en: 'Loading in progress',
    fr: 'Chargement en cours',
    de: 'Verladung läuft',
    es: 'Carga en curso',
  },
  9: {
    en: 'Awaiting information',
    fr: "En attente d'information",
    de: 'Warten auf Informationen',
    es: 'En espera de información',
  },
  10: { en: 'None', fr: 'Aucun', de: 'Keiner', es: 'Ninguno' },
};

// States for which parked cars are in the way: operation scheduled or loading
// in progress. A street side to be rescheduled (3) or rescheduled (4) only is
// when the City gave it new dates: the documentation sends replanning dates
// with one of the two states and none with the other.
const MOVE_CAR_CODES = new Set([2, 5]);
const RESCHEDULE_CODES = new Set([3, 4]);

// A street side never seen in the answer has no recent operation.
export const NO_INFO = {
  en: 'No operation',
  fr: 'Aucune opération',
  de: 'Kein Einsatz',
  es: 'Sin operación',
};

export function statusLabel(code) {
  return (
    STATUS[code] ??
    (code === null
      ? NO_INFO
      : { en: `Status ${code}`, fr: `Statut ${code}`, de: `Status ${code}`, es: `Estado ${code}` })
  );
}

export function mustMoveCar(code, startsAt = null) {
  return MOVE_CAR_CODES.has(code) || (RESCHEDULE_CODES.has(code) && Boolean(startsAt));
}

// UTC, without milliseconds: YYYY-MM-DDTHH:MM:SSZ, the format the API expects.
export function formatFromDate(time) {
  return `${new Date(time).toISOString().slice(0, 19)}Z`;
}

// The API refuses a `fromDate` whose colons are not URL-encoded.
export function buildUrl(token, fromDate, offset = 0) {
  const query = new URLSearchParams({
    fromDate,
    limit: String(PAGE_SIZE),
    offset: String(offset),
    apikey: token,
  });
  return `${API_URL}?${query}`;
}

// Error bodies: `{ error: { message, details: [{ message }] } }` from the API,
// `{ message }` from its gateway (bad key: HTTP 401).
function errorMessage(status, text) {
  try {
    const body = JSON.parse(text);
    const message =
      body?.error?.details?.[0]?.message ?? body?.error?.message ?? body?.message ?? null;
    if (typeof message === 'string' && message !== '') {
      return `HTTP ${status}: ${message}`;
    }
  } catch {
    // not JSON
  }
  return `HTTP ${status}`;
}

/**
 * Read one page of the answer.
 * @returns {{ items: object[], totalCount: number }}
 */
export function parsePage(text) {
  if (text === '') {
    return { items: [], totalCount: 0 };
  }
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error('unexpected answer from the service');
  }
  if (!Array.isArray(body?.items)) {
    throw new Error('unexpected answer from the service');
  }
  return { items: body.items, totalCount: Number(body.paging?.totalCount ?? body.items.length) };
}

/**
 * Fetch the status of a street side, among the street sides changed since
 * `since` (ms; default: WINDOW_DAYS back). Pages are read until the street
 * side shows up.
 * @param {{ token: string, coteRueId: number, since?: number }} params
 * @param {{ fetchImpl?: typeof fetch, now?: number }} [options] for the tests
 * @returns {Promise<{ found: boolean, code: number | null, updatedAt: string | null, startsAt: string | null, endsAt: string | null }>}
 */
export async function fetchStreetStatus(
  { token, coteRueId, since },
  { fetchImpl = fetch, now = Date.now() } = {},
) {
  const fromDate = formatFromDate(since ?? now - WINDOW_DAYS * 86_400_000);
  let offset = 0;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const response = await fetchImpl(buildUrl(token, fromDate, offset), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await response.text();
    if (!response.ok) {
      // The key is in the URL, never in an answer; strip it all the same.
      throw new Error(errorMessage(response.status, text).split(token).join('***'));
    }
    // 204: nothing changed since fromDate.
    const { items, totalCount } = response.status === 204 ? parsePage('') : parsePage(text);
    const item = items.find((entry) => Number(entry.streetSideId) === coteRueId);
    if (item) {
      return {
        found: true,
        code: Number(item.state),
        updatedAt: item.updatedAt ?? null,
        startsAt: item.startsAt ?? null,
        endsAt: item.endsAt ?? null,
      };
    }
    offset += items.length;
    if (items.length === 0 || offset >= totalCount) {
      break;
    }
  }
  return { found: false, code: null, updatedAt: null, startsAt: null, endsAt: null };
}
