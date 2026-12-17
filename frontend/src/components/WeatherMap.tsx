import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import type { Location } from '../types';
import { CloseIcon } from './icons';

interface WeatherMapProps {
  locations: Location[];
  expanded?: boolean;
}

function FitLocations({ locations }: { locations: Location[] }) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
    if (locations.length === 0) return;
    if (locations.length === 1) {
      map.setView([locations[0].latitude, locations[0].longitude], 12);
      return;
    }

    const bounds = L.latLngBounds(
      locations.map((location) => [location.latitude, location.longitude] as [number, number]),
    );
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
  }, [locations, map]);

  return null;
}

function formatTemperature(value: number | null): string {
  return typeof value === 'number' && Number.isFinite(value) ? `${Math.round(value)}°` : '--';
}

function temperatureIcon(value: number | null) {
  return L.divIcon({
    className: 'weather-map-marker',
    html: `<span class="weather-map-marker__label">${formatTemperature(value)}</span><span class="weather-map-marker__dot"></span>`,
    iconSize: [68, 48],
    iconAnchor: [34, 48],
  });
}

function MapView({ locations, expanded = false }: WeatherMapProps) {
  const markers = useMemo(
    () =>
      locations.map((location) => ({
        location,
        icon: temperatureIcon(location.weather.temperature_c),
      })),
    [locations],
  );

  return (
    <MapContainer
      center={[1.3521, 103.8198]}
      zoom={11}
      zoomControl={expanded}
      scrollWheelZoom={expanded}
      className="h-full w-full"
      key={expanded ? 'expanded-weather-map' : 'dashboard-weather-map'}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {markers.map(({ location, icon }) => (
        <Marker
          key={location.id}
          position={[location.latitude, location.longitude]}
          icon={icon}
          title={`${location.weather.area || 'Saved location'}: ${formatTemperature(location.weather.temperature_c)}`}
          alt={`${location.weather.area || 'Saved location'}, ${formatTemperature(location.weather.temperature_c)}`}
          keyboard
        />
      ))}
      <FitLocations locations={locations} />
    </MapContainer>
  );
}

export function WeatherMap({ locations }: { locations: Location[] }) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [expanded]);

  return (
    <section className="overflow-hidden rounded-2xl border border-white/15 bg-white/[0.08] p-3 backdrop-blur-xl sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
          Weather Map
        </h2>
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="rounded-full border border-white/20 bg-slate-900/30 px-3 py-1.5 text-xs font-medium text-white/90 hover:bg-slate-900/45"
          aria-label="Expand weather map to fullscreen"
        >
          Expand
        </button>
      </div>
      <div className="weather-map-frame h-56 overflow-hidden rounded-xl sm:h-72">
        <MapView locations={locations} />
      </div>

      {expanded && (
        <div
          className="fixed inset-0 z-[1000] bg-slate-100"
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen weather map"
        >
          <MapView locations={locations} expanded />
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="absolute right-4 top-4 z-[1001] rounded-full border border-white/30 bg-slate-900/75 px-4 py-2 text-sm font-medium text-white shadow-lg backdrop-blur hover:bg-slate-900"
          >
            <span className="flex items-center gap-2">
              <CloseIcon className="h-4 w-4" />
              Close
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
