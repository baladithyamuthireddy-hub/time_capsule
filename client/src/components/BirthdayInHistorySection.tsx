import { useState } from 'react';
import { Cake, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import type { AsyncSectionState, WikimediaHistoryResponse } from '../types/data';

interface BirthdayInHistorySectionProps {
  birthYear: number;
  dmyDate: string;
  historyState: AsyncSectionState<WikimediaHistoryResponse>;
  onRetry: () => void;
}

export function BirthdayInHistorySection({
  birthYear,
  dmyDate,
  historyState,
  onRetry,
}: BirthdayInHistorySectionProps) {
  const [tab, setTab] = useState<'events' | 'births'>('events');
  const dayMonthLabel = dmyDate.slice(0, 5);

  const exactYearEvents =
    historyState.status === 'success'
      ? historyState.data.events.filter((e) => e.year === birthYear)
      : [];

  const otherYearEvents =
    historyState.status === 'success'
      ? historyState.data.events.filter((e) => e.year !== birthYear)
      : [];

  const births =
    historyState.status === 'success' ? historyState.data.births : [];

  return (
    <section
      id="birthday-history"
      aria-labelledby="history-heading"
      className="tc-divider border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-5xl space-y-10">
        <div className="max-w-2xl">
          <p className="tc-accent-violet text-xs font-medium">Your Birthday in History</p>
          <h2
            id="history-heading"
            className="tc-text-primary mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
          >
            What happened on {dayMonthLabel}
          </h2>
          <p className="tc-text-muted mt-3 text-sm leading-relaxed">
            Events from your exact birth year ({birthYear}) are separated from moments on{' '}
            {dayMonthLabel} in other years.
          </p>
        </div>

        {historyState.status === 'loading' || historyState.status === 'idle' ? (
          <div className="tc-text-muted flex items-center gap-2.5 py-6 text-sm">
            <Loader2 aria-hidden="true" className="tc-accent-violet h-4 w-4 animate-spin" />
            Loading Wikimedia On This Day records for {dayMonthLabel}…
          </div>
        ) : historyState.status === 'error' ? (
          <div
            role="alert"
            className="tc-surface flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm" style={{ color: 'var(--accent-danger)' }}>
              {historyState.message}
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
        ) : (
          <div className="space-y-10">
            {/* Exact birth year subsection */}
            <div
              className="tc-surface rounded-2xl border p-5 sm:p-6"
            >
              <h3 className="tc-accent-gold text-sm font-semibold">
                On your exact birthday ({dmyDate})
              </h3>
              {exactYearEvents.length > 0 ? (
                <ul className="tc-divider mt-4 divide-y">
                  {exactYearEvents.map((item) => (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="tc-text-primary text-sm leading-relaxed">{item.text}</p>
                      {item.articleUrl ? (
                        <a
                          href={item.articleUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tc-text-muted mt-1 inline-flex items-center gap-1 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
                        >
                          {item.articleTitle ?? 'Read article'}
                          <ExternalLink aria-hidden="true" className="h-3 w-3" />
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="tc-text-muted mt-2 text-sm leading-relaxed">
                  Wikimedia’s curated On This Day feed did not list a major headline specifically
                  dated {dmyDate}. That does not mean nothing memorable happened on that day — see
                  other moments on {dayMonthLabel} below.
                </p>
              )}
            </div>

            {/* Other years on same calendar date */}
            <div className="space-y-5">
              <div role="tablist" aria-label="Same calendar date categories" className="flex flex-wrap gap-2">
                <button
                  role="tab"
                  type="button"
                  aria-selected={tab === 'events'}
                  onClick={() => setTab('events')}
                  className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition-[border-color,background-color,color] duration-150 ease-out"
                  style={{
                    borderColor: tab === 'events' ? 'var(--accent-violet)' : 'var(--border-subtle)',
                    backgroundColor: tab === 'events' ? 'var(--bg-elevated)' : 'transparent',
                    color: tab === 'events' ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  Other years ({otherYearEvents.length})
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={tab === 'births'}
                  onClick={() => setTab('births')}
                  className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition-[border-color,background-color,color] duration-150 ease-out"
                  style={{
                    borderColor: tab === 'births' ? 'var(--accent-violet)' : 'var(--border-subtle)',
                    backgroundColor: tab === 'births' ? 'var(--bg-elevated)' : 'transparent',
                    color: tab === 'births' ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  <Cake aria-hidden="true" className="h-3.5 w-3.5" />
                  Famous birthdays ({births.length})
                </button>
              </div>

              <ul className="tc-divider divide-y border-y">
                {(tab === 'events' ? otherYearEvents : births).map((item) => (
                  <li
                    key={item.id}
                    className="grid gap-1.5 py-4 sm:grid-cols-[78px_1fr] sm:items-baseline sm:gap-6"
                  >
                    <span className="tc-accent-gold tabular-nums text-sm font-semibold">
                      {item.year ?? '—'}
                    </span>
                    <div>
                      <p className="tc-text-secondary text-sm leading-relaxed">{item.text}</p>
                      {item.articleUrl ? (
                        <a
                          href={item.articleUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tc-text-muted mt-1 inline-flex items-center gap-1 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
                        >
                          {item.articleTitle ?? 'Wikipedia'}
                          <ExternalLink aria-hidden="true" className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>

              <p className="tc-text-muted flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>License: {historyState.data.source.license}</span>
                <a
                  href={historyState.data.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[var(--text-primary)]"
                >
                  {historyState.data.source.name}
                  <ExternalLink aria-hidden="true" className="h-3 w-3" />
                </a>
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
