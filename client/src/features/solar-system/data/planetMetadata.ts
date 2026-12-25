import type { PlanetId } from '../../../types/astronomy.ts';

export type SolarBodyId = 'sun' | 'earth' | PlanetId;

export interface SolarBodyMetadata {
  id: SolarBodyId;
  name: string;
  symbol: string;
  type: string;
  description: string;
  distanceFromSunLabel: string;
  diameterLabel: string;
  yearLengthLabel: string;
  knownMoonsLabel: string;
  funFact: string;
  color: string;
  visualRadius: number;
  orbitRadius: number;
  axialTiltDeg: number;
  orbitInclinationDeg: number;
  rotationSpeed: number; // Illustrative spin speed (rad/sec)
}

export const SOLAR_BODIES_ORDER: readonly SolarBodyId[] = [
  'sun',
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
];

/**
 * NASA Planetary Fact Sheet values paired with friendly plain-English copy
 * and illustrative visual scaling so all eight planets remain readable.
 */
export const SOLAR_BODY_METADATA: Record<SolarBodyId, SolarBodyMetadata> = {
  sun: {
    id: 'sun',
    name: 'Sun',
    symbol: '☉',
    type: 'Star',
    description: 'The glowing star at the centre of our solar system.',
    distanceFromSunLabel: 'Centre of the solar system',
    diameterLabel: '1,392,700 km',
    yearLengthLabel: '—',
    knownMoonsLabel: '8 planets orbit it',
    funFact: 'About 1.3 million Earths could fit inside the Sun.',
    color: '#F6CF7A',
    visualRadius: 2.35,
    orbitRadius: 0,
    axialTiltDeg: 7.25,
    orbitInclinationDeg: 0,
    rotationSpeed: 0.04,
  },
  mercury: {
    id: 'mercury',
    name: 'Mercury',
    symbol: '☿',
    type: 'Rocky planet',
    description: 'The smallest planet and the closest neighbour to the Sun.',
    distanceFromSunLabel: '58 million km',
    diameterLabel: '4,879 km',
    yearLengthLabel: '88 Earth days',
    knownMoonsLabel: '0 moons',
    funFact: 'Even though it is closest to the Sun, it is not the hottest planet — Venus is!',
    color: '#B8C1D1',
    visualRadius: 0.38,
    orbitRadius: 4.8,
    axialTiltDeg: 0.03,
    orbitInclinationDeg: 7.0,
    rotationSpeed: 0.08,
  },
  venus: {
    id: 'venus',
    name: 'Venus',
    symbol: '♀',
    type: 'Rocky planet',
    description: 'Earth’s bright twin wrapped in thick heat-trapping clouds.',
    distanceFromSunLabel: '108 million km',
    diameterLabel: '12,104 km',
    yearLengthLabel: '225 Earth days',
    knownMoonsLabel: '0 moons',
    funFact: 'Venus spins backwards, so the Sun rises in the west there.',
    color: '#E6CFA0',
    visualRadius: 0.56,
    orbitRadius: 6.9,
    axialTiltDeg: 177.36,
    orbitInclinationDeg: 3.39,
    rotationSpeed: -0.04,
  },
  earth: {
    id: 'earth',
    name: 'Earth',
    symbol: '♁',
    type: 'Rocky planet',
    description: 'Our blue home world, alive with oceans, sky, and seasons.',
    distanceFromSunLabel: '150 million km',
    diameterLabel: '12,742 km',
    yearLengthLabel: '365.25 days',
    knownMoonsLabel: '1 moon',
    funFact: 'Earth is the only known planet with liquid water oceans on its surface.',
    color: '#4DA3FF',
    visualRadius: 0.62,
    orbitRadius: 9.4,
    axialTiltDeg: 23.44,
    orbitInclinationDeg: 0,
    rotationSpeed: 0.24,
  },
  mars: {
    id: 'mars',
    name: 'Mars',
    symbol: '♂',
    type: 'Rocky planet',
    description: 'The dusty red world of giant volcanoes and ancient riverbeds.',
    distanceFromSunLabel: '228 million km',
    diameterLabel: '6,779 km',
    yearLengthLabel: '687 Earth days',
    knownMoonsLabel: '2 moons',
    funFact: 'Olympus Mons on Mars is nearly three times taller than Mount Everest.',
    color: '#DF8068',
    visualRadius: 0.46,
    orbitRadius: 12.1,
    axialTiltDeg: 25.19,
    orbitInclinationDeg: 1.85,
    rotationSpeed: 0.22,
  },
  jupiter: {
    id: 'jupiter',
    name: 'Jupiter',
    symbol: '♃',
    type: 'Gas giant',
    description: 'The largest planet — a swirling giant of stripes and storms.',
    distanceFromSunLabel: '778 million km',
    diameterLabel: '139,820 km',
    yearLengthLabel: '11.9 Earth years',
    knownMoonsLabel: '95 confirmed moons',
    funFact: 'Jupiter’s Great Red Spot is a storm bigger than our entire planet.',
    color: '#D9B68C',
    visualRadius: 1.48,
    orbitRadius: 16.4,
    axialTiltDeg: 3.13,
    orbitInclinationDeg: 1.3,
    rotationSpeed: 0.36,
  },
  saturn: {
    id: 'saturn',
    name: 'Saturn',
    symbol: '♄',
    type: 'Gas giant',
    description: 'A golden giant crowned with sweeping icy rings.',
    distanceFromSunLabel: '1.43 billion km',
    diameterLabel: '116,460 km',
    yearLengthLabel: '29.5 Earth years',
    knownMoonsLabel: '146 confirmed moons',
    funFact: 'Saturn’s rings stretch 282,000 km wide yet are often thinner than a city building.',
    color: '#E0CB93',
    visualRadius: 1.24,
    orbitRadius: 21.6,
    axialTiltDeg: 26.73,
    orbitInclinationDeg: 2.49,
    rotationSpeed: 0.32,
  },
  uranus: {
    id: 'uranus',
    name: 'Uranus',
    symbol: '⛢',
    type: 'Ice giant',
    description: 'A serene cyan world that rolls almost completely sideways.',
    distanceFromSunLabel: '2.87 billion km',
    diameterLabel: '50,724 km',
    yearLengthLabel: '84 Earth years',
    knownMoonsLabel: '28 confirmed moons',
    funFact: 'Because it tilts nearly 98°, each pole gets 42 years of sunlight followed by 42 years of night.',
    color: '#88C8E0',
    visualRadius: 0.88,
    orbitRadius: 26.4,
    axialTiltDeg: 97.77,
    orbitInclinationDeg: 0.77,
    rotationSpeed: -0.26,
  },
  neptune: {
    id: 'neptune',
    name: 'Neptune',
    symbol: '♆',
    type: 'Ice giant',
    description: 'The farthest major planet — deep blue and swept by supersonic winds.',
    distanceFromSunLabel: '4.5 billion km',
    diameterLabel: '49,244 km',
    yearLengthLabel: '165 Earth years',
    knownMoonsLabel: '16 confirmed moons',
    funFact: 'Winds on Neptune can race faster than 2,000 km per hour.',
    color: '#6E95F5',
    visualRadius: 0.84,
    orbitRadius: 30.8,
    axialTiltDeg: 28.32,
    orbitInclinationDeg: 1.77,
    rotationSpeed: 0.28,
  },
};
