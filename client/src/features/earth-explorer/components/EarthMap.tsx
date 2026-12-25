import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { ResolvedLocation } from '../../../types/astronomy';
import type { EarthquakeItem } from '../../../types/data';
import { clusterEarthquakes } from '../lib/earthCluster';
import type { SubsolarTerminatorData } from '../lib/earthTerminator';

interface EarthMapProps {
  selectedLocation: ResolvedLocation | null;
  earthquakes: readonly EarthquakeItem[];
  terminator: SubsolarTerminatorData;
  showTerminator: boolean;
  clusterEnabled: boolean;
  tileTheme: 'dark' | 'standard';
  onPickLocation: (lat: number, lon: number) => void;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function magnitudeColor(mag: number | null): string {
  if (mag === null) return '#9AA6C1';
  if (mag >= 6.0) return '#FF5C75';
  if (mag >= 4.5) return '#D9B66C';
  return '#4DA3FF';
}

function magnitudeRadius(mag: number | null): number {
  if (mag === null) return 5;
  return Math.max(5, Math.min(18, 3.2 + Math.pow(Math.max(0, mag), 1.38) * 1.15));
}

export function EarthMap({
  selectedLocation,
  earthquakes,
  terminator,
  showTerminator,
  clusterEnabled,
  tileTheme,
  onPickLocation,
}: EarthMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const [zoom, setZoom] = useState(2);
  const [tileError, setTileError] = useState(false);

  const pickRef = useRef(onPickLocation);
  pickRef.current = onPickLocation;

  // Initialize Leaflet map once
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [20, 10],
      zoom: 2,
      minZoom: 1,
      maxZoom: 18,
      worldCopyJump: true,
      scrollWheelZoom: true,
    });

    const tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
    });

    tileLayer.on('tileerror', () => {
      setTileError(true);
    });
    tileLayer.on('load', () => {
      setTileError(false);
    });
    tileLayer.addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);
    const markerGroup = L.layerGroup().addTo(map);

    map.on('zoomend', () => {
      setZoom(map.getZoom());
    });

    map.on('click', (event: L.LeafletMouseEvent) => {
      const lat = Math.max(-90, Math.min(90, event.latlng.lat));
      const wrapped = event.latlng.wrap();
      pickRef.current(lat, wrapped.lng);
    });

    mapRef.current = map;
    overlayLayerRef.current = overlayGroup;
    markerLayerRef.current = markerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      overlayLayerRef.current = null;
      markerLayerRef.current = null;
    };
  }, []);

  // Pan gently when selected location changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedLocation) return;
    map.setView([selectedLocation.latitude, selectedLocation.longitude], Math.max(map.getZoom(), 3), {
      animate: true,
      duration: 0.6,
    });
  }, [selectedLocation]);

  // Draw Day/Night terminator & subsolar marker
  useEffect(() => {
    const group = overlayLayerRef.current;
    if (!group) return;
    group.clearLayers();

    if (!showTerminator) return;

    const polyCoords: [number, number][] = terminator.nightPolygon.map((pt) => [pt.lat, pt.lng]);
    L.polygon(polyCoords, {
      color: 'rgba(139, 108, 255, 0.55)',
      weight: 1.5,
      fillColor: '#050914',
      fillOpacity: 0.36,
      interactive: false,
    }).addTo(group);

    // Terminator boundary polyline
    const lineCoords: [number, number][] = terminator.terminatorLine.map((pt) => [pt.lat, pt.lng]);
    L.polyline(lineCoords, {
      color: '#8B6CFF',
      weight: 1.75,
      opacity: 0.72,
      dashArray: '4 4',
      interactive: false,
    }).addTo(group);

    // Subsolar marker (where the Sun is directly overhead)
    L.circleMarker([terminator.subsolar.lat, terminator.subsolar.lng], {
      radius: 7,
      color: '#FFF3C4',
      weight: 2,
      fillColor: '#D9B66C',
      fillOpacity: 0.95,
    })
      .bindPopup(
        `<strong>Subsolar Point</strong><br/>Sun overhead at ${terminator.subsolar.lat.toFixed(1)}°, ${terminator.subsolar.lng.toFixed(1)}°<br/><span style="color:#9AA6C1">${escapeHtml(terminator.utcIso.slice(0, 16).replace('T', ' '))} UTC</span>`,
      )
      .addTo(group);
  }, [terminator, showTerminator]);

  // Draw selected location + earthquake markers / clusters
  useEffect(() => {
    const group = markerLayerRef.current;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();

    const clusters = clusterEarthquakes(earthquakes, zoom, clusterEnabled);

    for (const cluster of clusters) {
      if (cluster.count === 1) {
        const eq = cluster.items[0]!;
        const color = magnitudeColor(eq.magnitude);
        const radius = magnitudeRadius(eq.magnitude);
        const magText = eq.magnitude !== null ? `M ${eq.magnitude.toFixed(1)}` : 'Magnitude N/A';
        const depthText = eq.depthKm !== null ? `${eq.depthKm.toFixed(1)} km` : 'Unavailable';
        const timeText = eq.timestampIso
          ? eq.timestampIso.slice(0, 16).replace('T', ' ') + ' UTC'
          : 'Unavailable';
        const linkHtml = eq.url
          ? `<div style="margin-top:6px"><a href="${escapeHtml(eq.url)}" target="_blank" rel="noopener noreferrer" style="color:#8FC5FF;text-decoration:underline">Open USGS record</a></div>`
          : '';
        const tsunamiHtml = eq.tsunami
          ? `<div style="margin-top:4px;color:#FF9BA7;font-weight:600">Tsunami alert flag set</div>`
          : '';

        L.circleMarker([cluster.latitude, cluster.longitude], {
          radius,
          color,
          weight: 1.5,
          fillColor: color,
          fillOpacity: 0.42,
        })
          .bindPopup(
            `<strong>${escapeHtml(magText)}</strong><br/>${escapeHtml(eq.place)}<br/><span style="color:#9AA6C1">Depth: ${escapeHtml(depthText)} · ${escapeHtml(timeText)}</span>${tsunamiHtml}${linkHtml}`,
          )
          .addTo(group);
      } else {
        const color = magnitudeColor(cluster.maxMagnitude);
        const radius = Math.min(22, 11 + Math.sqrt(cluster.count) * 2.2);
        const maxLabel = cluster.maxMagnitude !== null ? `M ${cluster.maxMagnitude.toFixed(1)}` : 'N/A';

        L.circleMarker([cluster.latitude, cluster.longitude], {
          radius,
          color: '#F2F4FA',
          weight: 1.4,
          fillColor: color,
          fillOpacity: 0.58,
        })
          .bindTooltip(`${cluster.count}`, {
            permanent: true,
            direction: 'center',
            className: 'cluster-label',
          })
          .bindPopup(
            `<strong>${cluster.count} seismic events</strong><br/>Largest: ${escapeHtml(maxLabel)}<br/><span style="color:#9AA6C1">Zoom in to inspect individual records.</span>`,
          )
          .on('click', () => {
            map.setView([cluster.latitude, cluster.longitude], Math.min(10, map.getZoom() + 2), {
              animate: true,
            });
          })
          .addTo(group);
      }
    }

    if (selectedLocation) {
      L.circleMarker([selectedLocation.latitude, selectedLocation.longitude], {
        radius: 8,
        color: '#F2F4FA',
        weight: 2.25,
        fillColor: '#8B6CFF',
        fillOpacity: 0.92,
      })
        .bindPopup(
          `<strong>${escapeHtml(selectedLocation.label)}</strong><br/><span style="color:#9AA6C1">${selectedLocation.latitude.toFixed(3)}°, ${selectedLocation.longitude.toFixed(3)}°${selectedLocation.timeZone ? ` · ${escapeHtml(selectedLocation.timeZone)}` : ''}</span>`,
        )
        .addTo(group);
    }
  }, [earthquakes, zoom, clusterEnabled, selectedLocation]);

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-white/10 ${tileTheme === 'dark' ? 'osm-dark-tiles' : ''}`}>
      <div
        ref={containerRef}
        aria-label="Interactive OpenStreetMap world map with earthquake markers and solar day/night terminator"
        className="h-[420px] w-full sm:h-[480px] lg:h-[520px]"
      />
      {tileError ? (
        <div
          role="status"
          className="pointer-events-none absolute left-3 top-3 z-[500] rounded-lg border border-[#D9B66C]/40 bg-[#050914]/90 px-3 py-1.5 text-xs text-[#D9B66C]"
        >
          Some OpenStreetMap tiles failed to load. Markers and terminator remain active.
        </div>
      ) : null}
    </div>
  );
}
