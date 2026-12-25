import { Globe2, History, Lock, Orbit } from 'lucide-react';

interface PreviewItem {
  stage: string;
  title: string;
  description: string;
  source: string;
  icon: typeof Orbit;
  accent: string;
}

const PREVIEWS: readonly PreviewItem[] = [
  {
    stage: 'Stage 4',
    title: 'Solar System Stage',
    description:
      'An interactive 3D celestial scene rendered with Three.js and React Three Fiber, synchronizing planetary positions, solar lighting, and camera focus to your chosen date.',
    source: 'Three.js / React Three Fiber',
    icon: Orbit,
    accent: 'text-[#8B6CFF]',
  },
  {
    stage: 'Stage 3',
    title: 'Historical & Earth Archives',
    description:
      'Verified public feeds aggregated through the Express backend—bringing together astronomy imagery, historical milestones, recorded weather, and seismic activity without exposing keys.',
    source: 'NASA, Open-Meteo, Wikimedia, USGS',
    icon: History,
    accent: 'text-[#4DA3FF]',
  },
  {
    stage: 'Stage 5',
    title: 'Interactive World Map',
    description:
      'Explore geographic context on an attributed OpenStreetMap canvas with Leaflet markers, clustered event layers, and clean popups synced to the active date and place.',
    source: 'Leaflet & OpenStreetMap',
    icon: Globe2,
    accent: 'text-[#D9B66C]',
  },
  {
    stage: 'Stage 6',
    title: 'Personal Time Capsules',
    description:
      'Authenticated users will compose, seal with optional future unlock dates, and revisit private memories protected by Firebase Authentication and least-privilege Firestore rules.',
    source: 'Firebase Auth & Cloud Firestore',
    icon: Lock,
    accent: 'text-[#5CD6A9]',
  },
];

export function FeaturePreviews() {
  return (
    <section
      id="previews"
      aria-labelledby="previews-heading"
      className="border-t border-white/8 px-5 py-24 sm:px-8 sm:py-28"
    >
      <div className="mx-auto max-w-5xl">
        <div className="max-w-2xl">
          <h2
            id="previews-heading"
            className="text-3xl font-semibold tracking-[-0.03em] text-[#F2F4FA] sm:text-4xl"
          >
            Built to open one moment at a time
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#9AA6C1]">
            Stages 2–5 power the Interactive 3D Solar System, Earth Explorer, Astronomy Engine, and
            live archive feeds above. Personal Time Capsules arrive next.
          </p>
        </div>

        <div className="mt-14 divide-y divide-white/8 border-y border-white/8">
          {PREVIEWS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="grid gap-5 py-9 md:grid-cols-[120px_1fr_220px] md:items-start md:gap-8"
              >
                <div className="flex items-center gap-3 md:flex-col md:items-start md:gap-2">
                  <Icon aria-hidden="true" className={`h-5 w-5 ${item.accent}`} />
                  <span className="tabular-nums text-xs font-medium text-[#9AA6C1]">
                    {item.stage}
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#F2F4FA]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#9AA6C1] sm:text-[15px]">
                    {item.description}
                  </p>
                </div>

                <div className="text-xs text-[#8793AF] md:pt-1 md:text-right">
                  <span className="block text-[#C7D0E4]">{item.source}</span>
                  <span className="mt-1 block">Planned module</span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
