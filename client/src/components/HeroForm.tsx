import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Sparkles,
  UserRound,
} from 'lucide-react';
import {
  getTodayDmy,
  getTodayIso,
  isoToDmy,
  maskDmyInput,
  parseDmyToIso,
  validateProfileInput,
} from '../lib/dateValidation';
import { CITY_PRESETS } from '../lib/location';
import type { GenderOption, SelectedBirthplace, ValidatedMoment } from '../types/capsule';
import { BirthplaceAutocomplete } from './BirthplaceAutocomplete';

interface HeroFormProps {
  onSubmitMoment: (moment: ValidatedMoment) => void;
  isSubmitting: boolean;
  externalLocation?: string | null;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;

const GENDER_OPTIONS: readonly { value: GenderOption; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' },
];

function getDaysInMonth(year: number, monthZeroIdx: number): number {
  return new Date(Date.UTC(year, monthZeroIdx + 1, 0)).getUTCDate();
}

function getMondayStartOffset(year: number, monthZeroIdx: number): number {
  // JS getDay(): 0=Sun..6=Sat -> map to Monday=0..Sunday=6
  const day = new Date(Date.UTC(year, monthZeroIdx, 1)).getUTCDay();
  return (day + 6) % 7;
}

interface CalendarPopoverProps {
  selectedIso: string | null;
  onSelectIso: (iso: string) => void;
  onClose: () => void;
}

function CalendarPopover({ selectedIso, onSelectIso, onClose }: CalendarPopoverProps) {
  const todayIso = getTodayIso();
  const [todayYear, todayMonth, todayDay] = todayIso.split('-').map(Number);

  const initialYear = selectedIso ? Number(selectedIso.slice(0, 4)) : 2000;
  const initialMonth = selectedIso ? Number(selectedIso.slice(5, 7)) - 1 : 0;

  const [viewYear, setViewYear] = useState(
    Math.min(todayYear ?? 2026, Math.max(1900, initialYear)),
  );
  const [viewMonth, setViewMonth] = useState(Math.min(11, Math.max(0, initialMonth)));

  const yearOptions = useMemo(() => {
    const arr: number[] = [];
    for (let y = todayYear ?? 2026; y >= 1900; y--) {
      arr.push(y);
    }
    return arr;
  }, [todayYear]);

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const offset = getMondayStartOffset(viewYear, viewMonth);

  const canGoNext =
    viewYear < (todayYear ?? 2026) ||
    (viewYear === (todayYear ?? 2026) && viewMonth < (todayMonth ?? 12) - 1);
  const canGoPrev = viewYear > 1900 || viewMonth > 0;

  const goPrev = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNext = () => {
    if (!canGoNext) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Choose date of birth (DD-MM-YYYY)"
      className="tc-surface absolute right-0 top-[calc(100%+8px)] z-40 w-[304px] rounded-2xl border p-4 shadow-2xl backdrop-blur-xl"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-strong)',
      }}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={goPrev}
          disabled={!canGoPrev}
          aria-label="Previous month"
          className="tc-text-secondary flex h-8 w-8 items-center justify-center rounded-lg border disabled:opacity-35"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5">
          <select
            aria-label="Select month"
            value={viewMonth}
            onChange={(e) => setViewMonth(Number(e.target.value))}
            className="tc-input h-8 rounded-lg border px-2 text-xs font-medium"
          >
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={idx}>
                {m.slice(0, 3)}
              </option>
            ))}
          </select>

          <select
            aria-label="Select year"
            value={viewYear}
            onChange={(e) => setViewYear(Number(e.target.value))}
            className="tc-input tabular-nums h-8 rounded-lg border px-2 text-xs font-medium"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={goNext}
          disabled={!canGoNext}
          aria-label="Next month"
          className="tc-text-secondary flex h-8 w-8 items-center justify-center rounded-lg border disabled:opacity-35"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-1.5 grid grid-cols-7 text-center">
        {WEEKDAYS.map((wd) => (
          <span key={wd} className="tc-text-muted py-1 text-[11px] font-medium">
            {wd}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: offset }).map((_, i) => (
          <span key={`empty-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const iso = `${String(viewYear).padStart(4, '0')}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isFuture =
            viewYear > (todayYear ?? 2026) ||
            (viewYear === (todayYear ?? 2026) && viewMonth > (todayMonth ?? 12) - 1) ||
            (viewYear === (todayYear ?? 2026) &&
              viewMonth === (todayMonth ?? 12) - 1 &&
              day > (todayDay ?? 31));
          const isSelected = selectedIso === iso;
          const isToday = iso === todayIso;

          return (
            <button
              key={iso}
              type="button"
              disabled={isFuture}
              aria-label={`${String(day).padStart(2, '0')}-${String(viewMonth + 1).padStart(2, '0')}-${viewYear}`}
              aria-pressed={isSelected}
              onClick={() => {
                onSelectIso(iso);
                onClose();
              }}
              className="tabular-nums flex h-9 w-full items-center justify-center rounded-lg text-xs font-medium transition-[background-color,color] duration-100 disabled:cursor-not-allowed disabled:opacity-25"
              style={{
                backgroundColor: isSelected ? 'var(--cta-bg)' : 'transparent',
                color: isSelected
                  ? 'var(--cta-text)'
                  : isToday
                    ? 'var(--accent-gold)'
                    : 'var(--text-primary)',
                border: isToday && !isSelected ? '1px solid var(--accent-gold)' : '1px solid transparent',
              }}
            >
              {day}
            </button>
          );
        })}
      </div>

      <div
        className="mt-3 flex items-center justify-between border-t pt-2.5 text-[11px]"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <button
          type="button"
          onClick={() => {
            onSelectIso(todayIso);
            onClose();
          }}
          className="tc-accent-gold font-medium hover:underline"
        >
          Today ({getTodayDmy()})
        </button>
        <button
          type="button"
          onClick={onClose}
          className="tc-text-muted hover:text-[var(--text-primary)]"
        >
          Close
        </button>
      </div>
    </div>
  );
}

