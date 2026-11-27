export type BusOperator = 'SBST' | 'SMRT' | 'TTS' | 'GAS';

export type BusLoad = 'SEA' | 'SDA' | 'LSD';

export type BusDeckType = 'SD' | 'DD' | 'BD';

export type BusFeature = 'WAB' | '';

export type SingaporeRegion = 'Central' | 'West' | 'North' | 'East' | 'North-East';

export interface NextBusSlot {
  estimatedArrival: string; // ISO 8601 timestamp matching LTA DataMall EstimatedArrival
  load: BusLoad;
  feature: BusFeature;
  type: BusDeckType;
  destinationName?: string;
}

export interface BusServiceArrival {
  serviceNo: string;
  operator: BusOperator;
  nextBus: NextBusSlot | null;
  nextBus2: NextBusSlot | null;
  nextBus3: NextBusSlot | null;
}

export interface BusStop {
  busStopCode: string; // 5-digit Singapore bus stop code e.g. "09048"
  roadName: string;
  description: string;
  region: SingaporeRegion;
  mrtNearby?: string;
  services: string[];
}

export interface BusArrivalResponse {
  busStopCode: string;
  stop: BusStop;
  services: BusServiceArrival[];
  retrievedAt: string;
  source: 'live' | 'preview';
}

export interface FavoriteStopEntry {
  busStopCode: string;
  customLabel?: string;
  pinnedServices: string[];
  addedAt: string;
}

export interface BusDataProvider {
  searchStops(query: string): Promise<BusStop[]>;
  getStopByCode(busStopCode: string): Promise<BusStop | null>;
  getArrivals(
    busStopCode: string,
    serviceNo?: string,
  ): Promise<BusArrivalResponse | null>;
  getAllStops(): Promise<BusStop[]>;
}
