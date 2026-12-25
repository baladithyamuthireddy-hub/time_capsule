import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import type { AsyncSectionState, BirthdayDiscoveryResponse, DiscoveryCategory, TimelineEvent } from '../types/data';

interface IndiaOnBirthdaySectionProps {
  dmyDate: string;
  discoveryState: AsyncSectionState<BirthdayDiscoveryResponse>;
  onRetry: () => void;
}

const CATEGORY_LABELS: Record<DiscoveryCategory, string> = {
  independence: 'Independence & Heritage',
  space: 'ISRO & Space',
  'science-tech': 'Science & Tech',
  sports: 'Sports',
  'arts-culture': 'Arts & Culture',
  national: 'National Milestone',
  world: 'History',
};

function EventThumb({ event }: { event: TimelineEvent }) {
  const [failed, setFailed] = useState(false);
  if (!event.thumbnailUrl || failed) return null;

  return (
    <div className="mt-4 w-full overflow-hidden rounded-xl border sm:w-52 sm:shrink-0 sm:mt-0" style={{ borderColor: 'var(--border-subtle)' }}>
      <img
        src={event.thumbnailUrl}
        alt={`${event.title} (${event.year ?? 'historical archive'})`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="aspect-[16/10] h-full w-full object-cover object-center transition-transform duration-500 ease-out hover:scale-[1.03]"
      />
    </div>
  );
}

export function IndiaOnBirthdaySection({
  dmyDate,
  discoveryState,
  onRetry,
}: IndiaOnBirthdaySectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const dayMonthLabel =
    discoveryState.status === 'success' ? discoveryState.data.displayDayMonth : dmyDate.slice(0, 5);

  return (
    <section
      id="india-birthday"
      aria-labelledby="india-birthday-heading"
      className="tc-divider relative border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      {/* Subtle warm editorial wash distinguishing India-first history */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-56"
        style={{
          background:
            'radial-gradient(ellipse 65% 100% at 20% 0%, rgba(245, 179, 108, 0.08), transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-5xl space-y-12">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] uppercase" style={{ color: '#F5B86E' }}>
            <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: '#F5B86E' }} />
            India-First Archive · {dayMonthLabel}
          </div>
          <h2
            id="india-birthday-heading"
            className="tc-text-primary mt-2.5 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl lg:text-[2.6rem]"
          >
            INDIA ON YOUR BIRTHDAY
          </h2>
          <p className="tc-text-muted mt-3 text-sm leading-relaxed sm:text-base">
            A glimpse into India’s history on this calendar date across different years — distinct
            from events in your exact birth year.
          </p>
        </div>

        {discoveryState.status === 'loading' || discoveryState.status === 'idle' ? (
          <div className="tc-text-muted flex items-center gap-2.5 py-6 text-sm">
            <Loader2 aria-hidden="true" className="tc-accent-gold h-4 w-4 animate-spin" />
            Searching documented Indian milestones for {dayMonthLabel}…
          </div>
        ) : discoveryState.status === 'error' ? (
          <div
            role="alert"
            className="tc-surface flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm" style={{ color: 'var(--accent-danger)' }}>
              {discoveryState.message}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="tc-text-primary inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : discoveryState.data.indiaEvents.length === 0 ? (
          <div className="tc-surface rounded-2xl border p-6 sm:p-8">
            <p className="tc-text-secondary max-w-2xl text-sm leading-relaxed sm:text-base">
              {discoveryState.data.notes.indiaEventsNotice ??
                `No verified India-specific entries were returned in Wikimedia’s On This Day archive for ${discoveryState.data.displayDayMonth}. We never invent historical events to fill empty dates.`}
            </p>
            <a
              href={discoveryState.data.source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="tc-text-muted mt-4 inline-flex items-center gap-1 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
            >
              Browse {discoveryState.data.displayDayMonth} on Wikipedia
              <ExternalLink aria-hidden="true" className="h-3 w-3" />
            </a>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Editorial vertical historical timeline */}
            <ol
              className="relative ml-2 space-y-8 border-l pl-6 sm:ml-4 sm:pl-10"
              style={{ borderColor: 'rgba(245, 184, 110, 0.34)' }}
            >
              {discoveryState.data.indiaEvents.map((event, idx) => (
                <motion.li
                  key={event.id}
                  initial={prefersReducedMotion ? false : { opacity: 0.96, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.3, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
                  className="relative"
                >
                  {/* Glowing saffron-gold year node */}
                  <span
                    aria-hidden="true"
                    className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 sm:-left-[47px]"
                    style={{
                      backgroundColor: '#F5B86E',
                      borderColor: 'var(--bg-primary)',
                      boxShadow: '0 0 0 4px rgba(245, 184, 110, 0.16)',
                    }}
                  />

                  <article className="tc-surface flex flex-col gap-5 rounded-2xl border p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        {event.year !== null ? (
                          <span
                            className="tabular-nums font-[family-name:var(--font-display)] text-2xl font-bold tracking-[-0.03em]"
                            style={{ color: '#F5B86E' }}
                          >
                            {event.year}
                          </span>
                        ) : null}
                        <span
                          className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                          style={{
                            borderColor: 'rgba(245, 184, 110, 0.35)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {CATEGORY_LABELS[event.category]}
                        </span>
                      </div>

                      <h3 className="tc-text-primary text-lg font-semibold leading-snug sm:text-xl">
                        {event.title}
                      </h3>

                      <p className="tc-text-secondary max-w-2xl text-sm leading-relaxed">
                        {event.description}
                      </p>

                      {event.articleUrl ? (
                        <a
                          href={event.articleUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tc-text-muted inline-flex items-center gap-1 pt-1 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
                        >
                          Read source ({event.sourceName})
                          <ExternalLink aria-hidden="true" className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>

                    <EventThumb event={event} />
                  </article>
                </motion.li>
              ))}
            </ol>

            <p className="tc-text-muted pt-4 text-xs">
              Curated from {discoveryState.data.source.name} ({discoveryState.data.source.license})
              · Showing up to 5 verified entries for {discoveryState.data.displayDayMonth}.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
