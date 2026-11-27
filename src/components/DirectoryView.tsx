import { ArrowRight, Search, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BusStop, SingaporeRegion } from '../types/bus';

interface DirectoryViewProps {
  stops: BusStop[];
  favoriteCodes: Set<string>;
  onSelectStop: (busStopCode: string) => void;
  onToggleFavorite: (busStopCode: string) => void;
}

const REGIONS: ('All' | SingaporeRegion)[] = [
  'All',
  'Central',
  'West',
  'North',
  'North-East',
  'East',
];

export function DirectoryView({
  stops,
  favoriteCodes,
  onSelectStop,
  onToggleFavorite,
}: DirectoryViewProps) {
  const [region, setRegion] = useState<'All' | SingaporeRegion>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stops.filter((stop) => {
      if (region !== 'All' && stop.region !== region) return false;
      if (!q) return true;
      return (
        stop.busStopCode.includes(q) ||
        stop.description.toLowerCase().includes(q) ||
        stop.roadName.toLowerCase().includes(q) ||
        stop.services.some((s) => s.toLowerCase() === q)
      );
    });
  }, [region, search, stops]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Singapore Bus Stop Directory
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Browse bus interchanges and major stops by region, inspect available bus services, or open live arrival boards.
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
          {REGIONS.map((item) => {
            const active = region === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setRegion(item)}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by code, road, or bus no."
            aria-label="Filter directory stops"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
          />
        </div>
      </div>

      {/* Directory Table / List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {filtered.length > 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((stop) => {
              const isFav = favoriteCodes.has(stop.busStopCode);
              return (
                <li
                  key={stop.busStopCode}
                  className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums font-bold text-teal-700 dark:text-teal-400">
                        {stop.busStopCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{stop.roadName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{stop.region}</span>
                      {stop.mrtNearby && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{stop.mrtNearby}</span>
                        </>
                      )}
                    </div>

                    <h2 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-slate-50">
                      {stop.description}
                    </h2>

                    <p className="mt-1 font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Services: {stop.services.join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(stop.busStopCode)}
                      aria-label={
                        isFav
                          ? `Remove ${stop.description} from favorites`
                          : `Save ${stop.description} to favorites`
                      }
                      className={`min-h-[44px] min-w-[44px] px-3 rounded-xl border inline-flex items-center justify-center transition-colors ${
                        isFav
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/60 text-amber-600 dark:text-amber-400'
                          : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectStop(stop.busStopCode)}
                      className="min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-xl inline-flex items-center gap-2 whitespace-nowrap transition-colors"
                    >
                      <span>View Arrivals</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="p-10 text-center text-sm text-slate-600 dark:text-slate-400">
            No bus stops matched your filter criteria.
          </div>
        )}
      </div>
    </div>
  );
}
