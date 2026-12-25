import { z } from 'zod';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function getTodayUtcIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isValidIsoCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const parts = value.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }

  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

export const isoDateSchema = z
  .string()
  .trim()
  .refine(isValidIsoCalendarDate, 'Date must be a valid calendar date in YYYY-MM-DD format.')
  .refine((val) => val >= '1900-01-01', 'Date must be on or after 1900-01-01.')
  .refine((val) => val <= getTodayUtcIso(), 'Date cannot be in the future.');

export const geocodeQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, 'Location query must be at least 2 characters.')
    .max(120, 'Location query must be 120 characters or fewer.'),
  count: z.coerce.number().int().min(1).max(8).default(6),
});

export const musicQuerySchema = z.object({
  year: z.coerce.number().int().min(1900, 'Year must be 1900 or later.').max(new Date().getUTCFullYear(), 'Year cannot be in the future.'),
});

export const weatherQuerySchema = z.object({
  date: isoDateSchema,
  lat: z.coerce.number().finite().min(-90, 'Latitude must be between -90 and 90.').max(90, 'Latitude must be between -90 and 90.'),
  lon: z.coerce.number().finite().min(-180, 'Longitude must be between -180 and 180.').max(180, 'Longitude must be between -180 and 180.'),
});

export const nasaQuerySchema = z.object({
  date: isoDateSchema,
});

export const wikiImageQuerySchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Title must be at least 2 characters.')
    .max(100, 'Title must be 100 characters or fewer.')
    .regex(/^[A-Za-z0-9 _()'’.-]+$/, 'Unsupported characters in title.'),
});

export const historyQuerySchema = z.object({
  date: isoDateSchema,
});

export const earthquakesQuerySchema = z
  .object({
    date: isoDateSchema,
    lat: z.coerce.number().finite().min(-90).max(90).optional(),
    lon: z.coerce.number().finite().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().finite().min(50).max(5000).optional(),
    minMagnitude: z.coerce.number().finite().min(0).max(9).optional(),
  })
  .refine(
    (data) => (data.lat === undefined) === (data.lon === undefined),
    'Both lat and lon must be provided together when filtering geographically.',
  );
