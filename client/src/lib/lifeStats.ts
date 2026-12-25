export interface LifeStatsSnapshot {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  totalHours: number;
  totalMinutes: number;
  totalWeeks: number;
  estimatedHeartbeats: number;
  estimatedBreaths: number;
  earthOrbits: number;
  nextBirthdayInDays: number;
  assumptions: {
    heartRateBpm: number;
    breathRatePerMin: number;
  };
}

export const DEFAULT_HEART_RATE_BPM = 70;
export const DEFAULT_BREATH_RATE_PER_MIN = 16;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Calculates lifetime elapsed values and clearly disclosed average-rate
 * estimates from an ISO birth date (YYYY-MM-DD) relative to `now`.
 */
export function calculateLifeStats(isoDate: string, now = new Date()): LifeStatsSnapshot {
  const [by, bm, bd] = isoDate.split('-').map(Number);
  const birthYear = by ?? 2000;
  const birthMonth = bm ?? 1;
  const birthDay = bd ?? 1;

  const birthUtcMs = Date.UTC(birthYear, birthMonth - 1, birthDay, 0, 0, 0);
  const todayYear = now.getUTCFullYear();
  const todayMonth = now.getUTCMonth() + 1;
  const todayDay = now.getUTCDate();
  const todayUtcMs = Date.UTC(todayYear, todayMonth - 1, todayDay, 0, 0, 0);

  const elapsedMs = Math.max(0, todayUtcMs - birthUtcMs);
  const totalDays = Math.floor(elapsedMs / 86_400_000);
  const totalHours = totalDays * 24 + now.getUTCHours();
  const totalMinutes = totalHours * 60 + now.getUTCMinutes();
  const totalWeeks = Math.floor(totalDays / 7);

  // Calendar-accurate years, months, days accounting for month lengths & leap years
  let years = todayYear - birthYear;
  let months = todayMonth - birthMonth;
  let days = todayDay - birthDay;

  if (days < 0) {
    months -= 1;
    const prevMonthEnd = new Date(Date.UTC(todayYear, todayMonth - 1, 0));
    days += prevMonthEnd.getUTCDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) {
    years = 0;
    months = 0;
    days = 0;
  }

  // Next birthday countdown (handles 29 Feb gracefully on non-leap years as 28 Feb)
  const buildBirthdayMs = (year: number) => {
    const safeDay = birthMonth === 2 && birthDay === 29 && !isLeapYear(year) ? 28 : birthDay;
    return Date.UTC(year, birthMonth - 1, safeDay, 0, 0, 0);
  };
  let nextBdayMs = buildBirthdayMs(todayYear);
  if (nextBdayMs < todayUtcMs) {
    nextBdayMs = buildBirthdayMs(todayYear + 1);
  }
  const nextBirthdayInDays = Math.round((nextBdayMs - todayUtcMs) / 86_400_000);

  return {
    years,
    months,
    days,
    totalDays,
    totalHours,
    totalMinutes,
    totalWeeks,
    estimatedHeartbeats: totalMinutes * DEFAULT_HEART_RATE_BPM,
    estimatedBreaths: totalMinutes * DEFAULT_BREATH_RATE_PER_MIN,
    earthOrbits: Math.floor(totalDays / 365.2425),
    nextBirthdayInDays,
    assumptions: {
      heartRateBpm: DEFAULT_HEART_RATE_BPM,
      breathRatePerMin: DEFAULT_BREATH_RATE_PER_MIN,
    },
  };
}
