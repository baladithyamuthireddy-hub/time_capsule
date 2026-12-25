import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Film, Gamepad2, Loader2, Music, Pause, Play, Volume2 } from 'lucide-react';
import type { AsyncSectionState, MusicResponse, MusicTrack, YearProfileResponse } from '../types/data';

interface EntertainmentSectionProps {
  year: number;
  yearProfileState: AsyncSectionState<YearProfileResponse>;
  musicState: AsyncSectionState<MusicResponse>;
}

interface TrackCardProps {
  track: MusicTrack;
  isPlaying: boolean;
  progress: number;
  onTogglePlay: (track: MusicTrack) => void;
}

function TrackCard({ track, isPlaying, progress, onTogglePlay }: TrackCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article
      className="tc-surface flex flex-col gap-3 rounded-2xl border p-4 transition-[border-color] duration-200 hover:border-[var(--accent-violet)] sm:flex-row sm:items-center sm:gap-4"
      style={{
        borderColor: isPlaying ? 'var(--accent-violet)' : 'var(--border-subtle)',
      }}
    >
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border bg-black/30" style={{ borderColor: 'var(--border-subtle)' }}>
        {track.artworkUrl && !imgFailed ? (
          <img
            src={track.artworkUrl}
            alt={`Album artwork for ${track.title} by ${track.artist}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Music aria-hidden="true" className="tc-accent-violet h-6 w-6 opacity-75" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
            style={{
              borderColor:
                track.region === 'India'
                  ? 'rgba(245, 184, 110, 0.45)'
                  : 'rgba(96, 165, 250, 0.45)',
              color: track.region === 'India' ? '#F5B86E' : '#60A5FA',
            }}
          >
            {track.languageLabel}
          </span>
          <span className="tc-text-muted tabular-nums text-[11px]">{track.releaseYear}</span>
        </div>

        <h4 className="tc-text-primary truncate text-base font-semibold">{track.title}</h4>
        <p className="tc-text-secondary truncate text-xs">
          {track.artist}
          {track.album ? ` · ${track.album}` : ''}
        </p>
        <p className="tc-text-muted line-clamp-2 text-xs leading-relaxed">{track.description}</p>

        {/* Playback progress indicator when active */}
        {isPlaying ? (
          <div className="pt-1.5" aria-hidden="true">
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{
                  width: `${Math.round(progress * 100)}%`,
                  background: 'linear-gradient(90deg, #A78BFA, #F5D58A)',
                }}
              />
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 pt-1.5 text-xs">
          {track.previewUrl ? (
            <button
              type="button"
              onClick={() => onTogglePlay(track)}
              aria-pressed={isPlaying}
              className="tc-cta inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-[transform,opacity] active:scale-[0.96]"
            >
              {isPlaying ? (
                <>
                  <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                  Pause preview
                </>
              ) : (
                <>
                  <Play aria-hidden="true" className="h-3.5 w-3.5" />
                  Play 30s preview
                </>
              )}
            </button>
          ) : (
            <span className="tc-text-muted text-[11px]">Preview unavailable — open full song</span>
          )}

          <a
            href={track.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tc-text-secondary inline-flex items-center gap-1 underline underline-offset-4 hover:text-[var(--text-primary)]"
          >
            Open Official Song
            <ExternalLink aria-hidden="true" className="h-3 w-3" />
          </a>

          <span className="tc-text-muted text-[11px]">{track.providerName}</span>
        </div>
      </div>
    </article>
  );
}

export function EntertainmentSection({
  year,
  yearProfileState,
  musicState,
}: EntertainmentSectionProps) {
  const data = yearProfileState.status === 'success' ? yearProfileState.data : null;
  const movies = data?.featuredMovies ?? [];
  const gamesSection = data?.entertainment.games ?? null;
  const hasGames = Boolean(gamesSection && (gamesSection.summary || gamesSection.highlights.length > 0));

  // Single active <audio> player instance (no autoplay, pauses previous track automatically)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, []);

  // Stop playback when birth year changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setPlayingTrackId(null);
    setProgress(0);
    setAudioError(null);
  }, [year]);

  const handleTogglePlay = (track: MusicTrack) => {
    if (!track.previewUrl) return;
    setAudioError(null);

    if (playingTrackId === track.id && audioRef.current) {
      audioRef.current.pause();
      setPlayingTrackId(null);
      return;
    }

    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.addEventListener('timeupdate', () => {
        const el = audioRef.current;
        if (el && el.duration > 0) {
          setProgress(el.currentTime / el.duration);
        }
      });
      audioRef.current.addEventListener('ended', () => {
        setPlayingTrackId(null);
        setProgress(0);
      });
      audioRef.current.addEventListener('error', () => {
        setPlayingTrackId(null);
        setAudioError('Audio preview could not be played. You can open the official song link instead.');
      });
    }

    audioRef.current.pause();
    audioRef.current.src = track.previewUrl;
    audioRef.current.currentTime = 0;
    setProgress(0);
    setPlayingTrackId(track.id);
    void audioRef.current.play().catch(() => {
      setPlayingTrackId(null);
      setAudioError('Playback was blocked by the browser. Click Play again or open the official link.');
    });
  };

  return (
    <section
      id="entertainment"
      aria-labelledby="entertainment-heading"
      className="tc-divider border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-5xl space-y-14">
        <div className="max-w-2xl">
          <p className="tc-accent-gold text-xs font-medium tracking-[0.18em] uppercase">
            Movies, Music &amp; Games
          </p>
          <h2
            id="entertainment-heading"
            className="tc-text-primary mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
          >
            Stories &amp; soundtracks of {year}
          </h2>
          <p className="tc-text-muted mt-2 text-sm leading-relaxed">
            Real releases from your birth year — with legal 30-second song previews from Apple Music
            / iTunes. Nothing plays automatically.
          </p>
        </div>

        {/* 1. Interactive Music Player (Indian music first, then International) */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="tc-text-primary inline-flex items-center gap-2 text-xl font-semibold">
              <Volume2 aria-hidden="true" className="tc-accent-violet h-4 w-4" />
              Songs from {year}
            </h3>
            <span className="tc-text-muted text-xs">Official 30s previews · No autoplay</span>
          </div>

          {audioError ? (
            <p className="text-xs" style={{ color: 'var(--accent-danger)' }} role="alert">
              {audioError}
            </p>
          ) : null}

          {musicState.status === 'loading' || musicState.status === 'idle' ? (
            <div className="tc-text-muted flex items-center gap-2.5 py-4 text-sm">
              <Loader2 aria-hidden="true" className="tc-accent-violet h-4 w-4 animate-spin" />
              Loading official song previews for {year}…
            </div>
          ) : musicState.status === 'error' ? (
            <p className="tc-text-muted text-sm">
              Music previews are temporarily unavailable for {year}.
            </p>
          ) : musicState.data.indianTracks.length === 0 &&
            musicState.data.internationalTracks.length === 0 ? (
            <p className="tc-text-muted text-sm">
              No verified song previews were returned for {year}.
            </p>
          ) : (
            <div className="space-y-7">
              {musicState.data.indianTracks.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: '#F5B86E' }}>
                    Indian Music
                  </p>
                  <div className="grid gap-4">
                    {musicState.data.indianTracks.map((track) => (
                      <TrackCard
                        key={track.id}
                        track={track}
                        isPlaying={playingTrackId === track.id}
                        progress={playingTrackId === track.id ? progress : 0}
                        onTogglePlay={handleTogglePlay}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              {musicState.data.internationalTracks.length > 0 ? (
                <div className="space-y-3">
                  <p className="tc-accent-blue text-xs font-semibold uppercase tracking-[0.14em]">
                    International Music
                  </p>
                  <div className="grid gap-4">
                    {musicState.data.internationalTracks.map((track) => (
                      <TrackCard
                        key={track.id}
                        track={track}
                        isPlaying={playingTrackId === track.id}
                        progress={playingTrackId === track.id ? progress : 0}
                        onTogglePlay={handleTogglePlay}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              <p className="tc-text-muted text-xs leading-relaxed">
                {musicState.data.providerNote}
              </p>
            </div>
          )}
        </div>

        {/* 2. Movies & Video Games */}
        {yearProfileState.status === 'loading' || yearProfileState.status === 'idle' ? (
          <div className="tc-text-muted flex items-center gap-2.5 py-4 text-sm">
            <Loader2 aria-hidden="true" className="tc-accent-gold h-4 w-4 animate-spin" />
            Loading films and games from {year}…
          </div>
        ) : data ? (
          <div className="space-y-12 border-t pt-12" style={{ borderColor: 'var(--border-subtle)' }}>
            {movies.length > 0 ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="tc-text-primary inline-flex items-center gap-2 text-xl font-semibold">
                    <Film aria-hidden="true" className="tc-accent-gold h-4 w-4" />
                    Notable films released in {year}
                  </h3>
                  {data.entertainment.film ? (
                    <a
                      href={data.entertainment.film.articleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tc-text-muted inline-flex items-center gap-1 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
                    >
                      {year} in film
                      <ExternalLink aria-hidden="true" className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>

                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {movies.map((movie) => (
                    <article
                      key={movie.title}
                      className="tc-surface flex flex-col overflow-hidden rounded-2xl border transition-[border-color] duration-200 hover:border-[var(--accent-gold)]"
                    >
                      {movie.posterUrl ? (
                        <div className="aspect-[2/3] max-h-[300px] w-full overflow-hidden bg-black/30">
                          <img
                            src={movie.posterUrl}
                            alt={`Artwork for ${movie.title} (${movie.year})`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                      ) : (
                        <div
                          className="flex aspect-[2/3] max-h-[240px] w-full flex-col items-center justify-center p-6 text-center"
                          style={{
                            background:
                              'linear-gradient(160deg, rgba(167,139,250,0.16), rgba(96,165,250,0.08))',
                          }}
                        >
                          <Film aria-hidden="true" className="tc-accent-gold mb-2 h-8 w-8 opacity-75" />
                          <p className="tc-text-muted text-xs">{movie.year} release</p>
                        </div>
                      )}

                      <div className="flex flex-1 flex-col gap-2 p-5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="tc-text-primary text-base font-semibold leading-snug">
                            {movie.title}
                          </h4>
                          <span className="tc-accent-gold tabular-nums shrink-0 text-xs font-medium">
                            {movie.year}
                          </span>
                        </div>
                        <p className="tc-text-secondary flex-1 text-xs leading-relaxed">
                          {movie.description}
                        </p>
                        <a
                          href={movie.articleUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tc-text-muted mt-1 inline-flex items-center gap-1 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
                        >
                          Wikipedia source
                          <ExternalLink aria-hidden="true" className="h-3 w-3" />
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : null}

            {hasGames && gamesSection ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="tc-text-primary inline-flex items-center gap-2 text-lg font-semibold">
                    <Gamepad2 aria-hidden="true" className="tc-accent-blue h-4 w-4" />
                    Video games released in {year}
                  </h3>
                  <a
                    href={gamesSection.articleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tc-text-muted inline-flex items-center gap-1 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
                  >
                    Source
                    <ExternalLink aria-hidden="true" className="h-3 w-3" />
                  </a>
                </div>
                <ul className="tc-divider divide-y border-t">
                  {(gamesSection.highlights.length > 0
                    ? gamesSection.highlights.slice(0, 3)
                    : [gamesSection.summary]
                  )
                    .filter(Boolean)
                    .map((item, idx) => (
                      <li key={idx} className="tc-text-secondary py-3 text-sm leading-relaxed">
                        {item}
                      </li>
                    ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
