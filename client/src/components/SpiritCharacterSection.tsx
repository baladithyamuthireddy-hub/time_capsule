import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Clapperboard, ExternalLink, RefreshCw, Sparkles } from 'lucide-react';
import type { SpiritCharacter } from '../data/spiritCharacters';
import { fetchWikiImage } from '../lib/dataApi';
import type { GenderOption } from '../types/capsule';

interface SpiritCharacterSectionProps {
  character: SpiritCharacter;
  gender: GenderOption | null;
  birthYear: number;
  poolCount: number;
  seenCount: number;
  onShuffle: () => void;
}

interface ArtCacheEntry {
  imageUrl: string | null;
  pageUrl: string;
}

const charArtCache = new Map<string, ArtCacheEntry>();

export function SpiritCharacterSection({
  character,
  gender,
  birthYear,
  poolCount,
  seenCount,
  onShuffle,
}: SpiritCharacterSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [wikiArt, setWikiArt] = useState<ArtCacheEntry | null>(
    character.wikiTitle ? (charArtCache.get(character.wikiTitle) ?? null) : null,
  );
  const [loadingArt, setLoadingArt] = useState(
    Boolean(character.wikiTitle && !charArtCache.has(character.wikiTitle)),
  );
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    if (!character.wikiTitle) {
      setWikiArt(null);
      setLoadingArt(false);
      return;
    }

    const cached = charArtCache.get(character.wikiTitle);
    if (cached) {
      setWikiArt(cached);
      setLoadingArt(false);
      return;
    }

    const controller = new AbortController();
    setLoadingArt(true);
    setWikiArt(null);

    fetchWikiImage(character.wikiTitle, controller.signal)
      .then((res) => {
        const entry: ArtCacheEntry = { imageUrl: res.imageUrl, pageUrl: res.pageUrl };
        charArtCache.set(character.wikiTitle!, entry);
        if (!controller.signal.aborted) {
          setWikiArt(entry);
          setLoadingArt(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadingArt(false);
        }
      });

    return () => controller.abort();
  }, [character.wikiTitle]);

  const imageSrc = character.localImage ?? wikiArt?.imageUrl ?? null;
  const MediumIcon = character.medium === 'Movie' ? Clapperboard : BookOpen;
  const poolLabel =
    gender === 'male'
      ? 'Male characters'
      : gender === 'female'
        ? 'Female characters'
        : 'Mixed characters';

  return (
    <section
      id="spirit-character"
      aria-labelledby="spirit-character-heading"
      className="tc-divider border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="tc-accent-violet text-xs font-medium tracking-[0.16em] uppercase">
              Story Match · {poolLabel} ({seenCount}/{poolCount})
            </p>
            <h2
              id="spirit-character-heading"
              className="tc-text-primary mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
            >
              Your Spirit Character
            </h2>
          </div>

          <button
            type="button"
            onClick={onShuffle}
            className="tc-text-primary inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-[border-color,background-color,transform] duration-150 ease-out hover:border-[var(--accent-violet)] active:scale-[0.96]"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
            Discover Another Character
          </button>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={character.id}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="tc-surface mt-10 grid gap-8 overflow-hidden rounded-2xl border p-5 sm:p-7 md:grid-cols-[minmax(0,320px)_1fr] md:items-center md:gap-12"
          >
            <div
              className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border shadow-xl"
              style={{
                borderColor: `${character.accent}55`,
                background: `linear-gradient(145deg, ${character.accent}24, rgba(8,11,24,0.68) 75%)`,
              }}
            >
              {imageSrc && !imgFailed ? (
                <img
                  src={imageSrc}
                  alt={`${character.name} — ${character.artCredit}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover object-top transition-transform duration-500 ease-out hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Sparkles
                    aria-hidden="true"
                    className={`h-8 w-8 ${loadingArt ? 'animate-pulse' : ''}`}
                    style={{ color: character.accent }}
                  />
                  <p className="tc-text-muted text-xs">
                    {loadingArt ? `Loading ${character.name} artwork…` : character.artCredit}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <p className="tc-text-muted inline-flex items-center gap-1.5 text-xs font-medium">
                <MediumIcon aria-hidden="true" className="h-3.5 w-3.5" style={{ color: character.accent }} />
                {character.medium} · {character.workTitle}
              </p>

              <h3 className="tc-text-primary text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
                {character.name}
              </h3>

              <div className="flex flex-wrap gap-2">
                {character.traits.map((trait) => (
                  <span
                    key={trait}
                    className="rounded-full border px-3 py-1 text-xs font-medium"
                    style={{
                      borderColor: `${character.accent}55`,
                      color: 'var(--text-primary)',
                    }}
                  >
                    {trait}
                  </span>
                ))}
              </div>

              <p className="tc-text-secondary max-w-xl text-base leading-relaxed">
                {character.matchExplanation} A fun pairing for your {birthYear} time capsule.
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
                <a
                  href={character.referenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tc-text-primary inline-flex items-center gap-1 underline underline-offset-4 hover:opacity-80"
                >
                  About {character.name}
                  <ExternalLink aria-hidden="true" className="h-3 w-3" />
                </a>
                <span className="tc-text-muted">{character.artCredit}</span>
              </div>

              <p className="tc-text-muted border-t pt-3 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                This is a fun personality-inspired recommendation for entertainment — not a
                scientific personality assessment.
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
