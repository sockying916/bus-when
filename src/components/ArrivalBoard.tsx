import {
  Accessibility,
  Check,
  Copy,
  Moon,
  Pin,
  RefreshCw,
  Search,
  Star,
  Sun,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { OPERATOR_NAMES } from '../data/singaporeBusStops';
import {
  formatArrivalMinutes,
  getDeckDisplay,
  getLoadDisplay,
} from '../services/busService';
import {
  BusArrivalResponse,
  BusServiceArrival,
  NextBusSlot,
} from '../types/bus';

type ServiceFilter = 'all' | 'soon' | 'wab';

interface ArrivalBoardProps {
  busStopCode: string;
  arrivalData: BusArrivalResponse | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isFavorite: boolean;
  pinnedServices: string[];
  isDark: boolean;
  onToggleTheme: () => void;
  onRefresh: () => void;
  onToggleFavorite: (busStopCode: string) => void;
  onTogglePinService: (busStopCode: string, serviceNo: string) => void;
  onSelectFallbackStop: (busStopCode: string) => void;
}

function LoadMeter({ bars, toneClass }: { bars: 1 | 2 | 3; toneClass: string }) {
  return (
    <span className={`inline-flex items-end gap-0.5 h-3 ${toneClass}`} aria-hidden="true">
      <span className="w-1 h-1.5 rounded-xs bg-current" />
      <span
        className={`w-1 h-2.5 rounded-xs ${
          bars >= 2 ? 'bg-current' : 'bg-slate-200 dark:bg-slate-700'
        }`}
      />
      <span
        className={`w-1 h-3 rounded-xs ${
          bars >= 3 ? 'bg-current' : 'bg-slate-200 dark:bg-slate-700'
        }`}
      />
    </span>
  );
}

function EtaSlotCell({
  slot,
  isPrimary,
}: {
  slot: NextBusSlot | null;
  isPrimary: boolean;
}) {
  if (!slot) {
    return (
      <div className="flex flex-col items-end justify-center min-w-[78px]">
        <span className="font-mono tabular-nums text-sm text-slate-400 dark:text-slate-600">
          —
        </span>
      </div>
    );
  }

  const eta = formatArrivalMinutes(slot.estimatedArrival);
  const load = getLoadDisplay(slot.load);

  return (
    <div className="flex flex-col items-end min-w-[82px]">
      <div className="flex items-baseline gap-1.5">
        <span
          className={`font-mono tabular-nums tracking-tight ${
            isPrimary
              ? eta.isArriving
                ? 'text-lg sm:text-xl font-bold text-teal-700 dark:text-teal-400'
                : 'text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50'
              : 'text-sm sm:text-base font-semibold text-slate-700 dark:text-slate-300'
          }`}
        >
          {eta.label}
        </span>
      </div>

      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-tight">
        <LoadMeter bars={load.bars} toneClass={load.toneClass} />
        <span className={`font-medium ${load.toneClass}`}>{load.shortLabel}</span>
      </div>

      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
        <span>{getDeckDisplay(slot.type)}</span>
        {slot.feature === 'WAB' && (
          <Accessibility
            className="w-3 h-3 text-slate-500 dark:text-slate-400"
            aria-label="Wheelchair accessible"
          />
        )}
      </div>
    </div>
  );
}

export function ArrivalBoard({
  busStopCode,
  arrivalData,
  isLoading,
  isRefreshing,
  isFavorite,
  pinnedServices,
  isDark,
  onToggleTheme,
  onRefresh,
  onToggleFavorite,
  onTogglePinService,
  onSelectFallbackStop,
}: ArrivalBoardProps) {
  const [filterMode, setFilterMode] = useState<ServiceFilter>('all');
  const [serviceQuery, setServiceQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const pinnedSet = useMemo(() => new Set(pinnedServices), [pinnedServices]);

  const filteredServices = useMemo(() => {
    if (!arrivalData) return [];

    let list = [...arrivalData.services];

    if (serviceQuery.trim()) {
      const q = serviceQuery.trim().toLowerCase();
      list = list.filter((svc) => svc.serviceNo.toLowerCase().includes(q));
    }

    if (filterMode === 'soon') {
      list = list.filter((svc) => {
        const eta = formatArrivalMinutes(svc.nextBus?.estimatedArrival);
        return eta.minutes <= 5;
      });
    } else if (filterMode === 'wab') {
      list = list.filter((svc) => svc.nextBus?.feature === 'WAB');
    }

    // Float pinned bus services for this stop to the top while preserving order
    return list.sort((a, b) => {
      const aPinned = pinnedSet.has(a.serviceNo) ? 0 : 1;
      const bPinned = pinnedSet.has(b.serviceNo) ? 0 : 1;
      return aPinned - bPinned;
    });
  }, [arrivalData, filterMode, pinnedSet, serviceQuery]);

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(busStopCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-4 w-72 bg-slate-100 dark:bg-slate-800/70 rounded" />
          <div className="pt-4 space-y-3">
            {[1, 2, 3, 4, 5].map((row) => (
              <div
                key={row}
                className="h-16 bg-slate-100 dark:bg-slate-800/60 rounded-xl"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!arrivalData) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
        <p className="font-mono tabular-nums text-sm font-semibold text-slate-500 dark:text-slate-400">
          Stop Code {busStopCode}
        </p>
        <h2 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-slate-50 text-balance">
          Bus stop not available yet
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Add your <code className="font-mono text-xs">LTA_ACCOUNT_KEY</code> environment variable to query all Singapore bus stops via <code className="font-mono text-xs">/api/busarrival</code>, or open one of the preview stops below.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onSelectFallbackStop('04121')}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors"
          >
            Load 04121 · Clarke Quay Stn
          </button>
          <button
            type="button"
            onClick={() => onSelectFallbackStop('09048')}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors"
          >
            Load 09048 · Orchard Stn
          </button>
        </div>
      </div>
    );
  }

  const { stop, retrievedAt, source } = arrivalData;
  const formattedUpdatedTime = new Date(retrievedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <section
      aria-label={`Bus arrivals for ${stop.description}`}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
    >
      {/* Active Bus Stop Header */}
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums font-bold text-teal-700 dark:text-teal-400">
                {stop.busStopCode}
              </span>
              <span aria-hidden="true">·</span>
              <span>{stop.roadName}</span>
              {stop.mrtNearby && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{stop.mrtNearby}</span>
                </>
              )}
            </div>

            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              {stop.description}
            </h1>

            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {arrivalData.services.length} services · Updated {formattedUpdatedTime} ·{' '}
              {source === 'live' ? 'LTA DataMall v3' : 'Preview dataset'}
            </p>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(stop.busStopCode)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 border transition-colors whitespace-nowrap shrink-0 ${
                isFavorite
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/60 text-amber-800 dark:text-amber-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Star
                className={`w-4 h-4 ${
                  isFavorite ? 'fill-amber-400 text-amber-500' : ''
                }`}
                aria-hidden="true"
              />
              <span>{isFavorite ? 'Saved' : 'Save Stop'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyCode}
              aria-label="Copy 5-digit stop code"
              className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors"
              title="Copy stop code"
            >
              {copied ? (
                <Check className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh arrival timings"
              className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors"
              title="Refresh timings"
            >
              <RefreshCw
                className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-teal-600' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors"
              title={isDark ? 'Light mode' : 'Dark mode'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Filter & Service Search Toolbar */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
            {(
              [
                { id: 'all', label: 'All Services' },
                { id: 'soon', label: 'Within 5 min' },
                { id: 'wab', label: 'Wheelchair' },
              ] as const
            ).map((tab) => {
              const active = filterMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-56">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={serviceQuery}
              onChange={(e) => setServiceQuery(e.target.value)}
              placeholder="Filter bus no. (e.g. 190)"
              aria-label="Filter bus service number"
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
            />
          </div>
        </div>
      </div>

      {/* Column Legend */}
      <div className="hidden sm:grid grid-cols-[1fr_auto] items-center px-6 py-2.5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
        <span>Service & Operator</span>
        <div className="grid grid-cols-3 gap-6 text-right">
          <span className="min-w-[82px]">Next Bus</span>
          <span className="min-w-[82px]">2nd Bus</span>
          <span className="min-w-[82px]">3rd Bus</span>
        </div>
      </div>

      {/* Service Rows */}
      {filteredServices.length > 0 ? (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredServices.map((svc: BusServiceArrival) => {
            const isPinned = pinnedSet.has(svc.serviceNo);
            return (
              <li
                key={svc.serviceNo}
                className={`px-4 sm:px-6 py-4 transition-colors ${
                  isPinned
                    ? 'bg-teal-50/40 dark:bg-teal-950/20'
                    : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Left: Pin + Service Number + Operator */}
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onTogglePinService(stop.busStopCode, svc.serviceNo)}
                      aria-label={
                        isPinned
                          ? `Unpin service ${svc.serviceNo}`
                          : `Pin service ${svc.serviceNo} to top`
                      }
                      title={isPinned ? 'Unpin service' : 'Pin service to top'}
                      className={`min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl transition-colors shrink-0 ${
                        isPinned
                          ? 'text-teal-700 dark:text-teal-400'
                          : 'text-slate-300 dark:text-slate-600 hover:text-slate-500 dark:hover:text-slate-400'
                      }`}
                    >
                      <Pin
                        className={`w-4 h-4 ${isPinned ? 'fill-current' : ''}`}
                      />
                    </button>

                    <div className="min-w-[68px]">
                      <span className="font-mono tabular-nums text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                        {svc.serviceNo}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                        {svc.nextBus?.destinationName ?? 'Loop / Interchange'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {OPERATOR_NAMES[svc.operator]}
                        {isPinned ? ' · Pinned' : ''}
                      </p>
                    </div>
                  </div>

                  {/* Right: 3 Arrival Slots */}
                  <div className="grid grid-cols-3 gap-3 sm:gap-6 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800/80">
                    <EtaSlotCell slot={svc.nextBus} isPrimary />
                    <EtaSlotCell slot={svc.nextBus2} isPrimary={false} />
                    <EtaSlotCell slot={svc.nextBus3} isPrimary={false} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No bus services match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterMode('all');
              setServiceQuery('');
            }}
            className="mt-3 min-h-[40px] px-4 py-2 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
          >
            Reset service filters
          </button>
        </div>
      )}
    </section>
  );
}
