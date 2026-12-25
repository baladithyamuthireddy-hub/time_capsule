import type { DateValidationResult, GenderOption, SelectedBirthplace } from '../types/capsule.ts';

export const MIN_DATE_ISO = '1900-01-01';
export const MAX_LOCATION_LENGTH = 120;

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_DATE_PATTERN = /^(\d{2})[-/](\d{2})[-/](\d{4})$/;
const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;
const VALID_GENDERS = new Set<GenderOption>(['male', 'female', 'prefer-not-to-say']);

export function getTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDmy(): string {
  return isoToDmy(getTodayIso());
}

function isValidYmd(year: number, month: number, day: number): boolean {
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

/** Converts YYYY-MM-DD to user-facing DD-MM-YYYY. */
export function isoToDmy(isoDate: string): string {
  const match = ISO_DATE_PATTERN.exec(isoDate.trim());
  if (!match) return isoDate;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/**
 * Strictly parses DD-MM-YYYY (or DD/MM/YYYY) into ISO YYYY-MM-DD.
 * Rejects American MM-DD-YYYY guesses such as 12-25-2006 (month 25 invalid).
 */
export function parseDmyToIso(rawDmy: string): string | null {
  const trimmed = rawDmy.trim();
  const match = DMY_DATE_PATTERN.exec(trimmed);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (!isValidYmd(year, month, day)) {
    return null;
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Formats ISO YYYY-MM-DD as unambiguous day-first prose, e.g. "Monday, 25 December 2006". */
export function formatIsoDateForDisplay(isoDate: string): string {
  const match = ISO_DATE_PATTERN.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** Formats any ISO timestamp into DD-MM-YYYY. */
export function formatTimestampToDmy(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  return `${day}-${month}-${year}`;
}

/** Progressive mask helper: turns typed digits like "25122006" into "25-12-2006". */
export function maskDmyInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}

export function calculateAgeSummary(isoDate: string, todayIso = getTodayIso()): {
  years: number;
  totalDays: number;
} {
  const birthMs = Date.parse(`${isoDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const totalDays = Math.max(0, Math.floor((todayMs - birthMs) / 86_400_000));

  const [by, bm, bd] = isoDate.split('-').map(Number);
  const [ty, tm, td] = todayIso.split('-').map(Number);
  let years = (ty ?? 0) - (by ?? 0);
  if ((tm ?? 0) < (bm ?? 0) || ((tm ?? 0) === (bm ?? 0) && (td ?? 0) < (bd ?? 0))) {
    years -= 1;
  }

  return { years: Math.max(0, years), totalDays };
}

export function validateProfileInput(
  rawDmyDate: string,
  rawLocation: string,
  rawGender?: GenderOption | null,
  selectedLocation?: SelectedBirthplace | null,
): DateValidationResult {
  const trimmedDate = rawDmyDate.trim();
  const trimmedLocation = rawLocation.trim();
  const todayIso = getTodayIso();

  if (trimmedDate.length === 0) {
    return {
      ok: false,
      field: 'date',
      message: 'Please enter your date of birth in DD-MM-YYYY format (for example, 25-12-2006).',
    };
  }

  const isoDate = parseDmyToIso(trimmedDate);
  if (!isoDate) {
    return {
      ok: false,
      field: 'date',
      message:
        'Please enter a valid DD-MM-YYYY date (day first, then month — e.g. 25-12-2006). MM-DD-YYYY is not accepted.',
    };
  }

  if (isoDate < MIN_DATE_ISO) {
    return {
      ok: false,
      field: 'date',
      message: 'Our cosmic archive begins on 01-01-1900. Please choose that date or later.',
    };
  }

  if (isoDate > todayIso) {
    return {
      ok: false,
      field: 'date',
      message: `Birth dates cannot be in the future. Choose ${getTodayDmy()} or earlier.`,
    };
  }

  if (trimmedLocation.length > MAX_LOCATION_LENGTH) {
    return {
      ok: false,
      field: 'location',
      message: `Please keep birthplace under ${MAX_LOCATION_LENGTH} characters.`,
    };
  }

  if (trimmedLocation.length > 0 && CONTROL_CHAR_PATTERN.test(trimmedLocation)) {
    return {
      ok: false,
      field: 'location',
      message: 'Please remove unsupported control characters from birthplace.',
    };
  }

  const gender: GenderOption | null =
    rawGender && VALID_GENDERS.has(rawGender) ? rawGender : null;

  return {
    ok: true,
    value: {
      isoDate,
      dmyDate: isoToDmy(isoDate),
      formattedDate: formatIsoDateForDisplay(isoDate),
      location: selectedLocation?.label ?? (trimmedLocation.length > 0 ? trimmedLocation : null),
      selectedLocation: selectedLocation ?? null,
      gender,
    },
  };
}
