export interface HealthResponse {
  status: 'ok';
  service: string;
  version: string;
  stage: number;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
}

export type HealthState =
  | { status: 'loading' }
  | { status: 'healthy'; data: HealthResponse; checkedAt: Date }
  | { status: 'error'; message: string; checkedAt: Date };

export type GenderOption = 'male' | 'female' | 'prefer-not-to-say';

export interface SelectedBirthplace {
  label: string;
  name: string;
  admin1: string | null;
  country: string | null;
  latitude: number;
  longitude: number;
  timeZone: string | null;
}

export interface ValidatedMoment {
  isoDate: string; // Internal API format: YYYY-MM-DD
  dmyDate: string; // User-facing format: DD-MM-YYYY
  formattedDate: string; // Day-first display: "Monday, 25 December 2006"
  location: string | null;
  selectedLocation: SelectedBirthplace | null;
  gender: GenderOption | null;
}

export type DateValidationResult =
  | { ok: true; value: ValidatedMoment }
  | { ok: false; field: 'date' | 'location'; message: string };
