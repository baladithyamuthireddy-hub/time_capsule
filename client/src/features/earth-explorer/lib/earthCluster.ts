import type { EarthquakeItem } from '../../../types/data.ts';

export interface EarthquakeCluster {
  id: string;
  latitude: number;
  longitude: number;
  count: number;
  maxMagnitude: number | null;
  items: EarthquakeItem[];
}

export function getClusterCellSizeDeg(zoom: number): number {
  if (zoom <= 2) return 22;
  if (zoom <= 3) return 14;
  if (zoom <= 4) return 8;
  if (zoom <= 5) return 4;
  if (zoom <= 6) return 2;
  return 0.75;
}

/**
 * Lightweight, deterministic spatial grid clusterer so dense seismic catalogs
 * remain clean and fast without requiring extra third-party Leaflet plugins.
 */
export function clusterEarthquakes(
  items: readonly EarthquakeItem[],
  zoom: number,
  enabled = true,
): EarthquakeCluster[] {
  const validItems = items.filter(
    (item): item is EarthquakeItem & { latitude: number; longitude: number } =>
      item.latitude !== null && item.longitude !== null,
  );

  if (!enabled || zoom >= 7) {
    return validItems.map((item) => ({
      id: item.id,
      latitude: item.latitude,
      longitude: item.longitude,
      count: 1,
      maxMagnitude: item.magnitude,
      items: [item],
    }));
  }

  const cellDeg = getClusterCellSizeDeg(zoom);
  const buckets = new Map<string, (EarthquakeItem & { latitude: number; longitude: number })[]>();

  for (const item of validItems) {
    const gx = Math.floor((item.longitude + 180) / cellDeg);
    const gy = Math.floor((item.latitude + 90) / cellDeg);
    const key = `${gx}:${gy}`;
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.push(item);
    } else {
      buckets.set(key, [item]);
    }
  }

  const clusters: EarthquakeCluster[] = [];
  for (const [key, bucket] of buckets.entries()) {
    let sumLat = 0;
    let sumLon = 0;
    let maxMag: number | null = null;
    for (const eq of bucket) {
      sumLat += eq.latitude;
      sumLon += eq.longitude;
      if (eq.magnitude !== null && (maxMag === null || eq.magnitude > maxMag)) {
        maxMag = eq.magnitude;
      }
    }

    clusters.push({
      id: bucket.length === 1 ? bucket[0]!.id : `cluster-${key}`,
      latitude: sumLat / bucket.length,
      longitude: sumLon / bucket.length,
      count: bucket.length,
      maxMagnitude: maxMag,
      items: bucket,
    });
  }

  return clusters;
}

export function extractRoughRegion(place: string): string {
  const parts = place.split(',');
  const last = parts[parts.length - 1]?.trim();
  if (last && last.length > 0 && last.length <= 36) {
    return last;
  }
  const ofIdx = place.toLowerCase().lastIndexOf(' of ');
  if (ofIdx !== -1) {
    const tail = place.slice(ofIdx + 4).trim();
    if (tail.length > 0 && tail.length <= 36) return tail;
  }
  return 'Other / Open ocean';
}
