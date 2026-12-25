import { BrandMark } from './BrandMark';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="tc-divider border-t px-5 py-12 sm:px-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <BrandMark className="mt-0.5 h-6 w-6 shrink-0" />
          <div>
            <p className="tc-text-primary font-[family-name:var(--font-display)] text-sm font-semibold tracking-[0.06em]">
              TIME CAPSULE
            </p>
            <p className="tc-text-muted mt-0.5 text-xs">Your Life. Your Date. Your Universe.</p>
          </div>
        </div>

        <p className="tc-text-muted max-w-md text-xs leading-relaxed sm:text-right">
          Powered by Astronomy Engine, NASA, Wikimedia / Wikipedia, World Bank Open Data, and
          Open-Meteo. No account required.
        </p>
      </div>

      <div className="tc-divider tc-text-muted mx-auto mt-8 flex max-w-5xl flex-col gap-2 border-t pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
        <p>© {year} TIME CAPSULE</p>
        <p>Dates displayed in DD-MM-YYYY format everywhere.</p>
      </div>
    </footer>
  );
}
