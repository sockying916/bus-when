import {
  SERVICE_DESTINATIONS,
  SERVICE_OPERATORS,
  SINGAPORE_BUS_STOPS,
} from '../data/singaporeBusStops';
import {
  BusArrivalResponse,
  BusDataProvider,
  BusDeckType,
  BusLoad,
  BusOperator,
  BusServiceArrival,
  BusStop,
  NextBusSlot,
} from '../types/bus';

interface LtaNextBusRaw {
  OriginCode?: string;
  DestinationCode?: string;
  EstimatedArrival?: string;
  Load?: string;
  Feature?: string;
  Type?: string;
}

interface LtaServiceRaw {
  ServiceNo: string;
  Operator?: string;
  NextBus?: LtaNextBusRaw;
  NextBus2?: LtaNextBusRaw;
  NextBus3?: LtaNextBusRaw;
}

interface LtaBusArrivalRaw {
  BusStopCode?: string;
  Services?: LtaServiceRaw[];
}

export interface ApiHealthStatus {
  status: string;
  service: string;
  ltaConfigured: boolean;
  endpointVersion: string;
  timestamp: string;
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function buildNextBusSlot(
  seed: number,
  etaSecondsFromNow: number,
  serviceNo: string,
  slotIndex: number,
): NextBusSlot {
  const arrivalDate = new Date(Date.now() + etaSecondsFromNow * 1000);
  const loadRoll = (seed + slotIndex * 17) % 10;
  const load: BusLoad =
    loadRoll <= 5 ? 'SEA' : loadRoll <= 8 ? 'SDA' : 'LSD';

  const deckRoll = (seed + slotIndex * 7) % 10;
  const type: BusDeckType =
    deckRoll <= 4 ? 'DD' : deckRoll <= 8 ? 'SD' : 'BD';

  return {
    estimatedArrival: arrivalDate.toISOString(),
    load,
    feature: (seed + slotIndex) % 11 === 0 ? '' : 'WAB',
    type,
    destinationName: SERVICE_DESTINATIONS[serviceNo] ?? 'Interchange / Loop',
  };
}

function generateServiceArrival(
  busStopCode: string,
  serviceNo: string,
  epochSeconds: number,
): BusServiceArrival {
  const seed = hashString(`${busStopCode}:${serviceNo}`);
  const headwayMinutes = 6 + (seed % 11);
  const headwaySeconds = headwayMinutes * 60;
  const phaseOffset = seed % headwaySeconds;

  const elapsedInCycle = (epochSeconds + phaseOffset) % headwaySeconds;
  const firstEtaSeconds = headwaySeconds - elapsedInCycle;

  const adjustedFirst = firstEtaSeconds < 45 ? 18 : firstEtaSeconds;
  const secondEtaSeconds = adjustedFirst + headwaySeconds - ((seed % 3) * 45);
  const thirdEtaSeconds = secondEtaSeconds + headwaySeconds + ((seed % 2) * 60);

  return {
    serviceNo,
    operator: SERVICE_OPERATORS[serviceNo] ?? 'SBST',
    nextBus: buildNextBusSlot(seed, adjustedFirst, serviceNo, 0),
    nextBus2: buildNextBusSlot(seed, secondEtaSeconds, serviceNo, 1),
    nextBus3: buildNextBusSlot(seed, thirdEtaSeconds, serviceNo, 2),
  };
}

function sortServicesNumeric(services: BusServiceArrival[]): BusServiceArrival[] {
  return [...services].sort((a, b) => {
    const numA = parseInt(a.serviceNo, 10);
    const numB = parseInt(b.serviceNo, 10);
    if (numA !== numB) return numA - numB;
    return a.serviceNo.localeCompare(b.serviceNo);
  });
}

function normalizeOperator(raw?: string): BusOperator {
  if (raw === 'SBST' || raw === 'SMRT' || raw === 'TTS' || raw === 'GAS') {
    return raw;
  }
  return 'SBST';
}

function normalizeLoad(raw?: string): BusLoad {
  if (raw === 'SEA' || raw === 'SDA' || raw === 'LSD') {
    return raw;
  }
  return 'SEA';
}

function normalizeDeckType(raw?: string): BusDeckType {
  if (raw === 'SD' || raw === 'DD' || raw === 'BD') {
    return raw;
  }
  return 'SD';
}

function mapLtaSlot(
  raw: LtaNextBusRaw | undefined,
  serviceNo: string,
): NextBusSlot | null {
  if (!raw || !raw.EstimatedArrival) {
    return null;
  }
  return {
    estimatedArrival: raw.EstimatedArrival,
    load: normalizeLoad(raw.Load),
    feature: raw.Feature === 'WAB' ? 'WAB' : '',
    type: normalizeDeckType(raw.Type),
    destinationName:
      SERVICE_DESTINATIONS[serviceNo] ??
      (raw.DestinationCode ? `To Stop ${raw.DestinationCode}` : 'Interchange / Loop'),
  };
}

function mapLtaResponse(
  busStopCode: string,
  payload: LtaBusArrivalRaw,
  knownStop: BusStop | null,
): BusArrivalResponse {
  const rawServices = Array.isArray(payload.Services) ? payload.Services : [];
  const mappedServices: BusServiceArrival[] = sortServicesNumeric(
    rawServices.map((svc) => ({
      serviceNo: svc.ServiceNo,
      operator: normalizeOperator(svc.Operator),
      nextBus: mapLtaSlot(svc.NextBus, svc.ServiceNo),
      nextBus2: mapLtaSlot(svc.NextBus2, svc.ServiceNo),
      nextBus3: mapLtaSlot(svc.NextBus3, svc.ServiceNo),
    })),
  );

  const stop: BusStop = knownStop ?? {
    busStopCode,
    roadName: 'Singapore Bus Network',
    description: `Bus Stop ${busStopCode}`,
    region: 'Central',
    services: mappedServices.map((svc) => svc.serviceNo),
  };

  return {
    busStopCode,
    stop,
    services: mappedServices,
    retrievedAt: new Date().toISOString(),
    source: 'live',
  };
}

class LtaHybridBusDataProvider implements BusDataProvider {
  async getAllStops(): Promise<BusStop[]> {
    return SINGAPORE_BUS_STOPS;
  }

