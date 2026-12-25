export function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="border-t border-white/8 px-5 py-24 sm:px-8 sm:py-28"
    >
      <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-start lg:gap-16">
        <div>
          <h2
            id="about-heading"
            className="text-3xl font-semibold tracking-[-0.03em] text-[#F2F4FA] sm:text-4xl"
          >
            About TIME CAPSULE
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#9AA6C1]">
            Most apps bury meaningful dates in feeds or folders. TIME CAPSULE treats a date and
            place as a coordinate—connecting personal milestones with the verified public record of
            Earth and sky from that day.
          </p>
        </div>

        <dl className="divide-y divide-white/8 border-y border-white/8 text-sm">
          <div className="grid gap-1 py-5 sm:grid-cols-[160px_1fr] sm:gap-6">
            <dt className="font-medium text-[#F2F4FA]">Real data only</dt>
            <dd className="leading-relaxed text-[#9AA6C1]">
              Every astronomical, weather, seismic, and historical record will come from documented
              APIs—NASA, Open-Meteo, Wikimedia, and USGS—cached and validated server-side.
            </dd>
          </div>
          <div className="grid gap-1 py-5 sm:grid-cols-[160px_1fr] sm:gap-6">
            <dt className="font-medium text-[#F2F4FA]">Separated architecture</dt>
            <dd className="leading-relaxed text-[#9AA6C1]">
              A React, TypeScript, and Vite frontend communicates with a dedicated Node.js and
              Express API so secrets, rate limits, and validation stay off the client.
            </dd>
          </div>
          <div className="grid gap-1 py-5 sm:grid-cols-[160px_1fr] sm:gap-6">
            <dt className="font-medium text-[#F2F4FA]">Accessible by design</dt>
            <dd className="leading-relaxed text-[#9AA6C1]">
              Keyboard navigation, high-contrast midnight typography, and automatic
              reduced-motion fallbacks are built into the foundation from day one.
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