export function HeroForm({ onSubmitMoment, isSubmitting, externalLocation }: HeroFormProps) {
  const prefersReducedMotion = useReducedMotion();
  const [dateValue, setDateValue] = useState('');
  const [locationValue, setLocationValue] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<SelectedBirthplace | null>(null);
  const [genderValue, setGenderValue] = useState<GenderOption | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [fieldError, setFieldError] = useState<{
    field: 'date' | 'location';
    message: string;
  } | null>(null);

  const pickerWrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (externalLocation) {
      setLocationValue(externalLocation);
    }
  }, [externalLocation]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (pickerWrapperRef.current && !pickerWrapperRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [pickerOpen]);

  const parsedSelectedIso = parseDmyToIso(dateValue);

  const entrance = (delay: number) =>
    prefersReducedMotion
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          transition: { duration: 0.22, delay: 0 },
        }
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.36, delay, ease: EASE_OUT },
        };

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const validation = validateProfileInput(
      dateValue,
      locationValue,
      genderValue,
      selectedLocation,
    );
    if (!validation.ok) {
      setFieldError({ field: validation.field, message: validation.message });
      return;
    }
    setFieldError(null);
    setPickerOpen(false);
    onSubmitMoment(validation.value);
  }

  return (
    <section
      id="explore"
      aria-labelledby="hero-heading"
      className="relative px-5 pb-20 pt-16 sm:px-8 sm:pb-24 sm:pt-24 lg:pt-28"
    >
      {/* Subtle atmospheric bloom behind the hero form */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-16 -z-0 h-[420px] w-[min(760px,92vw)] -translate-x-1/2 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(167,139,250,0.16), rgba(96,165,250,0.08) 45%, transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
        <motion.h1
          id="hero-heading"
          {...entrance(0)}
          className="tc-text-primary text-balance text-[clamp(2.75rem,7.2vw,5.25rem)] font-bold leading-[0.98] tracking-[-0.04em]"
        >
          TIME CAPSULE
        </motion.h1>

        <motion.p
          {...entrance(0.1)}
          className="tc-accent-gold mt-4 font-[family-name:var(--font-display)] text-lg font-medium tracking-[-0.01em] sm:text-xl"
        >
          Your Life. Your Date. Your Universe.
        </motion.p>

        <motion.p
          {...entrance(0.18)}
          className="tc-text-muted mt-4 max-w-xl text-pretty text-base leading-relaxed sm:text-lg"
        >
          Enter your date of birth to travel through the solar system, see the Moon exactly as it
          shone on your birthday, and discover the world that welcomed you.
        </motion.p>

        <motion.div {...entrance(0.26)} className="mt-10 w-full text-left">
          <form
            noValidate
            onSubmit={handleSubmit}
            className="tc-surface relative rounded-2xl border p-5 backdrop-blur-md sm:p-7"
            style={{
              boxShadow: '0 18px 60px -24px rgba(167, 139, 250, 0.28)',
            }}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              {/* Date of birth with manual DD-MM-YYYY entry + custom calendar picker */}
              <div ref={pickerWrapperRef} className="relative">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor="capsule-dob"
                    className="tc-text-secondary flex items-center gap-1.5 text-xs font-medium"
                  >
                    <Calendar aria-hidden="true" className="tc-accent-gold h-3.5 w-3.5" />
                    Date of birth (DD-MM-YYYY)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setDateValue(getTodayDmy());
                      if (fieldError?.field === 'date') setFieldError(null);
                    }}
                    className="tc-text-muted text-[11px] underline underline-offset-4 hover:text-[var(--text-primary)]"
                  >
                    Use today
                  </button>
                </div>

                <div className="relative flex items-center">
                  <input
                    id="capsule-dob"
                    name="dob"
                    type="text"
                    inputMode="numeric"
                    autoComplete="bday"
                    placeholder="25-12-2006"
                    maxLength={10}
                    value={dateValue}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const normalized = raw.includes('/')
                        ? raw.replaceAll('/', '-')
                        : maskDmyInput(raw);
                      setDateValue(normalized.slice(0, 10));
                      if (fieldError?.field === 'date') setFieldError(null);
                    }}
                    aria-invalid={fieldError?.field === 'date'}
                    aria-describedby={
                      fieldError?.field === 'date' ? 'capsule-form-error' : 'capsule-dob-hint'
                    }
                    className="tc-input tabular-nums h-12 w-full rounded-xl border pl-3.5 pr-12 text-sm transition-[border-color] duration-150 ease-out"
                  />

                  <button
                    type="button"
                    aria-label="Open calendar picker"
                    aria-expanded={pickerOpen}
                    onClick={() => setPickerOpen((open) => !open)}
                    className="tc-text-secondary absolute right-1.5 flex h-9 w-9 items-center justify-center rounded-lg transition-[background-color,color] duration-150 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <Calendar aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>

                {pickerOpen ? (
                  <CalendarPopover
                    selectedIso={parsedSelectedIso}
                    onSelectIso={(iso) => {
                      setDateValue(isoToDmy(iso));
                      if (fieldError?.field === 'date') setFieldError(null);
                    }}
                    onClose={() => setPickerOpen(false)}
                  />
                ) : null}
              </div>

              {/* Smart optional birthplace autocomplete */}
              <BirthplaceAutocomplete
                value={locationValue}
                selectedLocation={selectedLocation}
                onTextChange={(val) => {
                  setLocationValue(val);
                  if (fieldError?.field === 'location') setFieldError(null);
                }}
                onSelectLocation={(loc) => {
                  setSelectedLocation(loc);
                  if (fieldError?.field === 'location') setFieldError(null);
                }}
                invalid={fieldError?.field === 'location'}
                errorDescribedBy={
                  fieldError?.field === 'location' ? 'capsule-form-error' : undefined
                }
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="tc-text-muted mr-1">Quick cities:</span>
              {CITY_PRESETS.slice(0, 6).map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => {
                    const [cityName, country] = city.label.split(',').map((s) => s.trim());
                    setLocationValue(city.label);
                    setSelectedLocation({
                      label: city.label,
                      name: cityName ?? city.label,
                      admin1: null,
                      country: country ?? null,
                      latitude: city.latitude,
                      longitude: city.longitude,
                      timeZone: city.timeZone,
                    });
                    if (fieldError?.field === 'location') setFieldError(null);
                  }}
                  className="tc-text-muted rounded-full border px-2.5 py-0.5 transition-[border-color,color] duration-150 ease-out hover:text-[var(--text-primary)]"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  {city.label.split(',')[0]}
                </button>
              ))}
            </div>

            {/* Optional gender selector (neutral, never used for stereotyping) */}
            <fieldset className="mt-5 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
              <legend className="tc-text-secondary mb-2 flex items-center gap-1.5 text-xs font-medium">
                <UserRound aria-hidden="true" className="tc-accent-violet h-3.5 w-3.5" />
                Gender <span className="tc-text-muted font-normal">(optional)</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {GENDER_OPTIONS.map((opt) => {
                  const selected = genderValue === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setGenderValue((curr) => (curr === opt.value ? null : opt.value))
                      }
                      className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[border-color,background-color,color,transform] duration-150 ease-out active:scale-[0.96]"
                      style={{
                        borderColor: selected ? 'var(--accent-violet)' : 'var(--border-subtle)',
                        backgroundColor: selected ? 'var(--bg-elevated)' : 'transparent',
                        color: selected ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-h-[20px] text-xs">
                {fieldError ? (
                  <p
                    id="capsule-form-error"
                    role="alert"
                    className="inline-flex items-start gap-1.5 font-medium"
                    style={{ color: 'var(--accent-danger)' }}
                  >
                    <AlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{fieldError.message}</span>
                  </p>
                ) : (
                  <p id="capsule-dob-hint" className="tc-text-muted">
                    Day-first format only:{' '}
                    <strong className="tc-text-secondary">DD-MM-YYYY</strong> · No account needed.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="tc-cta inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl px-7 text-sm font-semibold transition-[background-color,transform,opacity,box-shadow] duration-150 ease-out enabled:hover:shadow-[0_0_28px_rgba(167,139,250,0.35)] enabled:active:scale-[0.96] disabled:cursor-wait disabled:opacity-80 sm:w-auto"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Launching journey…
                  </>
                ) : (
                  <>
                    <Sparkles aria-hidden="true" className="h-4 w-4" />
                    Begin Your Journey
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </section>
  );
}
