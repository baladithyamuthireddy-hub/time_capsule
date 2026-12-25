import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ExternalLink, RefreshCw, Sparkles } from 'lucide-react';
import type { SpiritAnimal } from '../data/spiritAnimals';
import { fetchWikiImage } from '../lib/dataApi';

interface SpiritAnimalSectionProps {
  animal: SpiritAnimal;
  onShuffle: () => void;
}

interface PhotoCacheEntry {
  imageUrl: string | null;
  pageUrl: string;
}

const animalPhotoCache = new Map<string, PhotoCacheEntry>();

export function SpiritAnimalSection({ animal, onShuffle }: SpiritAnimalSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [photo, setPhoto] = useState<PhotoCacheEntry | null>(
    animalPhotoCache.get(animal.wikiTitle) ?? null,
  );
  const [loadingPhoto, setLoadingPhoto] = useState(!animalPhotoCache.has(animal.wikiTitle));
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    const cached = animalPhotoCache.get(animal.wikiTitle);
    if (cached) {
      setPhoto(cached);
      setLoadingPhoto(false);
      return;
    }

    const controller = new AbortController();
    setLoadingPhoto(true);
    setPhoto(null);

    fetchWikiImage(animal.wikiTitle, controller.signal)
      .then((res) => {
        const entry: PhotoCacheEntry = {
          imageUrl: res.imageUrl,
          pageUrl: res.pageUrl,
        };
        animalPhotoCache.set(animal.wikiTitle, entry);
        if (!controller.signal.aborted) {
          setPhoto(entry);
          setLoadingPhoto(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadingPhoto(false);
        }
      });

    return () => controller.abort();
  }, [animal.wikiTitle]);

  return (
    <section
      id="spirit-animal"
      aria-labelledby="spirit-animal-heading"
      className="tc-divider border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="tc-accent-blue text-xs font-medium tracking-[0.16em] uppercase">
              For fun &amp; entertainment
            </p>
            <h2
              id="spirit-animal-heading"
              className="tc-text-primary mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
            >
              Your Spirit Animal
            </h2>
          </div>

          <button
            type="button"
            onClick={onShuffle}
            className="tc-text-primary inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-[border-color,background-color,transform] duration-150 ease-out hover:border-[var(--accent-blue)] active:scale-[0.96]"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
            Generate Another Animal
          </button>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={animal.id}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mt-10 grid gap-8 md:grid-cols-[minmax(0,360px)_1fr] md:items-center md:gap-12"
          >
            {/* Large real wildlife photograph via Wikimedia Commons */}
            <div
              className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border shadow-xl"
              style={{
                borderColor: `${animal.accent}55`,
                background: `radial-gradient(circle at 40% 35%, ${animal.accent}28, rgba(8,11,24,0.65) 75%)`,
              }}
            >
              {photo?.imageUrl && !imgFailed ? (
                <img
                  src={photo.imageUrl}
                  alt={`Wildlife photograph of a ${animal.name}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover object-center transition-transform duration-500 ease-out hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Sparkles
                    aria-hidden="true"
                    className={`h-8 w-8 ${loadingPhoto ? 'animate-pulse' : ''}`}
                    style={{ color: animal.accent }}
                  />
                  <p className="tc-text-muted text-xs">
                    {loadingPhoto ? `Loading ${animal.name} photo…` : `${animal.name} · ${animal.element}`}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <p className="tc-text-muted text-xs font-medium">
                Cosmic element · {animal.element}
              </p>
              <h3 className="tc-text-primary text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
                {animal.name}
              </h3>

              <div className="flex flex-wrap gap-2">
                {animal.traits.map((trait) => (
                  <span
                    key={trait}
                    className="rounded-full border px-3 py-1 text-xs font-medium"
                    style={{
                      borderColor: `${animal.accent}55`,
                      color: 'var(--text-primary)',
                    }}
                  >
                    {trait}
                  </span>
                ))}
              </div>

              <p className="tc-text-secondary max-w-xl text-base leading-relaxed">
                {animal.description}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs">
                <span className="tc-text-muted">
                  Randomly paired for entertainment — not a scientific personality assessment.
                </span>
                {photo?.pageUrl ? (
                  <a
                    href={photo.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tc-text-muted inline-flex items-center gap-1 underline underline-offset-4 hover:text-[var(--text-primary)]"
                  >
                    Photo source (Wikimedia)
                    <ExternalLink aria-hidden="true" className="h-3 w-3" />
                  </a>
                ) : null}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
