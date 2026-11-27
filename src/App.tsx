/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiGuideView } from './components/ApiGuideView';
import { ArrivalBoard } from './components/ArrivalBoard';
import { DirectoryView } from './components/DirectoryView';
import { FavoritesSidebar } from './components/FavoritesSidebar';
import { FavoritesView } from './components/FavoritesView';
import { AppTab, Header } from './components/Header';
import { SearchBar } from './components/SearchBar';
import {
  DEFAULT_FAVORITE_CODES,
  SINGAPORE_BUS_STOPS,
} from './data/singaporeBusStops';
import { useLocalStorage } from './hooks/useLocalStorage';
import { busService } from './services/busService';
import { BusArrivalResponse, BusStop, FavoriteStopEntry } from './types/bus';

const INITIAL_FAVORITES: FavoriteStopEntry[] = DEFAULT_FAVORITE_CODES.map(
  (code) => ({
    busStopCode: code,
    pinnedServices: code === '09048' ? ['190', '14'] : [],
    addedAt: new Date().toISOString(),
  }),
);

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('arrivals');
  const [activeStopCode, setActiveStopCode] = useState<string>('09048');
  const [arrivalData, setArrivalData] = useState<BusArrivalResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [tickVersion, setTickVersion] = useState<number>(0);

  const [favorites, setFavorites] = useLocalStorage<FavoriteStopEntry[]>(
    'bustime_sg_favorites_v1',
    INITIAL_FAVORITES,
  );
  const [recentCodes, setRecentCodes] = useLocalStorage<string[]>(
    'bustime_sg_recents_v1',
    ['09048', '03218', '14141'],
  );
  const [isDark, setIsDark] = useLocalStorage<boolean>(
    'bustime_sg_dark_mode',
    false,
  );

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const stopsByCode = useMemo(() => {
    const map = new Map<string, BusStop>();
    for (const stop of SINGAPORE_BUS_STOPS) {
      map.set(stop.busStopCode, stop);
    }
    return map;
  }, []);

  const favoriteCodes = useMemo(
    () => new Set(favorites.map((item) => item.busStopCode)),
    [favorites],
  );

  const activeFavorite = useMemo(
    () => favorites.find((item) => item.busStopCode === activeStopCode),
    [favorites, activeStopCode],
  );

  const fetchArrivals = useCallback(
    async (code: string, isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const result = await busService.getArrivals(code);
        setArrivalData(result);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    fetchArrivals(activeStopCode);
  }, [activeStopCode, fetchArrivals]);

  // Auto-refresh arrival timings every 20 seconds (matches LTA DataMall v3 cadence)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setTickVersion((prev) => prev + 1);
      if (activeTab === 'arrivals') {
        busService.getArrivals(activeStopCode).then((result) => {
          setArrivalData(result);
        });
      }
    }, 20000);

    return () => window.clearInterval(timer);
  }, [activeStopCode, activeTab]);

  const handleSelectStop = useCallback(
    (code: string) => {
      const cleaned = code.trim();
      if (!cleaned) return;
      setActiveStopCode(cleaned);
      setActiveTab('arrivals');
      setRecentCodes((prev) =>
        [cleaned, ...prev.filter((item) => item !== cleaned)].slice(0, 6),
      );
    },
    [setRecentCodes],
  );

  const handleToggleFavorite = useCallback(
    (code: string) => {
      setFavorites((prev) => {
        const exists = prev.some((item) => item.busStopCode === code);
        if (exists) {
          return prev.filter((item) => item.busStopCode !== code);
        }
        return [
          {
            busStopCode: code,
            pinnedServices: [],
            addedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    [setFavorites],
  );

  const handleRemoveFavorite = useCallback(
    (code: string) => {
      setFavorites((prev) => prev.filter((item) => item.busStopCode !== code));
    },
    [setFavorites],
  );

  const handleRenameFavorite = useCallback(
    (code: string, customLabel: string) => {
      setFavorites((prev) =>
        prev.map((item) =>
          item.busStopCode === code ? { ...item, customLabel } : item,
        ),
      );
    },
    [setFavorites],
  );

  const handleTogglePinService = useCallback(
    (code: string, serviceNo: string) => {
      setFavorites((prev) => {
        const existing = prev.find((item) => item.busStopCode === code);
        if (!existing) {
          return [
            {
              busStopCode: code,
              pinnedServices: [serviceNo],
              addedAt: new Date().toISOString(),
            },
            ...prev,
          ];
        }

        const hasPinned = existing.pinnedServices.includes(serviceNo);
        const nextPinned = hasPinned
          ? existing.pinnedServices.filter((s) => s !== serviceNo)
          : [...existing.pinnedServices, serviceNo];

        return prev.map((item) =>
          item.busStopCode === code
            ? { ...item, pinnedServices: nextPinned }
            : item,
        );
      });
    },
    [setFavorites],
  );

  const handleFocusSearch = useCallback(() => {
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F8FA] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors pb-20 lg:pb-10">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onFocusSearch={handleFocusSearch}
        favoritesCount={favorites.length}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'arrivals' && (
          <div className="space-y-6">
            <SearchBar
              inputRef={searchInputRef}
              activeStopCode={activeStopCode}
              favoriteCodes={favoriteCodes}
              onSelectStop={handleSelectStop}
              onToggleFavorite={handleToggleFavorite}
            />

            <div className="grid grid-cols-1 lg:grid-cols-[330px_1fr] gap-6 items-start">
              <div className="order-2 lg:order-1">
                <FavoritesSidebar
                  stopsByCode={stopsByCode}
                  favorites={favorites}
                  recentCodes={recentCodes}
                  activeStopCode={activeStopCode}
                  onSelectStop={handleSelectStop}
                  onRemoveFavorite={handleRemoveFavorite}
                  onOpenFavoritesPage={() => setActiveTab('favorites')}
                />
              </div>

              <div className="order-1 lg:order-2 min-w-0">
                <ArrivalBoard
                  busStopCode={activeStopCode}
                  arrivalData={arrivalData}
                  isLoading={isLoading}
                  isRefreshing={isRefreshing}
                  isFavorite={favoriteCodes.has(activeStopCode)}
                  pinnedServices={activeFavorite?.pinnedServices ?? []}
                  isDark={isDark}
                  onToggleTheme={() => setIsDark((prev) => !prev)}
                  onRefresh={() => fetchArrivals(activeStopCode, true)}
                  onToggleFavorite={handleToggleFavorite}
                  onTogglePinService={handleTogglePinService}
                  onSelectFallbackStop={handleSelectStop}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'favorites' && (
          <FavoritesView
            favorites={favorites}
            stopsByCode={stopsByCode}
            tickVersion={tickVersion}
            onOpenStop={handleSelectStop}
            onRemoveFavorite={handleRemoveFavorite}
            onRenameFavorite={handleRenameFavorite}
            onBrowseDirectory={() => setActiveTab('directory')}
          />
        )}

        {activeTab === 'directory' && (
          <DirectoryView
            stops={SINGAPORE_BUS_STOPS}
            favoriteCodes={favoriteCodes}
            onSelectStop={handleSelectStop}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeTab === 'api' && <ApiGuideView />}
      </main>
    </div>
  );
}
