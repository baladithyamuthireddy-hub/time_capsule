import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Moon, Sun, X } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import { BrandMark } from './BrandMark';

interface NavbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  hasResults: boolean;
}

const RESULT_LINKS = [
  { label: 'Cosmic', href: '#cosmic-birthday' },
  { label: 'India', href: '#india-birthday' },
  { label: 'Birthdays', href: '#shared-birthdays' },
  { label: 'Your Year', href: '#world-when-born' },
  { label: 'Culture', href: '#entertainment' },
  { label: 'Spirit', href: '#spirit-animal' },
] as const;

export function Navbar({ theme, onToggleTheme, hasResults }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'var(--bg-glass)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
        <a
          href="#top"
          className="tc-text-primary inline-flex items-center gap-2.5 rounded-md py-1 transition-opacity duration-150 ease-out hover:opacity-80"
        >
          <BrandMark className="h-7 w-7 shrink-0" />
          <span className="font-[family-name:var(--font-display)] text-sm font-semibold tracking-[0.08em]">
            TIME CAPSULE
          </span>
        </a>

        {hasResults ? (
          <nav aria-label="Capsule sections" className="hidden items-center gap-7 md:flex">
            {RESULT_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="tc-text-muted text-sm transition-colors duration-150 ease-out hover:text-[var(--text-primary)]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        ) : null}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border transition-[border-color,background-color,color,transform] duration-150 ease-out active:scale-[0.96]"
            style={{
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            {theme === 'dark' ? (
              <Sun aria-hidden="true" className="h-4 w-4 text-[#F5D58A]" />
            ) : (
              <Moon aria-hidden="true" className="h-4 w-4 text-[#6D4AFF]" />
            )}
          </button>

          {hasResults ? (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-[border-color,transform] duration-150 ease-out active:scale-[0.96] md:hidden"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {mobileOpen ? (
                <X aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Menu aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {mobileOpen && hasResults ? (
          <motion.div
            id="mobile-nav"
            key="mobile-nav"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="border-t px-5 py-3 backdrop-blur-lg md:hidden"
            style={{
              backgroundColor: 'var(--bg-glass)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <nav aria-label="Mobile capsule navigation" className="flex flex-col gap-1">
              {RESULT_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="tc-text-secondary rounded-lg px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
