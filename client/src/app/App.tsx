import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Footer } from '../components/Footer';
import { HeroForm } from '../components/HeroForm';
import { Navbar } from '../components/Navbar';
import { ResultsIntro } from '../components/ResultsIntro';
import { StarfieldBackground } from '../components/StarfieldBackground';
import {
  getInitialSpiritAnimal,
  pickNextUnseenSpiritAnimal,
  type SpiritAnimal,
} from '../data/spiritAnimals';
import {
  getCharacterPoolForGender,
  getInitialSpiritCharacter,
  pickNextUnseenSpiritCharacter,
  type SpiritCharacter,
} from '../data/spiritCharacters';
import { useTheme } from '../hooks/useTheme';
import {
  fetchBirthdayDiscovery,
  fetchHistoricalWeather,
  fetchMusicForYear,
  fetchNasaData,
  fetchYearProfile,
} from '../lib/dataApi';
import type { AstronomyReport, ResolvedLocation } from '../types/astronomy';
import type { ValidatedMoment } from '../types/capsule';
import type {
  AsyncSectionState,
  BirthdayDiscoveryResponse,
  MusicResponse,
  NasaResponse,
  WeatherResponse,
  YearProfileResponse,
} from '../types/data';

const CinematicJourney = lazy(() =>
  import('../features/cosmic-journey/CinematicJourney').then((m) => ({
    default: m.CinematicJourney,
  })),
);
const SolarSystemExperience = lazy(() =>
  import('../features/solar-system/SolarSystemExperience').then((m) => ({
    default: m.SolarSystemExperience,
  })),
);
const LifeInNumbersSection = lazy(() =>
  import('../components/LifeInNumbersSection').then((m) => ({
    default: m.LifeInNumbersSection,
  })),
);
const CosmicBirthdaySection = lazy(() =>
  import('../components/CosmicBirthdaySection').then((m) => ({
    default: m.CosmicBirthdaySection,
  })),
);
const IndiaOnBirthdaySection = lazy(() =>
  import('../components/IndiaOnBirthdaySection').then((m) => ({
    default: m.IndiaOnBirthdaySection,
  })),
);
const WorldOnBirthdaySection = lazy(() =>
  import('../components/WorldOnBirthdaySection').then((m) => ({
    default: m.WorldOnBirthdaySection,
  })),
);
const BirthdayTwinsSection = lazy(() =>
  import('../components/BirthdayTwinsSection').then((m) => ({
    default: m.BirthdayTwinsSection,
  })),
);
const WorldWhenBornSection = lazy(() =>
  import('../components/WorldWhenBornSection').then((m) => ({
    default: m.WorldWhenBornSection,
  })),
);
const IndianCultureSection = lazy(() =>
  import('../components/IndianCultureSection').then((m) => ({
    default: m.IndianCultureSection,
  })),
);
const EntertainmentSection = lazy(() =>
  import('../components/EntertainmentSection').then((m) => ({
    default: m.EntertainmentSection,
  })),
);
const SpiritAnimalSection = lazy(() =>
  import('../components/SpiritAnimalSection').then((m) => ({
    default: m.SpiritAnimalSection,
  })),
);
const SpiritCharacterSection = lazy(() =>
  import('../components/SpiritCharacterSection').then((m) => ({
    default: m.SpiritCharacterSection,
  })),
);

