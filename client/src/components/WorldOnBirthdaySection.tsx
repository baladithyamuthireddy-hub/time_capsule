import { motion, useReducedMotion } from 'framer-motion';
import { ExternalLink, Globe, Loader2 } from 'lucide-react';
import type { AsyncSectionState, BirthdayDiscoveryResponse } from '../types/data';

interface WorldOnBirthdaySectionProps {
  dmyDate: string;
  discoveryState: AsyncSectionState<BirthdayDiscoveryResponse>;
}

export function WorldOnBirthdaySection({
  dmyDate,
  discoveryState,
}: WorldOnBirthdaySectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const dayMonthLabel =
    discoveryState.status === 'success' ? discoveryState.data.displayDayMonth : dmyDate.slice(0, 5);

  return (
    <section
      id="world-birthday"
      aria-labelledby="world-birthday-heading"
      className="tc-divider border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-5xl space-y-10">
        <div className="max-w-2xl">
          <p className="tc-accent-blue inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.18em] uppercase">
            <Globe aria-hidden="true" className="h-3.5 w-3.5" />
            Global Context · {dayMonthLabel}
          </p>
          <h2
            id="world-birthday-heading"
            className="tc-text-primary mt-2.5 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
          >
            THE WORLD ON YOUR BIRTHDAY
          </h2>
          <p className="tc-text-muted mt-3 text-sm leading-relaxed sm:text-base">
            Moments that became part of world history on this same day and month.
          </p>
        </div>

        {discoveryState.status === 'loading' || discoveryState.status === 'idle' ? (
          <div className="tc-text-muted flex items-center gap-2.5 py-6 text-sm">
            <Loader2 aria-hidden="true" className="tc-accent-blue h-4 w-4 animate-spin" />
            Loading international milestones for {dayMonthLabel}…
          </div>
        ) : discoveryState.status === 'error' ? (
          <p className="tc-text-muted text-sm">
            Global historical timeline is temporarily unavailable.
          </p>
        ) : discoveryState.data.worldEvents.length === 0 ? (
          <p className="tc-text-muted text-sm">
            No additional verified international entries were returned for {dayMonthLabel}.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Compact horizontal-row editorial timeline visually distinct from India's card timeline */}
            <ol className="tc-divider divide-y border-y">
              {discoveryState.data.worldEvents.map((event, idx) => (
                <motion.li
                  key={event.id}
                  initial={prefersReducedMotion ? false : { opacity: 0.96, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.28, delay: idx * 0.03, ease: [0.22, 1, 0.36, 1] }}
                  className="grid gap-3 py-6 sm:grid-cols-[110px_1fr] sm:items-baseline sm:gap-8"
                >
                  <div className="flex items-baseline gap-2.5 sm:flex-col sm:gap-0.5">
                    <span className="tc-accent-blue tabular-nums font-[family-name:var(--font-display)] text-2xl font-bold tracking-[-0.03em]">
                      {event.year ?? '—'}
                    </span>
                    <span className="tc-text-muted text-[11px] uppercase tracking-wider">
                      {event.category.replace('-', ' ')}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="tc-text-primary text-base font-semibold leading-snug sm:text-lg">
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
                        className="tc-text-muted inline-flex items-center gap-1 pt-0.5 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
                      >
                        Wikipedia source
                        <ExternalLink aria-hidden="true" className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                </motion.li>
              ))}
            </ol>

            <p className="tc-text-muted text-xs">
              Source:{' '}
              <a
                href={discoveryState.data.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-[var(--text-primary)]"
              >
                {discoveryState.data.source.name}
              </a>{' '}
              ({discoveryState.data.source.license}).
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
