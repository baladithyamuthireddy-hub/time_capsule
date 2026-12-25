import { AlertCircle, ExternalLink, Loader2, RefreshCw, Telescope } from 'lucide-react';
import type { AsyncSectionState, NasaResponse } from '../types/data';

interface SpaceDiscoveriesSectionProps {
  date: string;
  state: AsyncSectionState<NasaResponse>;
  onRetry: () => void;
}

export function SpaceDiscoveriesSection({
  date,
  state,
  onRetry,
}: SpaceDiscoveriesSectionProps) {
  return (
    <section
      id="space-imagery"
      aria-labelledby="space-heading"
      className="border-t border-white/8 px-5 py-20 sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#8B6CFF]">
              NASA Open APIs &amp; Image Library
            </p>
            <h2
              id="space-heading"
              className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#F2F4FA] sm:text-3xl"
            >
              Space Discoveries &amp; Imagery
            </h2>
          </div>
          <p className="tabular-nums text-xs text-[#9AA6C1]">Archive context · {date.slice(0, 4)}</p>
        </div>

        <div className="mt-8">
          {state.status === 'loading' || state.status === 'idle' ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-white/8 bg-[#0B1224]/45 p-6 text-sm text-[#9AA6C1]">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-[#8B6CFF]" />
              Loading NASA APOD and archive media…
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
                Retry NASA
              </button>
            </div>
          ) : (
            <div className="space-y-10">
              {/* APOD feature */}
              {state.data.apod ? (
                <article className="grid gap-8 rounded-2xl border border-white/10 bg-[#0B1224]/60 p-5 backdrop-blur-md lg:grid-cols-[1.05fr_0.95fr] lg:items-center sm:p-6">
                  <div className="overflow-hidden rounded-xl bg-[#050914]">
                    {state.data.apod.mediaType === 'image' && state.data.apod.url ? (
                      <img
                        src={state.data.apod.url}
                        alt={state.data.apod.title}
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover"
                      />
                    ) : state.data.apod.thumbnailUrl ? (
                      <img
                        src={state.data.apod.thumbnailUrl}
                        alt={state.data.apod.title}
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-[16/10] items-center justify-center text-sm text-[#9AA6C1]">
                        <Telescope aria-hidden="true" className="mr-2 h-4 w-4" />
                        Video / interactive media hosted by NASA
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <p className="tabular-nums text-xs text-[#D9B66C]">
                      Astronomy Picture of the Day · {state.data.apod.date}
                    </p>
                    <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#F2F4FA] sm:text-2xl">
                      {state.data.apod.title}
                    </h3>
                    <p className="line-clamp-6 text-sm leading-relaxed text-[#9AA6C1]">
                      {state.data.apod.explanation}
                    </p>
                    {state.data.apod.copyright ? (
                      <p className="text-xs text-[#6E7A96]">
                        Credit: {state.data.apod.copyright}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-4 pt-1 text-xs">
                      <a
                        href={state.data.apod.pageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#C7D0E4] underline decoration-white/25 underline-offset-4 hover:text-[#F2F4FA]"
                      >
                        Open NASA APOD record
                        <ExternalLink aria-hidden="true" className="h-3 w-3" />
                      </a>
                      {state.data.apod.mediaType === 'video' && state.data.apod.url ? (
                        <a
                          href={state.data.apod.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#8B6CFF] underline underline-offset-4 hover:text-[#A993FF]"
                        >
                          Watch video
                          <ExternalLink aria-hidden="true" className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </article>
              ) : state.data.apodNotice ? (
                <div className="rounded-xl border border-white/8 bg-[#0B1224]/45 p-4 text-sm text-[#9AA6C1]">
                  {state.data.apodNotice}
                </div>
              ) : null}

              {/* NASA Image & Video Library archive */}
              {state.data.media.length > 0 ? (
                <div>
                  <h3 className="text-lg font-semibold tracking-[-0.01em] text-[#F2F4FA]">
                    NASA Archive Media ({date.slice(0, 4)})
                  </h3>
                  <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {state.data.media.map((item) => (
                      <a
                        key={item.nasaId}
                        href={item.itemUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex flex-col overflow-hidden rounded-xl border border-white/8 bg-[#0B1224]/45 transition-[border-color,background-color] duration-150 ease-out hover:border-[#8B6CFF]/40 hover:bg-[#0B1224]/75"
                      >
                        {item.previewUrl ? (
                          <div className="overflow-hidden bg-[#050914]">
                            <img
                              src={item.previewUrl}
                              alt={item.title}
                              loading="lazy"
                              className="aspect-[16/10] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                            />
                          </div>
                        ) : null}
                        <div className="flex flex-1 flex-col p-4">
                          <h4 className="line-clamp-2 text-sm font-medium text-[#F2F4FA]">
                            {item.title}
                          </h4>
                          {item.description ? (
                            <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-[#9AA6C1]">
                              {item.description}
                            </p>
                          ) : null}
                          <p className="mt-3 flex items-center justify-between text-[11px] text-[#6E7A96]">
                            <span className="tabular-nums">
                              {item.dateCreated ? item.dateCreated.slice(0, 10) : date.slice(0, 4)}
                              {item.center ? ` · ${item.center}` : ''}
                            </span>
                            <ExternalLink aria-hidden="true" className="h-3 w-3 text-[#9AA6C1]" />
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ) : state.data.mediaNotice ? (
                <p className="text-sm text-[#9AA6C1]">{state.data.mediaNotice}</p>
              ) : null}

              <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E7A96]">
                <span>
                  Archive search returns representative NASA space media from {date.slice(0, 4)}.
                </span>
                <a
                  href={state.data.source.libraryUrl}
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
