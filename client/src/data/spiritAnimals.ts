export interface SpiritAnimal {
  id: string;
  name: string;
  wikiTitle: string;
  element: string;
  accent: string;
  traits: readonly string[];
  description: string;
}

export const SPIRIT_ANIMALS: readonly SpiritAnimal[] = [
  {
    id: 'snow-owl',
    name: 'Snowy Owl',
    wikiTitle: 'Snowy_owl',
    element: 'Night Sky',
    accent: '#A78BFA',
    traits: ['Observant', 'Calm', 'Curious', 'Independent'],
    description:
      'Patient beneath the stars, you notice quiet details everyone else rushes past and enjoy uncovering hidden stories.',
  },
  {
    id: 'red-fox',
    name: 'Red Fox',
    wikiTitle: 'Red_fox',
    element: 'Twilight',
    accent: '#F59E7B',
    traits: ['Clever', 'Adaptable', 'Playful', 'Resourceful'],
    description:
      'Quick on your feet with a mischievous spark, you turn unexpected detours into your best adventures.',
  },
  {
    id: 'humpback-whale',
    name: 'Humpback Whale',
    wikiTitle: 'Humpback_whale',
    element: 'Deep Ocean',
    accent: '#60A5FA',
    traits: ['Soulful', 'Resonant', 'Explorative', 'Gentle'],
    description:
      'A traveler across vast horizons, guided by rhythm, memory, and an unmistakable voice that carries far.',
  },
  {
    id: 'snow-leopard',
    name: 'Snow Leopard',
    wikiTitle: 'Snow_leopard',
    element: 'High Peaks',
    accent: '#C9D2E7',
    traits: ['Independent', 'Graceful', 'Focused', 'Elusive'],
    description:
      'Comfortable in rare altitude, you move with quiet confidence and save your biggest leaps for moments that matter.',
  },
  {
    id: 'raven',
    name: 'Common Raven',
    wikiTitle: 'Common_raven',
    element: 'Eclipse',
    accent: '#A78BFA',
    traits: ['Witty', 'Resourceful', 'Imaginative', 'Perceptive'],
    description:
      'Fascinated by puzzles, myths, and clever shortcuts — you collect memorable facts the way ravens collect bright trinkets.',
  },
  {
    id: 'red-panda',
    name: 'Red Panda',
    wikiTitle: 'Red_panda',
    element: 'Cloud Forest',
    accent: '#FB923C',
    traits: ['Charming', 'Expressive', 'Cozy', 'Independent'],
    description:
      'Cozy yet theatrical, you appreciate quiet mornings, aesthetic details, and doing things in your own unmistakable style.',
  },
  {
    id: 'monarch-butterfly',
    name: 'Monarch Butterfly',
    wikiTitle: 'Monarch_butterfly',
    element: 'Sunbeam',
    accent: '#F5D58A',
    traits: ['Transformative', 'Hopeful', 'Bold', 'Graceful'],
    description:
      'Proof that small beginnings can travel thousands of kilometers — every chapter adds a new color to your story.',
  },
  {
    id: 'golden-eagle',
    name: 'Golden Eagle',
    wikiTitle: 'Golden_eagle',
    element: 'Amber Ridge',
    accent: '#F5D58A',
    traits: ['Visionary', 'Courageous', 'Steady', 'Sharp'],
    description:
      'Long-sighted and unflappable, you look past short-term noise toward the bigger story unfolding ahead.',
  },
  {
    id: 'sea-otter',
    name: 'Sea Otter',
    wikiTitle: 'Sea_otter',
    element: 'Coastal Tide',
    accent: '#5CD6A9',
    traits: ['Inventive', 'Warm', 'Lighthearted', 'Social'],
    description:
      'You bring curiosity and humor wherever you drift, keeping your favorite tools — and favorite people — close.',
  },
  {
    id: 'arctic-wolf',
    name: 'Arctic Wolf',
    wikiTitle: 'Arctic_wolf',
    element: 'Winter Wind',
    accent: '#93C5FD',
    traits: ['Loyal', 'Instinctive', 'Resilient', 'Steady'],
    description:
      'Steady in shifting weather, you value the people closest to you and thrive when working toward a shared horizon.',
  },
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function getInitialSpiritAnimal(seedText: string): SpiritAnimal {
  const index = hashString(seedText) % SPIRIT_ANIMALS.length;
  return SPIRIT_ANIMALS[index] ?? SPIRIT_ANIMALS[0]!;
}

/**
 * Picks a random spirit animal avoiding repeats until the full pool has been seen.
 * Returns both the selected animal and the updated seen-ID list.
 */
export function pickNextUnseenSpiritAnimal(
  seenIds: readonly string[],
  currentId?: string,
): { animal: SpiritAnimal; nextSeenIds: string[] } {
  let unseen = SPIRIT_ANIMALS.filter((a) => !seenIds.includes(a.id));
  let baseSeen = [...seenIds];

  if (unseen.length === 0) {
    // Pool exhausted — reset cycle while still avoiding repeating the immediately shown animal
    unseen = currentId
      ? SPIRIT_ANIMALS.filter((a) => a.id !== currentId)
      : [...SPIRIT_ANIMALS];
    baseSeen = [];
  }

  const next = unseen[Math.floor(Math.random() * unseen.length)] ?? SPIRIT_ANIMALS[0]!;
  return {
    animal: next,
    nextSeenIds: [...baseSeen, next.id],
  };
}
