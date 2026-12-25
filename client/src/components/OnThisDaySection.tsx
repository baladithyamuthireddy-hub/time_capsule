import { useState } from 'react';
import { AlertCircle, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import type { AsyncSectionState, HistoryItem, WikimediaHistoryResponse } from '../types/data';

interface OnThisDaySectionProps {
  date: string;
  state: AsyncSectionState<WikimediaHistoryResponse>;
  onRetry: () => void;
}

type TabKey = 'events' | 'scienceAndSpace' | 'births' | 'deaths';

const TABS: readonly { key: TabKey; label: string }[] = [
  { key: 'events', label: 'Events' },
  { key: 'scienceAndSpace', label: 'Science & Space' },
  { key: 'births', label: 'Births' },
  { key: 'deaths', label: 'Deaths' },
];

export function OnThisDaySection({ date, state, onRetry }: OnThisDaySectionProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('events');

  const items: readonly HistoryItem[] =
    state.status === 'success' ? state.data[activeTab] : [];

  return (
    <section
      id="on-this-day"
      aria-labelledby="history-heading"
      className="border-t border-white/8 px-5 py-20 sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#D9B66C]">
              Wikimedia On This Day · Wikipedia archive
            </p>
            <h2
              id="history-heading"
              className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#F2F4FA] sm:text-3xl"
            >
              What Happened on This Day
            </h2>
          </div>

          <p className="tabular-nums text-xs text-[#9AA6C1]">Calendar date {date.slice(5)}</p>
        </div>

        <div className="mt-8">
          {state.status === 'loading' || state.status === 'idle' ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-white/8 bg-[#0B1224]/45 p-6 text-sm text-[#9AA6C1]">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-[#D9B66C]" />
              Loading Wikimedia historical records…
            </div>
          ) : state.status === 'error' ? (
            <div
              role="alert"
              className="flex flex-col gap-4 rounded-xl border border-[#FF7A8A]/25 bg-[#0B1224]/60 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="inline-flex items-start gap-2 text-sm text-[#FF7A8A]">
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                {state.message}
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/14 px-3.5 py-2 text-xs font-medium text-[#F2F4FA] transition-[border-color,transform] duration-150 ease-out hover:border-white/30 active:scale-[0.96]"
              >
                <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                Retry history
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div
                role="tablist"
                aria-label="Historical record categories"
                className="flex flex-wrap gap-2"
              >
                {TABS.map((tab) => {
                  const count = state.data[tab.key].length;
                  const selected = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.key)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[background-color,border-color,color] duration-150 ease-out ${
                        selected
                          ? 'border-[#D9B66C]/60 bg-[#D9B66C]/15 text-[#F2F4FA]'
                          : 'border-white/10 text-[#9AA6C1] hover:border-white/25 hover:text-[#F2F4FA]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="tabular-nums text-[11px] opacity-75">{count}</span>
                    </button>
                  );
                })}
              </div>

              {items.length > 0 ? (
                <ul className="divide-y divide-white/8 border-y border-white/8">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="grid gap-2 py-4 sm:grid-cols-[84px_1fr] sm:items-baseline sm:gap-6"
                    >
                      <span className="tabular-nums text-sm font-semibold text-[#D9B66C]">
                        {item.year ?? '—'}
                      </span>
                      <div className="space-y-1.5">
                        <p className="text-sm leading-relaxed text-[#F2F4FA]">{item.text}</p>
                        {item.articleUrl ? (
                          <a
                            href={item.articleUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#9AA6C1] underline decoration-white/20 underline-offset-4 hover:text-[#F2F4FA]"
                          >
                            {item.articleTitle ?? 'Read on Wikipedia'}
                            <ExternalLink aria-hidden="true" className="h-3 w-3" />
                          </a>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl border border-white/8 bg-[#0B1224]/45 p-5 text-sm text-[#9AA6C1]">
                  No Wikimedia entries were returned for this category on {date.slice(5)}. Missing
                  entries do not mean nothing occurred.
                </p>
              )}

              <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E7A96]">
                <span>License: {state.data.source.license}</span>
                <a
                  href={state.data.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#9AA6C1] underline decoration-white/20 underline-offset-4 hover:text-[#F2F4FA]"
                >
                  {state.data.source.name}
                  <ExternalLink aria-hidden="true" className="h-3 w-3" />
                </a>
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
