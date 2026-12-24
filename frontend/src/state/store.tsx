import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  listLocations,
  createLocation,
  deleteLocation,
  refreshLocation,
  logInteraction,
} from '../api';
import type { CreateLocationPayload, Location, ProviderProps, StoreValue } from '../types';

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: ProviderProps) {
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshingId, setRefreshingId] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const attemptedWeatherRefreshes = useRef(new Set<number>());

  const load = useCallback(async (): Promise<Location[]> => {
    try {
      const data = await listLocations();
      setLocations(data.locations);
      setError(null);
      return data.locations;
    } catch (err) {
      setError(err);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load-on-mount syncs API → React state
    load().then((next) => {
      if (next.length > 0) setSelectedId((current) => current ?? next[0].id);
    });
  }, [load]);

  const effectiveSelectedId = (() => {
    if (locations.length === 0) return null;
    return locations.some((l) => l.id === selectedId) ? selectedId : locations[0].id;
  })();

  const create = useCallback(
    async (payload: CreateLocationPayload) => {
      setError(null);
      const metadata = payload.reuseNearestArea
        ? { source: 'browser_geolocation' }
        : { latitude: payload.latitude, longitude: payload.longitude };
      logInteraction('location_create_submitted', metadata);
      try {
        const created = await createLocation(payload);
        const next = await load();
        const targetId = created?.id ?? next[next.length - 1]?.id;
        if (targetId) {
          attemptedWeatherRefreshes.current.add(targetId);
          setSelectedId(targetId);
        }
        setIsAdding(false);
        logInteraction('location_created', {
          locationId: targetId,
          ...(payload.reuseNearestArea
            ? { source: 'browser_geolocation' }
            : { latitude: created.latitude, longitude: created.longitude }),
        });
        return created;
      } catch (err) {
        setError(err);
        logInteraction('location_create_failed', {
          ...(payload.reuseNearestArea
            ? { source: 'browser_geolocation' }
            : { latitude: payload.latitude, longitude: payload.longitude }),
          error: err instanceof Error ? err.message : 'Unknown error',
        });
        throw err;
      }
    },
    [load],
  );

  const refresh = useCallback(
    async (id: number) => {
      setRefreshingId(id);
      setError(null);
      logInteraction('location_refresh_clicked', { locationId: id });
      try {
        await refreshLocation(id);
        await load();
        logInteraction('location_refreshed', { locationId: id });
      } catch (err) {
        setError(err);
        logInteraction('location_refresh_failed', {
          locationId: id,
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      } finally {
        setRefreshingId(null);
      }
    },
    [load],
  );

  useEffect(() => {
    if (isLoading || effectiveSelectedId === null) return;
    const selected = locations.find((location) => location.id === effectiveSelectedId);
    if (!selected) return;
    const weather = selected.weather;
    const hasMissingMetric = [
      weather.temperature_c,
      weather.humidity_percent,
      weather.rainfall_mm,
      weather.wind_speed_knots,
      weather.wind_direction_degrees,
      weather.uv_index,
      weather.psi_twenty_four_hourly,
      weather.pm25_one_hourly,
    ].some((value) => value === null);
    if (
      !hasMissingMetric &&
      weather.air_quality_region !== null &&
      weather.daily_forecast.length > 0
    )
      return;
    if (attemptedWeatherRefreshes.current.has(selected.id)) return;

    attemptedWeatherRefreshes.current.add(selected.id);
    void refresh(selected.id);
  }, [effectiveSelectedId, isLoading, locations, refresh]);

  const remove = useCallback(
    async (id: number) => {
      setError(null);
      try {
        await deleteLocation(id);
        const next = await load();
        if (selectedId === id) setSelectedId(next[0]?.id ?? null);
      } catch (err) {
        setError(err);
        throw err;
      }
    },
    [load, selectedId],
  );

  const value: StoreValue = {
    locations,
    selectedId: effectiveSelectedId,
    isAdding,
    isLoading,
    refreshingId,
    error,
    select: setSelectedId,
    setAdding: (nextIsAdding) => {
      setIsAdding(nextIsAdding);
      if (nextIsAdding) logInteraction('location_form_opened');
    },
    create,
    remove,
    refresh,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function useSelectedLocation(): Location | null {
  const { locations, selectedId } = useStore();
  return locations.find((l) => l.id === selectedId) ?? null;
}
