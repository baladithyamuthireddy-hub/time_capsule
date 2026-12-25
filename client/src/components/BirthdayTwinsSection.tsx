import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ExternalLink, Loader2, Users } from 'lucide-react';
import type { AsyncSectionState, BirthdayDiscoveryResponse, BirthdayPerson } from '../types/data';

interface BirthdayTwinsSectionProps {
  dmyDate: string;
  discoveryState: AsyncSectionState<BirthdayDiscoveryResponse>;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function PortraitCard({ person, accent }: { person: BirthdayPerson; accent: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="tc-surface flex h-full flex-col overflow-hidden rounded-2xl border transition-[border-color] duration-200 hover:border-[var(--border-strong)]">
      <div
        className="relative aspect-[4/5] w-full overflow-hidden"
        style={{
          background: `radial-gradient(circle at 42% 32%, ${accent}22, rgba(12,18,36,0.72) 78%)`,
        }}
      >
        {person.portraitUrl && !imgFailed ? (
          <img
            src={person.portraitUrl}
            alt={`Portrait of ${person.name}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span
              className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight opacity-75"
              style={{ color: accent }}
              aria-hidden="true"
            >
              {getInitials(person.name)}
            </span>
          </div>
        )}

        {person.birthYear !== null ? (
          <span
            className="tabular-nums absolute bottom-3 left-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(8, 11, 24, 0.78)',
              color: accent,
              border: '1px solid rgba(255,255,255,0.14)',
            }}
          >
            b. {person.birthYear}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h4 className="tc-text-primary text-base font-semibold leading-snug">{person.name}</h4>
        <p className="tc-text-muted text-xs font-medium leading-snug">{person.profession}</p>
        <p className="tc-text-secondary flex-1 text-xs leading-relaxed">{person.fact}</p>

        {person.articleUrl ? (
          <a
            href={person.articleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tc-text-muted mt-1 inline-flex items-center gap-1 text-[11px] underline underline-offset-4 hover:text-[var(--text-primary)]"
          >
            Wikipedia
            <ExternalLink aria-hidden="true" className="h-3 w-3" />
          </a>
        ) : null}
      </div>
    </article>
  );
}

export function BirthdayTwinsSection({ dmyDate, discoveryState }: BirthdayTwinsSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const dayMonthLabel =
    discoveryState.status === 'success' ? discoveryState.data.displayDayMonth : dmyDate.slice(0, 5);

  return (
    <section
      id="shared-birthdays"
      aria-labelledby="shared-birthdays-heading"
      className="tc-divider border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-5xl space-y-14">
        <div className="max-w-2xl">
          <p className="tc-accent-violet inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.18em] uppercase">
            <Users aria-hidden="true" className="h-3.5 w-3.5" />
            Same day &amp; month · Any birth year
          </p>
          <h2
            id="shared-birthdays-heading"
            className="tc-text-primary mt-2.5 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
          >
            YOU SHARE YOUR BIRTHDAY WITH...
          </h2>
          <p className="tc-text-muted mt-3 text-sm leading-relaxed sm:text-base">
            Notable Indian and international personalities born on{' '}
            <strong className="tc-text-secondary font-medium">{dayMonthLabel}</strong> across
            history.
          </p>
        </div>

        {discoveryState.status === 'loading' || discoveryState.status === 'idle' ? (
          <div className="tc-text-muted flex items-center gap-2.5 py-6 text-sm">
            <Loader2 aria-hidden="true" className="tc-accent-violet h-4 w-4 animate-spin" />
            Finding verified birthday connections for {dayMonthLabel}…
          </div>
        ) : discoveryState.status === 'error' ? (
          <p className="tc-text-muted text-sm">
            Birthday connections are temporarily unavailable.
          </p>
        ) : (
          <>
            {/* A. Indian Personalities FIRST */}
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-2 border-b pb-3" style={{ borderColor: 'rgba(245, 184, 110, 0.35)' }}>
                <div>
                  <h3 className="tc-text-primary text-xl font-semibold">
                    Indian Personalities
                  </h3>
                  <p className="tc-text-muted mt-0.5 text-xs">
                    Scientists, artists, filmmakers, athletes &amp; public figures born on{' '}
                    {dayMonthLabel}
                  </p>
                </div>
                <span className="tabular-nums text-xs font-medium" style={{ color: '#F5B86E' }}>
                  {discoveryState.data.indianBirthdays.length}{' '}
                  {discoveryState.data.indianBirthdays.length === 1 ? 'verified record' : 'verified records'}
                </span>
              </div>

              {discoveryState.data.indianBirthdays.length > 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {discoveryState.data.indianBirthdays.map((person, idx) => (
                    <motion.div
                      key={person.id}
                      initial={prefersReducedMotion ? false : { opacity: 0.96, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 'some' }}
                      transition={{ duration: 0.3, delay: idx * 0.03, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <PortraitCard person={person} accent="#F5B86E" />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <p className="tc-text-muted text-sm">
                  No verified Indian personalities appeared for {dayMonthLabel} in the current
                  Wikimedia On This Day feed.
                </p>
              )}

              {discoveryState.data.notes.indianBirthdaysNotice ? (
                <p className="tc-text-muted text-xs leading-relaxed">
                  {discoveryState.data.notes.indianBirthdaysNotice}
                </p>
              ) : null}
            </div>

            {/* B. International Personalities */}
            {discoveryState.data.internationalBirthdays.length > 0 ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div>
                    <h3 className="tc-text-primary text-xl font-semibold">
                      International Personalities
                    </h3>
                    <p className="tc-text-muted mt-0.5 text-xs">
                      Global figures who also celebrate their birthday on {dayMonthLabel}
                    </p>
                  </div>
                  <span className="tc-accent-blue tabular-nums text-xs font-medium">
                    {discoveryState.data.internationalBirthdays.length} verified records
                  </span>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {discoveryState.data.internationalBirthdays.map((person, idx) => (
                    <motion.div
                      key={person.id}
                      initial={prefersReducedMotion ? false : { opacity: 0.96, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 'some' }}
                      transition={{ duration: 0.3, delay: idx * 0.03, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <PortraitCard person={person} accent="#60A5FA" />
                    </motion.div>
                  ))}
                </div>
              </div>
            ) : null}

            <p className="tc-text-muted text-xs">
              Matched strictly by calendar day &amp; month ({discoveryState.data.displayDayMonth})
              across all years. Source: {discoveryState.data.source.name} (
              {discoveryState.data.source.license}).
            </p>
          </>
        )}
      </div>
    </section>
  );
}
