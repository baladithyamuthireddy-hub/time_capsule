import { CloudSun, ExternalLink, Globe, Landmark, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import type { ResolvedLocation } from '../types/astronomy';
import type { AsyncSectionState, WeatherResponse, YearProfileResponse } from '../types/data';

interface WorldWhenBornSectionProps {
  year: number;
  dmyDate: string;
  location: ResolvedLocation | null;
  yearProfileState: AsyncSectionState<YearProfileResponse>;
  weatherState: AsyncSectionState<WeatherResponse>;
  onRetryYear: () => void;
}

export function WorldWhenBornSection({
  year,
  dmyDate,
  location,
  yearProfileState,
  weatherState,
  onRetryYear,
}: WorldWhenBornSectionProps) {
  const weatherLine =
    weatherState.status === 'success' &&
    weatherState.data.status === 'available' &&
    weatherState.data.metrics
      ? weatherState.data.metrics
      : null;

  return (
    <section
      id="world-when-born"
      aria-labelledby="world-heading"
      className="tc-divider border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-5xl space-y-11">
        <div className="max-w-2xl">
          <p className="tc-accent-blue text-xs font-medium tracking-[0.18em] uppercase">
            Birth Year Overview · Entire year {year}
          </p>
          <h2
            id="world-heading"
            className="tc-text-primary mt-2.5 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
          >
            THE YEAR YOU WERE BORN
          </h2>
          <p className="tc-text-muted mt-3 text-sm leading-relaxed sm:text-base">
            What India and the wider world looked like across {year} — distinct from events on your
            exact calendar birthday ({dmyDate.slice(0, 5)}).
          </p>
        </div>

        {yearProfileState.status === 'loading' || yearProfileState.status === 'idle' ? (
          <div className="tc-text-muted flex items-center gap-2.5 py-6 text-sm">
            <Loader2 aria-hidden="true" className="tc-accent-blue h-4 w-4 animate-spin" />
            Comparing India and the world in {year}…
          </div>
        ) : yearProfileState.status === 'error' ? (
          <div
            role="alert"
            className="tc-surface flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm" style={{ color: 'var(--accent-danger)' }}>
              {yearProfileState.message}
            </p>
            <button
              type="button"
              onClick={onRetryYear}
              className="tc-text-primary inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Two-column editorial India | World comparison */}
            <div className="grid gap-8 lg:grid-cols-2">
              {/* INDIA COLUMN */}
              <article
                className="tc-surface flex flex-col gap-6 rounded-2xl border p-6 sm:p-7"
                style={{ borderColor: 'rgba(245, 184, 110, 0.34)' }}
              >
                <div className="flex items-center justify-between gap-2 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center gap-2">
                    <Landmark aria-hidden="true" className="h-4 w-4" style={{ color: '#F5B86E' }} />
                    <h3 className="tc-text-primary text-lg font-semibold tracking-tight">
                      INDIA IN {year}
                    </h3>
                  </div>
                  {yearProfileState.data.indiaProfile ? (
                    <a
                      href={yearProfileState.data.indiaProfile.articleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tc-text-muted inline-flex items-center gap-1 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
                    >
                      Source
                      <ExternalLink aria-hidden="true" className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>

                <div>
                  <p className="tc-text-muted text-xs">India’s population ({year})</p>
                  {yearProfileState.data.indiaPopulation.value !== null ? (
                    <>
                      <p
                        className="tabular-nums mt-1 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[-0.03em]"
                        style={{ color: '#F5B86E' }}
                      >
                        {yearProfileState.data.indiaPopulation.value >= 1_000_000_000
                          ? `${(yearProfileState.data.indiaPopulation.value / 1_000_000_000).toFixed(2)} billion`
                          : `${(yearProfileState.data.indiaPopulation.value / 1_000_000).toFixed(1)} million`}
                      </p>
                      <p className="tc-text-muted tabular-nums mt-0.5 text-xs">
                        {yearProfileState.data.indiaPopulation.value.toLocaleString('en-US')} people
                        ·{' '}
                        <a
                          href={yearProfileState.data.indiaPopulation.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-4 hover:text-[var(--text-primary)]"
                        >
                          World Bank
                        </a>
                      </p>
                    </>
                  ) : (
                    <p className="tc-text-muted mt-1 text-sm">
                      {yearProfileState.data.indiaPopulation.unavailableReason}
                    </p>
                  )}
                </div>

                {yearProfileState.data.indiaProfile?.president ||
                yearProfileState.data.indiaProfile?.primeMinister ? (
                  <div
                    className="grid gap-3 border-t pt-4 sm:grid-cols-2"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    {yearProfileState.data.indiaProfile.president ? (
                      <div>
                        <p className="tc-text-muted text-[11px] uppercase tracking-wider">
                          President
                        </p>
                        <p className="tc-text-primary mt-0.5 text-sm font-medium">
                          {yearProfileState.data.indiaProfile.president}
                        </p>
                      </div>
                    ) : null}
                    {yearProfileState.data.indiaProfile.primeMinister ? (
                      <div>
                        <p className="tc-text-muted text-[11px] uppercase tracking-wider">
                          Prime Minister
                        </p>
                        <p className="tc-text-primary mt-0.5 text-sm font-medium">
                          {yearProfileState.data.indiaProfile.primeMinister}
                        </p>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {yearProfileState.data.indiaProfile &&
                yearProfileState.data.indiaProfile.highlights.length > 0 ? (
                  <ul className="tc-divider divide-y border-t">
                    {yearProfileState.data.indiaProfile.highlights.slice(0, 4).map((line, i) => (
                      <li key={i} className="tc-text-secondary py-3 text-sm leading-relaxed">
                        {line}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="tc-text-muted border-t pt-4 text-sm" style={{ borderColor: 'var(--border-subtle)' }}>
                    Additional year-in-India event highlights were not available from Wikipedia for{' '}
                    {year}.
                  </p>
                )}
              </article>

              {/* WORLD COLUMN */}
              <article className="tc-surface flex flex-col gap-6 rounded-2xl border p-6 sm:p-7">
                <div className="flex items-center justify-between gap-2 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center gap-2">
                    <Globe aria-hidden="true" className="tc-accent-blue h-4 w-4" />
                    <h3 className="tc-text-primary text-lg font-semibold tracking-tight">
                      WORLD IN {year}
                    </h3>
                  </div>
                  {yearProfileState.data.worldOverview ? (
                    <a
                      href={yearProfileState.data.worldOverview.articleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tc-text-muted inline-flex items-center gap-1 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
                    >
                      Source
                      <ExternalLink aria-hidden="true" className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>

                <div>
                  <p className="tc-text-muted text-xs">Global population ({year})</p>
                  {yearProfileState.data.worldPopulation.value !== null ? (
                    <>
                      <p className="tc-accent-blue tabular-nums mt-1 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[-0.03em]">
                        {(yearProfileState.data.worldPopulation.value / 1_000_000_000).toFixed(2)}{' '}
                        billion
                      </p>
                      <p className="tc-text-muted tabular-nums mt-0.5 text-xs">
                        {yearProfileState.data.worldPopulation.value.toLocaleString('en-US')} people
                        ·{' '}
                        <a
                          href={yearProfileState.data.worldPopulation.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-4 hover:text-[var(--text-primary)]"
                        >
                          World Bank
                        </a>
                      </p>
                    </>
                  ) : (
                    <p className="tc-text-muted mt-1 text-sm">
                      {yearProfileState.data.worldPopulation.unavailableReason}
                    </p>
                  )}
                </div>

                {yearProfileState.data.worldOverview?.summary ? (
                  <p className="tc-text-secondary border-t pt-4 text-sm leading-relaxed" style={{ borderColor: 'var(--border-subtle)' }}>
                    {yearProfileState.data.worldOverview.summary}
                  </p>
                ) : null}

                {yearProfileState.data.scienceAndTech ? (
                  <div className="space-y-2 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="tc-text-primary inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
                        <Sparkles aria-hidden="true" className="tc-accent-violet h-3.5 w-3.5" />
                        Science &amp; Technology
                      </p>
                      <a
                        href={yearProfileState.data.scienceAndTech.articleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tc-text-muted inline-flex items-center gap-1 text-[11px] underline underline-offset-4 hover:text-[var(--text-primary)]"
                      >
                        Source
                        <ExternalLink aria-hidden="true" className="h-3 w-3" />
                      </a>
                    </div>
                    <ul className="tc-divider divide-y">
                      {(yearProfileState.data.scienceAndTech.highlights.length > 0
                        ? yearProfileState.data.scienceAndTech.highlights.slice(0, 3)
                        : [yearProfileState.data.scienceAndTech.summary]
                      )
                        .filter(Boolean)
                        .map((line, i) => (
                          <li key={i} className="tc-text-secondary py-2.5 text-sm leading-relaxed">
                            {line}
                          </li>
                        ))}
                    </ul>
                  </div>
                ) : null}
              </article>
            </div>

            {/* Compact birthplace weather footer strip */}
            {location ? (
              <div
                className="flex flex-wrap items-center justify-between gap-3 border-t pt-5 text-sm"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <span className="tc-text-secondary inline-flex items-center gap-2">
                  <CloudSun aria-hidden="true" className="tc-accent-gold h-4 w-4 shrink-0" />
                  Estimated weather in{' '}
                  <strong className="tc-text-primary font-medium">
                    {location.label.split(',')[0]}
                  </strong>{' '}
                  on {dmyDate}:
                </span>
                {weatherLine ? (
                  <span className="tc-text-secondary tabular-nums text-xs sm:text-sm">
                    <strong className="tc-text-primary font-semibold">
                      {weatherLine.temperatureMeanC !== null
                        ? `${weatherLine.temperatureMeanC.toFixed(1)}°C`
                        : 'Unavailable'}
                    </strong>{' '}
                    · {weatherLine.conditionLabel}
                    {weatherLine.precipitationMm !== null
                      ? ` · ${weatherLine.precipitationMm.toFixed(1)} mm rain`
                      : ''}{' '}
                    <span className="tc-text-muted">(historical weather estimate)</span>
                  </span>
                ) : (
                  <span className="tc-text-muted text-xs">
                    {weatherState.status === 'loading'
                      ? 'Checking Open-Meteo archive…'
                      : weatherState.status === 'success' && weatherState.data.unavailableReason
                        ? weatherState.data.unavailableReason
                        : 'Historical weather estimate unavailable.'}
                  </span>
                )}
              </div>
            ) : null}

            <p className="tc-text-muted text-xs">
              Curated summaries from Wikipedia ({yearProfileState.data.source.wikipediaLicense}) and
              World Bank Open Data. Birth-year milestones describe the whole year {year}, not only
              your exact birthday.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
