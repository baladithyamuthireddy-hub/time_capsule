import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { Loader2, MapPin, X } from 'lucide-react';
import { fetchGeocode } from '../lib/dataApi';
import type { SelectedBirthplace } from '../types/capsule';
import type { GeocodeResult } from '../types/data';

interface BirthplaceAutocompleteProps {
  value: string;
  selectedLocation: SelectedBirthplace | null;
  onTextChange: (value: string) => void;
  onSelectLocation: (loc: SelectedBirthplace | null) => void;
  invalid?: boolean;
  errorDescribedBy?: string;
}

function highlightMatch(text: string, query: string) {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <strong className="font-semibold" style={{ color: 'var(--accent-gold)' }}>
        {text.slice(idx, idx + q.length)}
      </strong>
      {text.slice(idx + q.length)}
    </>
  );
}

export function BirthplaceAutocomplete({
  value,
  selectedLocation,
  onTextChange,
  onSelectLocation,
  invalid,
  errorDescribedBy,
}: BirthplaceAutocompleteProps) {
  const listboxId = useId();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  // Outside click closes suggestion dropdown cleanly
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  // Debounced live geocoding suggestions via backend proxy (/api/v1/geocode)
  useEffect(() => {
    const trimmed = value.trim();
    // Skip re-fetching if input already matches confirmed selection
    if (selectedLocation && trimmed === selectedLocation.label) {
      setLoading(false);
      setSearchError(null);
      return;
    }

    if (trimmed.length < 2) {
      setSuggestions([]);
      setHasSearched(false);
      setLoading(false);
      setSearchError(null);
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetchGeocode(trimmed, controller.signal, 6);
        if (!controller.signal.aborted) {
          setSuggestions(res.results);
          setHasSearched(true);
          setLoading(false);
          setActiveIndex(res.results.length > 0 ? 0 : -1);
          setOpen(true);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setHasSearched(true);
          setLoading(false);
          setSearchError('Could not load location suggestions right now.');
          setOpen(true);
        }
      }
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, selectedLocation]);

  const handleSelect = (item: GeocodeResult) => {
    const chosen: SelectedBirthplace = {
      label: item.label,
      name: item.name,
      admin1: item.admin1,
      country: item.country,
      latitude: item.latitude,
      longitude: item.longitude,
      timeZone: item.timeZone,
    };
    onTextChange(item.label);
    onSelectLocation(chosen);
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      if (suggestions.length > 0) setOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % Math.max(1, suggestions.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && open && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]!);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const handleClear = () => {
    onTextChange('');
    onSelectLocation(null);
    setSuggestions([]);
    setHasSearched(false);
    setSearchError(null);
    setOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="mb-2 flex items-center justify-between gap-2">
        <label
          htmlFor="capsule-birthplace"
          className="tc-text-secondary flex items-center gap-1.5 text-xs font-medium"
        >
          <MapPin aria-hidden="true" className="tc-accent-blue h-3.5 w-3.5" />
          Birthplace <span className="tc-text-muted font-normal">(optional)</span>
        </label>
        {selectedLocation ? (
          <span className="tc-text-muted text-[11px]">
            Coords confirmed
          </span>
        ) : null}
      </div>

      <div className="relative flex items-center">
        <input
          ref={inputRef}
          id="capsule-birthplace"
          name="birthplace"
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
          }
          aria-invalid={invalid}
          aria-describedby={errorDescribedBy}
          autoComplete="off"
          placeholder="Search city or town (e.g. Guntur, Hyderabad, London)"
          value={value}
          onFocus={() => {
            if (suggestions.length > 0 && !(selectedLocation && value === selectedLocation.label)) {
              setOpen(true);
            }
          }}
          onChange={(e) => {
            onTextChange(e.target.value);
            if (selectedLocation) onSelectLocation(null);
          }}
          onKeyDown={handleKeyDown}
          className="tc-input h-12 w-full rounded-xl border pl-3.5 pr-11 text-sm transition-[border-color] duration-150 ease-out"
        />

        <div className="absolute right-2 flex items-center">
          {loading ? (
            <Loader2
              aria-label="Searching locations"
              className="tc-accent-blue h-4 w-4 animate-spin"
            />
          ) : value.length > 0 ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear birthplace"
              className="tc-text-muted flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Live suggestion dropdown */}
      {open && value.trim().length >= 2 ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Birthplace suggestions"
          className="tc-surface absolute inset-x-0 top-[calc(100%+6px)] z-40 max-h-64 overflow-y-auto rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-strong)',
          }}
        >
          {loading ? (
            <li className="tc-text-muted flex items-center gap-2 px-3 py-2.5 text-xs">
              <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
              Searching locations…
            </li>
          ) : searchError ? (
            <li className="px-3 py-2.5 text-xs" style={{ color: 'var(--accent-danger)' }}>
              {searchError}
            </li>
          ) : suggestions.length === 0 && hasSearched ? (
            <li className="tc-text-muted px-3 py-2.5 text-xs">
              No matching locations found for “{value.trim()}”.
            </li>
          ) : (
            suggestions.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <li
                  key={`${item.id}-${item.latitude}-${item.longitude}`}
                  id={`${listboxId}-opt-${idx}`}
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(item);
                  }}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs transition-colors duration-100"
                  style={{
                    backgroundColor: isActive ? 'rgba(167, 139, 250, 0.16)' : 'transparent',
                  }}
                >
                  <MapPin
                    aria-hidden="true"
                    className="tc-accent-blue mt-0.5 h-3.5 w-3.5 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="tc-text-primary truncate font-medium">
                      {highlightMatch(item.name, value)}
                    </p>
                    <p className="tc-text-muted truncate text-[11px]">
                      {[item.admin1, item.country].filter(Boolean).join(', ')}
                    </p>
                  </div>
                </li>
              );
            })
          )}
        </ul>
      ) : null}
    </div>
  );
}
