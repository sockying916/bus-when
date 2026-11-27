import { ArrowRight, Search, Star, X } from 'lucide-react';
import { FormEvent, KeyboardEvent, RefObject, useEffect, useState } from 'react';
import { busService } from '../services/busService';
import { BusStop } from '../types/bus';

interface SearchBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  activeStopCode: string;
  favoriteCodes: Set<string>;
  onSelectStop: (busStopCode: string) => void;
  onToggleFavorite: (busStopCode: string) => void;
}

const QUICK_SAMPLE_STOPS = [
  { code: '09048', label: 'Orchard Stn' },
  { code: '03218', label: 'Raffles Quay' },
  { code: '14141', label: 'VivoCity' },
  { code: '28009', label: 'Jurong East' },
  { code: '75009', label: 'Tampines' },
  { code: '95009', label: 'Changi T2' },
];

export function SearchBar({
  inputRef,
  activeStopCode,
  favoriteCodes,
  onSelectStop,
  onToggleFavorite,
}: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BusStop[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  useEffect(() => {
    let active = true;
    busService.searchStops(query).then((matches) => {
      if (!active) return;
      setResults(matches.slice(0, 7));
      setHighlightedIndex(0);
    });
    return () => {
      active = false;
    };
  }, [query]);

  const trimmed = query.trim();
  const isFiveDigitCode = /^\d{5}$/.test(trimmed);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!trimmed) return;

    if (isFiveDigitCode) {
      onSelectStop(trimmed);
      setIsOpen(false);
      return;
    }

    if (results.length > 0) {
      const target = results[highlightedIndex] ?? results[0];
      onSelectStop(target.busStopCode);
      setQuery('');
      setIsOpen(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (!isOpen || results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  }

  return (
    <section aria-label="Search Bus Stop" className="relative">
      <form onSubmit={handleSubmit} className="relative">
        <div className="flex items-stretch gap-2">
          <div className="relative flex-1">
            <Search
              className="w-5 h-5 text-slate-400 dark:text-slate-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              inputMode="search"
              value={query}
              onFocus={() => setIsOpen(true)}
              onBlur={() => {
                // Delay close slightly so clicks inside dropdown register cleanly
                setTimeout(() => setIsOpen(false), 160);
              }}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Enter 5-digit stop code (e.g. 09048), stop name, road, or bus no."
              aria-label="Search by 5-digit bus stop code, stop name, road, or service number"
              aria-expanded={isOpen}
              aria-autocomplete="list"
              className="w-full min-h-[48px] pl-11 pr-11 py-3 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-xl text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="min-h-[48px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            <span>Check Stop</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Autocomplete Dropdown */}
        {isOpen && (query.trim().length > 0 || results.length > 0) && (
          <div
            role="listbox"
            className="absolute left-0 right-0 mt-2 z-30 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-lg overflow-hidden"
          >
            {results.length > 0 ? (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {results.map((stop, idx) => {
                  const isHighlighted = idx === highlightedIndex;
                  const isFav = favoriteCodes.has(stop.busStopCode);
                  return (
                    <li key={stop.busStopCode}>
                      <div
                        className={`flex items-center justify-between gap-3 px-4 min-h-[52px] py-2.5 transition-colors ${
                          isHighlighted
                            ? 'bg-slate-50 dark:bg-slate-800/70'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            onSelectStop(stop.busStopCode);
                            setQuery('');
                            setIsOpen(false);
                          }}
                          className="flex-1 flex items-center gap-3 text-left min-w-0 min-h-[44px]"
                        >
                          <span className="font-mono tabular-nums text-sm font-bold text-teal-700 dark:text-teal-400 shrink-0 w-14">
                            {stop.busStopCode}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {stop.description}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {stop.roadName} · {stop.services.length} services
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            onToggleFavorite(stop.busStopCode);
                          }}
                          aria-label={
                            isFav
                              ? `Remove ${stop.description} from favorites`
                              : `Save ${stop.description} to favorites`
                          }
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-amber-500 transition-colors shrink-0"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              isFav
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-4 py-4 flex items-center justify-between gap-4">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {isFiveDigitCode
                    ? `Press Check Stop to look up code ${trimmed}.`
                    : `No matching stops for "${trimmed}" in preview directory.`}
                </p>
                {isFiveDigitCode && (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSelectStop(trimmed);
                      setIsOpen(false);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold bg-teal-700 text-white rounded-lg whitespace-nowrap shrink-0"
                  >
                    Lookup {trimmed}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </form>

      {/* Quick-access Singapore Stop Codes */}
      <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
          Quick lookup:
        </span>
        {QUICK_SAMPLE_STOPS.map((item) => {
          const isActive = activeStopCode === item.code;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => onSelectStop(item.code)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors ${
                isActive
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600/40 dark:border-teal-500/50 text-teal-800 dark:text-teal-300 font-semibold'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <span className="font-mono tabular-nums">{item.code}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