  async searchStops(query: string): Promise<BusStop[]> {
    const q = query.trim().toLowerCase();
    if (!q) {
      return SINGAPORE_BUS_STOPS;
    }

    return SINGAPORE_BUS_STOPS.filter((stop) => {
      if (stop.busStopCode.includes(q)) return true;
      if (stop.description.toLowerCase().includes(q)) return true;
      if (stop.roadName.toLowerCase().includes(q)) return true;
      if (stop.mrtNearby && stop.mrtNearby.toLowerCase().includes(q)) return true;
      if (stop.services.some((svc) => svc.toLowerCase() === q)) return true;
      return false;
    });
  }

  async getStopByCode(busStopCode: string): Promise<BusStop | null> {
    const cleaned = busStopCode.trim();
    return (
      SINGAPORE_BUS_STOPS.find((stop) => stop.busStopCode === cleaned) ?? null
    );
  }

  async getArrivals(
    busStopCode: string,
    serviceNo?: string,
  ): Promise<BusArrivalResponse | null> {
    const cleaned = busStopCode.trim();
    const knownStop = await this.getStopByCode(cleaned);

    if (/^\d{5}$/.test(cleaned)) {
      try {
        const params = new URLSearchParams({ BusStopCode: cleaned });
        if (serviceNo?.trim()) {
          params.set('ServiceNo', serviceNo.trim());
        }

        const response = await fetch(`/api/busarrival?${params.toString()}`);
        if (response.ok) {
          const payload = (await response.json()) as LtaBusArrivalRaw;
          return mapLtaResponse(cleaned, payload, knownStop);
        }
      } catch {
        // Fall back to local preview simulator if server route is unreachable
      }
    }

    if (!knownStop) {
      return null;
    }

    const epochSeconds = Math.floor(Date.now() / 1000);
    const filteredStopServices = serviceNo?.trim()
      ? knownStop.services.filter(
          (s) => s.toLowerCase() === serviceNo.trim().toLowerCase(),
        )
      : knownStop.services;

    const services = sortServicesNumeric(
      filteredStopServices.map((svc) =>
        generateServiceArrival(knownStop.busStopCode, svc, epochSeconds),
      ),
    );

    return {
      busStopCode: knownStop.busStopCode,
      stop: knownStop,
      services,
      retrievedAt: new Date().toISOString(),
      source: 'preview',
    };
  }
}

export const busService: BusDataProvider = new LtaHybridBusDataProvider();

export async function checkApiHealth(): Promise<ApiHealthStatus | null> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return null;
    return (await res.json()) as ApiHealthStatus;
  } catch {
    return null;
  }
}

export function formatArrivalMinutes(isoTimestamp?: string | null): {
  label: string;
  minutes: number;
  isArriving: boolean;
} {
  if (!isoTimestamp) {
    return { label: '—', minutes: 999, isArriving: false };
  }
  const diffMs = new Date(isoTimestamp).getTime() - Date.now();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes <= 0) {
    return { label: 'Arr', minutes: 0, isArriving: true };
  }
  return { label: `${minutes} min`, minutes, isArriving: minutes <= 1 };
}

export function getLoadDisplay(load: BusLoad): {
  label: string;
  shortLabel: string;
  bars: 1 | 2 | 3;
  toneClass: string;
} {
  switch (load) {
    case 'SEA':
      return {
        label: 'Seats Available',
        shortLabel: 'Seats',
        bars: 1,
        toneClass: 'text-teal-700 dark:text-teal-400',
      };
    case 'SDA':
      return {
        label: 'Standing Available',
        shortLabel: 'Standing',
        bars: 2,
        toneClass: 'text-amber-700 dark:text-amber-400',
      };
    case 'LSD':
      return {
        label: 'Limited Standing',
        shortLabel: 'Limited',
        bars: 3,
        toneClass: 'text-rose-700 dark:text-rose-400',
      };
  }
}

export function getDeckDisplay(type: BusDeckType): string {
  switch (type) {
    case 'DD':
      return 'Double Deck';
    case 'SD':
      return 'Single Deck';
    case 'BD':
      return 'Bendy';
  }
}