function SectionFallback() {
  return (
    <section className="tc-divider tc-text-muted border-t px-5 py-16 text-center text-sm">
      Loading chapter…
    </section>
  );
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

function TimeCapsuleShell() {
  const { theme, toggleTheme } = useTheme();
  const [activeMoment, setActiveMoment] = useState<ValidatedMoment | null>(null);
  const [resolvedLocation, setResolvedLocation] = useState<ResolvedLocation | null>(null);
  const [report, setReport] = useState<AstronomyReport | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  // Fullscreen 5-scene Cinematic Solar System Journey overlay
  const [showJourney, setShowJourney] = useState(false);
  const [journeyReplayKey, setJourneyReplayKey] = useState(0);

  const [discoveryState, setDiscoveryState] = useState<
    AsyncSectionState<BirthdayDiscoveryResponse>
  >({ status: 'idle' });
  const [nasaState, setNasaState] = useState<AsyncSectionState<NasaResponse>>({ status: 'idle' });
  const [weatherState, setWeatherState] = useState<AsyncSectionState<WeatherResponse>>({
    status: 'idle',
  });
  const [yearProfileState, setYearProfileState] = useState<
    AsyncSectionState<YearProfileResponse>
  >({ status: 'idle' });
  const [musicState, setMusicState] = useState<AsyncSectionState<MusicResponse>>({
    status: 'idle',
  });

  const [spiritAnimal, setSpiritAnimal] = useState<SpiritAnimal | null>(null);
  const [spiritCharacter, setSpiritCharacter] = useState<SpiritCharacter | null>(null);
  const [seenCharacterCount, setSeenCharacterCount] = useState(1);

  const seenAnimalIdsRef = useRef<string[]>([]);
  const seenCharacterIdsRef = useRef<string[]>([]);
  const currentAnimalIdRef = useRef<string | undefined>(undefined);
  const currentCharacterIdRef = useRef<string | undefined>(undefined);

  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  const loadDiscovery = useCallback(async (isoDate: string, signal?: AbortSignal) => {
    setDiscoveryState({ status: 'loading' });
    try {
      const data = await fetchBirthdayDiscovery(isoDate, signal);
      if (!signal?.aborted) setDiscoveryState({ status: 'success', data });
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      setDiscoveryState({
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to load India and world birthday history.',
      });
    }
  }, []);

  const loadYearProfile = useCallback(async (isoDate: string, signal?: AbortSignal) => {
    setYearProfileState({ status: 'loading' });
    try {
      const data = await fetchYearProfile(isoDate, signal);
      if (!signal?.aborted) setYearProfileState({ status: 'success', data });
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      setYearProfileState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Unable to load birth-year overview.',
      });
    }
  }, []);

  const loadMusic = useCallback(async (year: number, signal?: AbortSignal) => {
    setMusicState({ status: 'loading' });
    try {
      const data = await fetchMusicForYear(year, signal);
      if (!signal?.aborted) setMusicState({ status: 'success', data });
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      setMusicState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Unable to load songs for this year.',
      });
    }
  }, []);

  const loadNasa = useCallback(async (isoDate: string, signal?: AbortSignal) => {
    setNasaState({ status: 'loading' });
    try {
      const data = await fetchNasaData(isoDate, signal);
      if (!signal?.aborted) setNasaState({ status: 'success', data });
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      setNasaState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Unable to load NASA imagery.',
      });
    }
  }, []);

  const loadWeather = useCallback(
    async (isoDate: string, location: ResolvedLocation, signal?: AbortSignal) => {
      setWeatherState({ status: 'loading' });
      try {
        const data = await fetchHistoricalWeather(
          isoDate,
          location.latitude,
          location.longitude,
          signal,
        );
        if (!signal?.aborted) setWeatherState({ status: 'success', data });
      } catch (err) {
        if (isAbortError(err) || signal?.aborted) return;
        setWeatherState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Historical weather unavailable.',
        });
      }
    },
    [],
  );

  const handleOpenCapsule = useCallback(
    async (moment: ValidatedMoment) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      setIsOpening(true);
      setCalcError(null);
      setActiveMoment(moment);

      // Spirit Animal is strictly independent of gender
      const initialAnimal = getInitialSpiritAnimal(moment.isoDate);
      setSpiritAnimal(initialAnimal);
      seenAnimalIdsRef.current = [initialAnimal.id];
      currentAnimalIdRef.current = initialAnimal.id;

      // Spirit Character follows optional gender preference (male / female / mixed)
      const initialCharacter = getInitialSpiritCharacter(moment.isoDate, moment.gender);
      setSpiritCharacter(initialCharacter);
      seenCharacterIdsRef.current = [initialCharacter.id];
      currentCharacterIdRef.current = initialCharacter.id;
      setSeenCharacterCount(1);

      const birthYr = Number(moment.isoDate.slice(0, 4));

      // Fetch independent external data archives in parallel while cinematic journey runs
      void loadDiscovery(moment.isoDate, controller.signal);
      void loadYearProfile(moment.isoDate, controller.signal);
      void loadMusic(birthYr, controller.signal);
      void loadNasa(moment.isoDate, controller.signal);

      try {
        // Strictly trust ONLY confirmed autocomplete / quick-city coordinates (never guess unconfirmed text)
        const confirmedLocation: ResolvedLocation | null = moment.selectedLocation
          ? {
              label: moment.selectedLocation.label,
              latitude: moment.selectedLocation.latitude,
              longitude: moment.selectedLocation.longitude,
              source: 'geocoded',
              timeZone: moment.selectedLocation.timeZone,
            }
          : null;

        const { calculateAstronomyReport } = await import('../lib/astronomy');
        const nextReport = calculateAstronomyReport(
          moment.isoDate,
          confirmedLocation?.label ?? null,
          confirmedLocation,
        );

        if (!controller.signal.aborted) {
          setReport(nextReport);
          setResolvedLocation(confirmedLocation);
          setJourneyReplayKey((k) => k + 1);
          setShowJourney(true);
          setIsOpening(false);
        }

        if (confirmedLocation && !controller.signal.aborted) {
          void loadWeather(moment.isoDate, confirmedLocation, controller.signal);
        } else if (!controller.signal.aborted) {
          setWeatherState({ status: 'idle' });
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setReport(null);
          setShowJourney(false);
          setIsOpening(false);
          setCalcError(
            err instanceof Error
              ? err.message
              : 'Unable to calculate astronomical details for that date.',
          );
        }
      }
    },
    [loadDiscovery, loadMusic, loadNasa, loadWeather, loadYearProfile],
  );

  const handleFinishJourney = useCallback(() => {
    setShowJourney(false);
    window.setTimeout(() => {
      // Transition straight to the interactive Solar System right after the Moon reveal
      const target =
        document.getElementById('solar-system-explore') ??
        document.getElementById('moon-reveal');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }, []);

  const handleReplayJourney = useCallback(() => {
    setJourneyReplayKey((k) => k + 1);
    setShowJourney(true);
  }, []);

  const handleShuffleAnimal = useCallback(() => {
    const { animal, nextSeenIds } = pickNextUnseenSpiritAnimal(
      seenAnimalIdsRef.current,
      currentAnimalIdRef.current,
    );
    seenAnimalIdsRef.current = nextSeenIds;
    currentAnimalIdRef.current = animal.id;
    setSpiritAnimal(animal);
  }, []);

  const handleShuffleCharacter = useCallback(() => {
    const gender = activeMoment?.gender ?? null;
    const { character, nextSeenIds } = pickNextUnseenSpiritCharacter(
      gender,
      seenCharacterIdsRef.current,
      currentCharacterIdRef.current,
    );
    seenCharacterIdsRef.current = nextSeenIds;
    currentCharacterIdRef.current = character.id;
    setSeenCharacterCount(nextSeenIds.length);
    setSpiritCharacter(character);
  }, [activeMoment?.gender]);

  const handleReset = useCallback(() => {
    controllerRef.current?.abort();
    setShowJourney(false);
    setActiveMoment(null);
    setResolvedLocation(null);
    setReport(null);
    setCalcError(null);
    setDiscoveryState({ status: 'idle' });
    setNasaState({ status: 'idle' });
    setWeatherState({ status: 'idle' });
    setYearProfileState({ status: 'idle' });
    setMusicState({ status: 'idle' });
    setSpiritAnimal(null);
    seenAnimalIdsRef.current = [];
    currentAnimalIdRef.current = undefined;
    setSpiritCharacter(null);
    seenCharacterIdsRef.current = [];
    currentCharacterIdRef.current = undefined;
    setSeenCharacterCount(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const birthYear = activeMoment ? Number(activeMoment.isoDate.slice(0, 4)) : 2000;
  const characterPoolCount = activeMoment
    ? getCharacterPoolForGender(activeMoment.gender).length
    : 0;

  return (
    <div id="top" className="relative min-h-svh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
        style={{ backgroundColor: 'var(--cta-bg)', color: 'var(--cta-text)' }}
      >
        Skip to main content
      </a>

      <StarfieldBackground theme={theme} />

      {/* 1. Fullscreen Cinematic 5-Scene Solar System Journey */}
      {showJourney && activeMoment && report ? (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040712] text-sm text-white/80">
              Preparing your cosmic journey…
            </div>
          }
        >
          <CinematicJourney
            isoDate={activeMoment.isoDate}
            dmyDate={activeMoment.dmyDate}
            moon={report.moon}
            replayKey={journeyReplayKey}
            onFinish={handleFinishJourney}
            onReplay={handleReplayJourney}
          />
        </Suspense>
      ) : null}

      <div className="relative z-10 flex min-h-svh flex-col">
        <Navbar theme={theme} onToggleTheme={toggleTheme} hasResults={activeMoment !== null} />

        <main id="main-content" className="flex-1">
          <HeroForm
            onSubmitMoment={(moment) => void handleOpenCapsule(moment)}
            isSubmitting={isOpening}
            externalLocation={resolvedLocation?.label ?? null}
          />

          {calcError ? (
            <div className="mx-auto max-w-3xl px-5 pb-12 sm:px-8">
              <div
                role="alert"
                className="tc-surface flex items-start gap-2.5 rounded-xl border p-4 text-sm"
                style={{ color: 'var(--accent-danger)' }}
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{calcError}</span>
              </div>
            </div>
          ) : null}

          {activeMoment ? (
            <>
              {/* 2. Historical Moon Reveal */}
              <ResultsIntro
                moment={activeMoment}
                resolvedLocation={resolvedLocation}
                report={report}
                onReplayJourney={handleReplayJourney}
                onReset={handleReset}
              />

              {/* 3. Interactive Solar System right after the Moon reveal */}
              {report ? (
                <Suspense fallback={<SectionFallback />}>
                  <SolarSystemExperience baseIsoDate={activeMoment.isoDate} />
                </Suspense>
              ) : null}

              {/* 4. Your Life in Numbers (Heartbeats & Breaths visuals) */}
              <Suspense fallback={<SectionFallback />}>
                <LifeInNumbersSection
                  isoDate={activeMoment.isoDate}
                  dmyDate={activeMoment.dmyDate}
                />
              </Suspense>

              {/* 5. Cosmic Birthday */}
              {report ? (
                <Suspense fallback={<SectionFallback />}>
                  <CosmicBirthdaySection
                    dmyDate={activeMoment.dmyDate}
                    report={report}
                    nasaState={nasaState}
                    onReplayJourney={handleReplayJourney}
                  />
                </Suspense>
              ) : null}

              {/* 6. India on Your Birthday */}
              <Suspense fallback={<SectionFallback />}>
                <IndiaOnBirthdaySection
                  dmyDate={activeMoment.dmyDate}
                  discoveryState={discoveryState}
                  onRetry={() => void loadDiscovery(activeMoment.isoDate)}
                />
              </Suspense>

              {/* 7. The World on Your Birthday */}
              <Suspense fallback={<SectionFallback />}>
                <WorldOnBirthdaySection
                  dmyDate={activeMoment.dmyDate}
                  discoveryState={discoveryState}
                />
              </Suspense>

              {/* 8. People Who Share Your Birthday */}
              <Suspense fallback={<SectionFallback />}>
                <BirthdayTwinsSection
                  dmyDate={activeMoment.dmyDate}
                  discoveryState={discoveryState}
                />
              </Suspense>

              {/* 9. The Year You Were Born — India and World */}
              <Suspense fallback={<SectionFallback />}>
                <WorldWhenBornSection
                  year={birthYear}
                  dmyDate={activeMoment.dmyDate}
                  location={resolvedLocation}
                  yearProfileState={yearProfileState}
                  weatherState={weatherState}
                  onRetryYear={() => void loadYearProfile(activeMoment.isoDate)}
                />
              </Suspense>

              {/* 10. Your Birthday in Indian Culture */}
              <Suspense fallback={<SectionFallback />}>
                <IndianCultureSection
                  dmyDate={activeMoment.dmyDate}
                  discoveryState={discoveryState}
                />
              </Suspense>

              {/* 11. Movies, Music (playable previews) and Games */}
              <Suspense fallback={<SectionFallback />}>
                <EntertainmentSection
                  year={birthYear}
                  yearProfileState={yearProfileState}
                  musicState={musicState}
                />
              </Suspense>

              {/* 12. Your Spirit Animal (strictly gender-independent) */}
              {spiritAnimal ? (
                <Suspense fallback={<SectionFallback />}>
                  <SpiritAnimalSection
                    animal={spiritAnimal}
                    onShuffle={handleShuffleAnimal}
                  />
                </Suspense>
              ) : null}

              {/* 13. Your Spirit Character (gender-aware movie & novel characters) */}
              {spiritCharacter ? (
                <Suspense fallback={<SectionFallback />}>
                  <SpiritCharacterSection
                    character={spiritCharacter}
                    gender={activeMoment.gender}
                    birthYear={birthYear}
                    poolCount={characterPoolCount}
                    seenCount={seenCharacterCount}
                    onShuffle={handleShuffleCharacter}
                  />
                </Suspense>
              ) : null}
            </>
          ) : null}
        </main>

        <Footer />
      </div>
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <TimeCapsuleShell />
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
