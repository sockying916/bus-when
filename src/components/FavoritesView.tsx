import { ArrowRight, Check, Pencil, Star, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { busService, formatArrivalMinutes, getLoadDisplay } from '../services/busService';
import { BusArrivalResponse, BusStop, FavoriteStopEntry } from '../types/bus';

interface FavoritesViewProps {
  favorites: FavoriteStopEntry[];
  stopsByCode: Map<string, BusStop>;
  tickVersion: number;
  onOpenStop: (busStopCode: string) => void;
  onRemoveFavorite: (busStopCode: string) => void;
  onRenameFavorite: (busStopCode: string, customLabel: string) => void;
  onBrowseDirectory: () => void;
}

export function FavoritesView({
  favorites,
  stopsByCode,
  tickVersion,
  onOpenStop,
  onRemoveFavorite,
  onRenameFavorite,
  onBrowseDirectory,
}: FavoritesViewProps) {
  const [previews, setPreviews] = useState<Record<string, BusArrivalResponse>>({});
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadAllPreviews() {
      const entries = await Promise.all(
        favorites.map(async (fav) => {
          const data = await busService.getArrivals(fav.busStopCode);
          return [fav.busStopCode, data] as const;
        }),
      );
      if (cancelled) return;
      const next: Record<string, BusArrivalResponse> = {};
      for (const [code, data] of entries) {
        if (data) next[code] = data;
      }
      setPreviews(next);
    }

    if (favorites.length > 0) {
      loadAllPreviews();
    } else {
      setPreviews({});
    }

    return () => {
      cancelled = true;
    };
  }, [favorites, tickVersion]);

  function startEdit(fav: FavoriteStopEntry, defaultTitle: string) {
    setEditingCode(fav.busStopCode);
    setDraftLabel(fav.customLabel || defaultTitle);
  }

  function saveEdit(busStopCode: string) {
    onRenameFavorite(busStopCode, draftLabel.trim());
    setEditingCode(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Saved Bus Stops
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Quick-access live timings for your regular Singapore commutes, persisted locally in your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={onBrowseDirectory}
          className="min-h-[44px] px-4 py-2 text-sm font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl self-start sm:self-auto whitespace-nowrap"
        >
          Browse Stop Directory
        </button>
      </div>

      {favorites.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <Star className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-slate-50">
            No favorite bus stops saved yet
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Search any 5-digit bus stop code or explore the directory and tap Save Stop to pin your daily routes here.
          </p>
          <button
            type="button"
            onClick={onBrowseDirectory}
            className="mt-5 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl"
          >
            Explore Singapore Stops
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {favorites.map((fav) => {
            const stop = stopsByCode.get(fav.busStopCode);
            const preview = previews[fav.busStopCode];
            const pinnedSet = new Set(fav.pinnedServices);

            // Show pinned services first, otherwise first 4 services
            const previewServices = preview
              ? [...preview.services]
                  .sort((a, b) => {
                    const ap = pinnedSet.has(a.serviceNo) ? 0 : 1;
                    const bp = pinnedSet.has(b.serviceNo) ? 0 : 1;
                    return ap - bp;
                  })
                  .slice(0, 4)
              : [];

            const isEditing = editingCode === fav.busStopCode;
            const displayTitle =
              fav.customLabel || stop?.description || `Bus Stop ${fav.busStopCode}`;

            return (
              <article
                key={fav.busStopCode}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums font-bold text-teal-700 dark:text-teal-400">
                          {fav.busStopCode}
                        </span>
                        {stop && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{stop.roadName}</span>
                          </>
                        )}
                      </p>

                      {isEditing ? (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="text"
                            value={draftLabel}
                            onChange={(e) => setDraftLabel(e.target.value)}
                            aria-label="Custom stop label"
                            className="flex-1 min-h-[40px] px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() => saveEdit(fav.busStopCode)}
                            aria-label="Save nickname"
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-teal-700 text-white"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCode(null)}
                            aria-label="Cancel rename"
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-50 truncate">
                          {displayTitle}
                        </h2>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(fav, displayTitle)}
                          aria-label={`Rename ${displayTitle}`}
                          title="Rename stop"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveFavorite(fav.busStopCode)}
                          aria-label={`Remove ${displayTitle} from favorites`}
                          title="Remove favorite"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Quick Next-Bus Preview List */}
                  {previewServices.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 dark:border-slate-800 pt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
                      {previewServices.map((svc) => {
                        const eta = formatArrivalMinutes(svc.nextBus?.estimatedArrival);
                        const load = svc.nextBus
                          ? getLoadDisplay(svc.nextBus.load)
                          : null;
                        return (
                          <div
                            key={svc.serviceNo}
                            className="py-2 flex items-center justify-between gap-3 text-sm"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 w-12 shrink-0">
                                {svc.serviceNo}
                              </span>
                              <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {svc.nextBus?.destinationName}
                              </span>
                            </div>

                            <div className="flex items-baseline gap-2.5 shrink-0">
                              {load && (
                                <span className={`text-xs font-medium ${load.toneClass}`}>
                                  {load.shortLabel}
                                </span>
                              )}
                              <span
                                className={`font-mono tabular-nums font-bold w-14 text-right ${
                                  eta.isArriving
                                    ? 'text-teal-700 dark:text-teal-400'
                                    : 'text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {eta.label}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenStop(fav.busStopCode)}
                  className="w-full min-h-[44px] px-4 py-2.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-between transition-colors"
                >
                  <span>Open Full Arrival Board</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
