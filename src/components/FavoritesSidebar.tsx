import { Clock, Star, Trash2 } from 'lucide-react';
import { BusStop, FavoriteStopEntry } from '../types/bus';

interface FavoritesSidebarProps {
  stopsByCode: Map<string, BusStop>;
  favorites: FavoriteStopEntry[];
  recentCodes: string[];
  activeStopCode: string;
  onSelectStop: (busStopCode: string) => void;
  onRemoveFavorite: (busStopCode: string) => void;
  onOpenFavoritesPage: () => void;
}

export function FavoritesSidebar({
  stopsByCode,
  favorites,
  recentCodes,
  activeStopCode,
  onSelectStop,
  onRemoveFavorite,
  onOpenFavoritesPage,
}: FavoritesSidebarProps) {
  return (
    <aside className="space-y-6 lg:sticky lg:top-6">
      {/* Saved Favorite Stops */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Star
              className="w-4 h-4 fill-amber-400 text-amber-500"
              aria-hidden="true"
            />
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
              Saved Stops
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenFavoritesPage}
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
          >
            Manage ({favorites.length})
          </button>
        </div>

        {favorites.length > 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {favorites.map((fav) => {
              const stop = stopsByCode.get(fav.busStopCode);
              const isActive = activeStopCode === fav.busStopCode;
              return (
                <li key={fav.busStopCode}>
                  <div
                    className={`flex items-center justify-between gap-2 px-4 py-2.5 transition-colors ${
                      isActive
                        ? 'bg-teal-50/70 dark:bg-teal-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectStop(fav.busStopCode)}
                      className="flex-1 text-left min-w-0 min-h-[44px] flex flex-col justify-center"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums text-xs font-bold text-teal-700 dark:text-teal-400">
                          {fav.busStopCode}
                        </span>
                        {fav.pinnedServices.length > 0 && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            · Pinned {fav.pinnedServices.join(', ')}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {fav.customLabel || stop?.description || 'Saved Bus Stop'}
                      </p>
                      {stop && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {stop.roadName}
                        </p>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveFavorite(fav.busStopCode)}
                      aria-label={`Remove ${stop?.description ?? fav.busStopCode} from favorites`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-5 py-6 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No saved stops yet. Tap Save Stop on any arrival board for 1-tap access.
            </p>
          </div>
        )}
      </div>

      {/* Recent Searches */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <Clock
            className="w-4 h-4 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
            Recent Lookups
          </h2>
        </div>

        {recentCodes.length > 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentCodes.map((code) => {
              const stop = stopsByCode.get(code);
              const isActive = activeStopCode === code;
              return (
                <li key={code}>
                  <button
                    type="button"
                    onClick={() => onSelectStop(code)}
                    className={`w-full px-5 py-2.5 min-h-[48px] flex items-center justify-between gap-3 text-left transition-colors ${
                      isActive
                        ? 'bg-teal-50/70 dark:bg-teal-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {stop?.description ?? `Stop ${code}`}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {stop?.roadName ?? 'Custom lookup'}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                      {code}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-5 py-5 text-sm text-slate-500 dark:text-slate-400">
            Your recent stop lookups will appear here.
          </div>
        )}
      </div>
    </aside>
  );
}
