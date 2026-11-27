import type { IncomingMessage, ServerResponse } from 'node:http';

const LTA_BUS_ARRIVAL_ENDPOINT =
  'https://datamall2.mytransport.sg/ltaodataservice/v3/BusArrival';

const BUS_STOP_CODE_RE = /^\d{5}$/;
const SERVICE_NO_RE = /^[A-Za-z0-9]{1,6}$/;

interface ApiRequest extends IncomingMessage {
  method?: string;
  query?: Record<string, unknown>;
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (body: unknown) => void;
}

function sendJson(res: ApiResponse, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const statusRes = res.status(statusCode);
    if (typeof statusRes.json === 'function') {
      statusRes.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function getQueryParam(
  req: ApiRequest,
  ...names: string[]
): string | undefined {
  if (req.query) {
    for (const name of names) {
      const value = req.query[name];
      if (typeof value === 'string') return value.trim();
      if (Array.isArray(value) && typeof value[0] === 'string') {
        return value[0].trim();
      }
    }
  }

  if (req.url) {
    const parsed = new URL(req.url, 'http://localhost');
    for (const name of names) {
      const value = parsed.searchParams.get(name);
      if (value !== null) return value.trim();
    }
  }

  return undefined;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const busStopCode = getQueryParam(req, 'BusStopCode', 'busStopCode');
  const serviceNo = getQueryParam(req, 'ServiceNo', 'serviceNo');

  if (!busStopCode || !BUS_STOP_CODE_RE.test(busStopCode)) {
    sendJson(res, 400, {
      error: 'BusStopCode is required and must be a 5-digit Singapore bus stop code.',
      code: 'INVALID_BUS_STOP_CODE',
    });
    return;
  }

  if (serviceNo && !SERVICE_NO_RE.test(serviceNo)) {
    sendJson(res, 400, {
      error: 'ServiceNo must contain 1 to 6 alphanumeric characters.',
      code: 'INVALID_SERVICE_NO',
    });
    return;
  }

  const accountKey = process.env.LTA_ACCOUNT_KEY?.trim();
  if (!accountKey) {
    sendJson(res, 503, {
      error: 'LTA_ACCOUNT_KEY is not configured on the server.',
      code: 'MISSING_ACCOUNT_KEY',
    });
    return;
  }

  const upstreamUrl = new URL(LTA_BUS_ARRIVAL_ENDPOINT);
  upstreamUrl.searchParams.set('BusStopCode', busStopCode);
  if (serviceNo) {
    upstreamUrl.searchParams.set('ServiceNo', serviceNo);
  }

  try {
    const upstreamResponse = await fetch(upstreamUrl.toString(), {
      method: 'GET',
      headers: {
        AccountKey: accountKey,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!upstreamResponse.ok) {
      sendJson(res, upstreamResponse.status >= 500 ? 502 : upstreamResponse.status, {
        error: `LTA DataMall returned HTTP ${upstreamResponse.status}.`,
        code: 'UPSTREAM_ERROR',
      });
      return;
    }

    const data = await upstreamResponse.json();
    // Match LTA DataMall v3 20-second refresh cadence
    res.setHeader('Cache-Control', 's-maxage=20, stale-while-revalidate=10');
    sendJson(res, 200, data);
  } catch (error) {
    const isTimeout =
      error instanceof Error && error.name === 'TimeoutError';
    sendJson(res, isTimeout ? 504 : 502, {
      error: isTimeout
        ? 'Request to LTA DataMall timed out.'
        : 'Unable to reach LTA DataMall service.',
      code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNREACHABLE',
    });
  }
}
