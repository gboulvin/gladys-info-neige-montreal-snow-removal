// -----------------------------------------------------------------------------
// Client of the Planif-Neige public API of the City of Montreal (SOAP 1.0,
// described by the public WSDL/XSD). One operation is enough here:
// GetPlanificationInfosForDate returns, for every street side whose status
// changed since `fromDate`, its status code and its labels.
//
// The service needs a token (request one from the City's open data page). The
// request is built and the response read without any XML library: the schema
// is flat and tiny, and the integration has a single runtime dependency.
// -----------------------------------------------------------------------------

export const API_URL =
  'https://servicesenligne2.ville.montreal.qc.ca/api/infoneige/InfoneigeWebService';
const NAMESPACE = 'https://servicesenlignedev.ville.montreal.qc.ca';

// A street side that was not modified recently is absent from the answer, so
// the window must cover a planning announced several days ahead.
export const WINDOW_DAYS = 7;
const TIMEOUT_MS = 30_000;

// Status codes of the API, with a label in each language. They are the codes
// documented by the City (0 snowy ... 10 cleared).
export const STATUS = {
  0: { en: 'Snowy', fr: 'Enneigé', de: 'Verschneit', es: 'Con nieve' },
  1: { en: 'Cleared', fr: 'Déneigé', de: 'Geräumt', es: 'Despejado' },
  2: { en: 'Planned', fr: 'Planifié', de: 'Geplant', es: 'Planificado' },
  3: { en: 'Rescheduled', fr: 'Replanifié', de: 'Neu geplant', es: 'Replanificado' },
  4: {
    en: 'Will be rescheduled',
    fr: 'Sera replanifié',
    de: 'Wird neu geplant',
    es: 'Será replanificado',
  },
  5: {
    en: 'Loading in progress',
    fr: 'Chargement en cours',
    de: 'Verladung läuft',
    es: 'Carga en curso',
  },
  10: { en: 'Clear', fr: 'Dégagé', de: 'Frei', es: 'Libre' },
};

// Codes for which parked cars are in the way: operation planned, rescheduled
// or loading in progress.
const MOVE_CAR_CODES = new Set([2, 3, 5]);

// A street side absent from the answer has no recent operation.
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

export function mustMoveCar(code) {
  return MOVE_CAR_CODES.has(code);
}

const escapeXml = (text) =>
  String(text).replace(
    /[<>&'"]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c],
  );

// ISO 8601 without milliseconds nor zone, the format the service expects.
export function formatFromDate(now, days = WINDOW_DAYS) {
  return new Date(now - days * 86_400_000).toISOString().slice(0, 19);
}

export function buildRequest(token, fromDate) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">' +
    `<soapenv:Body><ns:GetPlanificationInfosForDate xmlns:ns="${NAMESPACE}">` +
    '<planificationInfosForDateRequest>' +
    `<fromDate>${escapeXml(fromDate)}</fromDate>` +
    `<tokenString>${escapeXml(token)}</tokenString>` +
    '</planificationInfosForDateRequest>' +
    '</ns:GetPlanificationInfosForDate></soapenv:Body></soapenv:Envelope>'
  );
}

const tag = (xml, name) => xml.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1];

const unescapeXml = (text) =>
  text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

/**
 * Read the answer for one street side.
 * @returns {{ code: number | null, updatedAt: string | null }}
 */
export function parseResponse(xml, coteRueId) {
  const fault = tag(xml, 'faultstring');
  if (fault !== undefined) {
    throw new Error(unescapeXml(fault));
  }
  const status = tag(xml, 'responseStatus');
  if (status === undefined) {
    throw new Error('unexpected answer from the service');
  }
  // The service answers 0 on success.
  if (Number(status) !== 0) {
    throw new Error(unescapeXml(tag(xml, 'responseDesc') ?? `response status ${status}`));
  }
  for (const [block] of xml.matchAll(/<planificationInfo>[\s\S]*?<\/planificationInfo>/g)) {
    if (Number(tag(block, 'coteRueId')) === coteRueId) {
      return { code: Number(tag(block, 'codeStatus')), updatedAt: tag(block, 'dateMaj') ?? null };
    }
  }
  return { code: null, updatedAt: null };
}

/**
 * Fetch the status of a street side.
 * @param {{ token: string, coteRueId: number }} params
 * @param {{ fetchImpl?: typeof fetch, now?: number }} [options] for the tests
 */
export async function fetchStreetStatus(
  { token, coteRueId },
  { fetchImpl = fetch, now = Date.now() } = {},
) {
  const response = await fetchImpl(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: '' },
    body: buildRequest(token, formatFromDate(now)),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const xml = await response.text();
  // A SOAP fault comes with HTTP 500: read it before judging the HTTP code.
  if (!response.ok && !xml.includes('faultstring')) {
    throw new Error(`HTTP ${response.status}`);
  }
  return parseResponse(xml, coteRueId);
}
