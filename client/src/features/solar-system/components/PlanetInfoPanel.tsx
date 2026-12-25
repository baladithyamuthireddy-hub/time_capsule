import { isoToDmy } from '../../../lib/dateValidation';
import type { SolarSystemBodyState } from '../data/solarSystemAdapter';

interface PlanetInfoPanelProps {
  body: SolarSystemBodyState;
  activeIsoDate: string;
}

export function PlanetInfoPanel({ body, activeIsoDate }: PlanetInfoPanelProps) {
  const { meta } = body;

  return (
    <aside
      aria-label={`${meta.name} details`}
      className="rounded-2xl border border-white/15 bg-[#050914]/88 p-5 text-[#F2F4FA] backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#9AA6C1]">
            {meta.type}
          </p>
          <h3 className="mt-0.5 text-2xl font-semibold tracking-[-0.02em] text-white">
            <span className="mr-1.5" style={{ color: meta.color }} aria-hidden="true">
              {meta.symbol}
            </span>
            {meta.name}
          </h3>
        </div>
        <span className="tabular-nums rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] text-[#F5D58A]">
          {isoToDmy(activeIsoDate)}
        </span>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-[#CBD5E1]">{meta.description}</p>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/10 pt-3.5 text-xs">
        <div>
          <dt className="text-[#8793AF]">From the Sun</dt>
          <dd className="tabular-nums mt-0.5 font-medium text-white">{meta.distanceFromSunLabel}</dd>
        </div>

        <div>
          <dt className="text-[#8793AF]">Diameter</dt>
          <dd className="tabular-nums mt-0.5 font-medium text-white">{meta.diameterLabel}</dd>
        </div>

        <div>
          <dt className="text-[#8793AF]">Length of year</dt>
          <dd className="tabular-nums mt-0.5 font-medium text-white">{meta.yearLengthLabel}</dd>
        </div>

        <div>
          <dt className="text-[#8793AF]">Known moons</dt>
          <dd className="tabular-nums mt-0.5 font-medium text-white">{meta.knownMoonsLabel}</dd>
        </div>
      </dl>

      <p className="mt-3.5 rounded-xl border border-white/10 bg-white/5 p-3 text-[11px] leading-relaxed text-[#E2E8F0]">
        <strong className="font-semibold text-[#F5D58A]">Did you know?</strong> {meta.funFact}
      </p>

      {body.id !== 'sun' && body.id !== 'earth' ? (
        <p className="mt-2.5 text-[11px] text-[#9AA6C1]">
          Where it stood: shown at its actual spot around the Sun on {isoToDmy(activeIsoDate)}
          {body.constellationName ? ` (seen toward ${body.constellationName} from Earth)` : ''}.
        </p>
      ) : null}
    </aside>
  );
}
