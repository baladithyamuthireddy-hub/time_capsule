import { CalendarDays, ExternalLink, Loader2 } from 'lucide-react';
import type { AsyncSectionState, BirthdayDiscoveryResponse } from '../types/data';

interface IndianCultureSectionProps {
  dmyDate: string;
  discoveryState: AsyncSectionState<BirthdayDiscoveryResponse>;
}

const KIND_LABELS = {
  national: 'National observance',
  cultural: 'Cultural observance',
  international: 'Also observed globally',
} as const;

export function IndianCultureSection({ dmyDate, discoveryState }: IndianCultureSectionProps) {
  return (
    <section
      id="indian-culture"
      aria-labelledby="indian-culture-heading"
      className="tc-divider border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="max-w-2xl">
          <p className="tc-accent-gold inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.18em] uppercase">
            <CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />
            Optional Calendar Context
          </p>
          <h2
            id="indian-culture-heading"
            className="tc-text-primary mt-2.5 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
          >
            YOUR BIRTHDAY IN INDIAN CULTURE
          </h2>
          <p className="tc-text-muted mt-3 text-sm leading-relaxed">
            India’s official National Calendar (Saka Era) alongside verified fixed-date
            observances.
          </p>
        </div>

        {discoveryState.status === 'loading' || discoveryState.status === 'idle' ? (
          <div className="tc-text-muted flex items-center gap-2.5 py-4 text-sm">
            <Loader2 aria-hidden="true" className="tc-accent-gold h-4 w-4 animate-spin" />
            Computing Indian National Calendar date…
          </div>
        ) : discoveryState.status === 'error' ? (
          <p className="tc-text-muted text-sm">
            Indian calendar context is temporarily unavailable.
          </p>
        ) : (
          <div
            className="tc-surface overflow-hidden rounded-2xl border"
            style={{ borderColor: 'rgba(245, 213, 138, 0.28)' }}
          >
            <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-[minmax(0,280px)_1fr] md:items-start">
              {/* Calendar-inspired Saka date plate */}
              <div
                className="flex flex-col items-start rounded-xl border p-5"
                style={{
                  borderColor: 'rgba(245, 213, 138, 0.35)',
                  background:
                    'linear-gradient(155deg, rgba(245, 184, 110, 0.12), rgba(167, 139, 250, 0.06))',
                }}
              >
                <span className="tc-text-muted text-[11px] font-medium uppercase tracking-[0.16em]">
                  Indian National Calendar
                </span>
                <span
                  className="tabular-nums mt-2 font-[family-name:var(--font-display)] text-4xl font-bold tracking-[-0.04em]"
                  style={{ color: '#F5D58A' }}
                >
                  {discoveryState.data.indianCulture.sakaDate.day}
                </span>
                <span className="tc-text-primary mt-0.5 text-lg font-semibold">
                  {discoveryState.data.indianCulture.sakaDate.monthName}
                </span>
                <span className="tc-text-secondary tabular-nums text-sm">
                  {discoveryState.data.indianCulture.sakaDate.year} Saka Era
                </span>
                <span className="tc-text-muted tabular-nums mt-3 border-t pt-2.5 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                  Gregorian: {dmyDate}
                </span>
              </div>

              {/* Verified fixed-date observances */}
              <div className="space-y-4">
                {discoveryState.data.indianCulture.observances.length > 0 ? (
                  <ul className="tc-divider divide-y">
                    {discoveryState.data.indianCulture.observances.map((obs) => (
                      <li key={obs.name} className="py-3.5 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="tc-text-primary text-base font-semibold">{obs.name}</h3>
                          <span
                            className="rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
                            style={{
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-muted)',
                            }}
                          >
                            {KIND_LABELS[obs.kind]}
                          </span>
                        </div>
                        <p className="tc-text-secondary mt-1 text-sm leading-relaxed">
                          {obs.note}
                        </p>
                        {obs.sourceUrl ? (
                          <a
                            href={obs.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tc-text-muted mt-1 inline-flex items-center gap-1 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
                          >
                            Learn more
                            <ExternalLink aria-hidden="true" className="h-3 w-3" />
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="tc-text-secondary text-sm leading-relaxed">
                    No fixed-date national observance falls on{' '}
                    <strong className="tc-text-primary font-medium">
                      {discoveryState.data.displayDayMonth}
                    </strong>{' '}
                    in India’s Gregorian calendar. Regional and lunar-calendar festivals vary by
                    year and tradition.
                  </p>
                )}

                <p className="tc-text-muted border-t pt-3 text-xs leading-relaxed" style={{ borderColor: 'var(--border-subtle)' }}>
                  {discoveryState.data.indianCulture.note}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
