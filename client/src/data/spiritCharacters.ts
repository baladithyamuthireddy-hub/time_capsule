import type { GenderOption } from '../types/capsule.ts';

export interface SpiritCharacter {
  id: string;
  name: string;
  gender: 'male' | 'female';
  workTitle: string;
  medium: 'Novel' | 'Movie & Novel' | 'Movie';
  accent: string;
  traits: readonly string[];
  matchExplanation: string;
  referenceUrl: string;
  /** Verified public-domain illustration from Wikimedia Commons */
  wikiTitle?: string;
  /** Local original editorial illustration inspired by broad visual themes (never copyrighted copies) */
  localImage?: string;
  artCredit: string;
}

export const SPIRIT_CHARACTERS: readonly SpiritCharacter[] = [
  // ── MALE CHARACTERS (8) ───────────────────────────────────────────
  {
    id: 'sherlock-holmes',
    name: 'Sherlock Holmes',
    gender: 'male',
    workTitle: 'Sherlock Holmes Stories (Arthur Conan Doyle)',
    medium: 'Novel',
    accent: '#E8B87D',
    traits: ['Observant', 'Analytical', 'Witty', 'Focused'],
    matchExplanation:
      'You notice subtle patterns others walk straight past and enjoy solving questions from first principles.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Sherlock_Holmes',
    wikiTitle: 'Sherlock_Holmes',
    artCredit: 'Sidney Paget illustration (Public Domain, Wikimedia Commons)',
  },
  {
    id: 'captain-nemo',
    name: 'Captain Nemo',
    gender: 'male',
    workTitle: 'Twenty Thousand Leagues Under the Seas (Jules Verne)',
    medium: 'Novel',
    accent: '#38BDF8',
    traits: ['Independent', 'Visionary', 'Inventive', 'Curious'],
    matchExplanation:
      'Drawn to unexplored frontiers — whether deep oceans or big ideas — you prefer charting your own course.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Captain_Nemo',
    wikiTitle: 'Twenty_Thousand_Leagues_Under_the_Seas',
    artCredit: '1869 Verne frontispiece (Public Domain, Wikimedia Commons)',
  },
  {
    id: 'edmond-dantes',
    name: 'Edmond Dantès',
    gender: 'male',
    workTitle: 'The Count of Monte Cristo (Alexandre Dumas)',
    medium: 'Novel',
    accent: '#A78BFA',
    traits: ['Resilient', 'Strategic', 'Patient', 'Determined'],
    matchExplanation:
      'Setbacks teach you focus instead of stopping you — you think long-term and value keeping promises.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Edmond_Dant%C3%A8s',
    wikiTitle: 'The_Count_of_Monte_Cristo',
    artCredit: '19th-century edition artwork (Public Domain, Wikimedia Commons)',
  },
  {
    id: 'atticus-finch',
    name: 'Atticus Finch',
    gender: 'male',
    workTitle: 'To Kill a Mockingbird (Harper Lee)',
    medium: 'Novel',
    accent: '#F5D58A',
    traits: ['Principled', 'Calm', 'Empathetic', 'Wise'],
    matchExplanation:
      'Steady under pressure, you listen carefully to every side of a story and stand up quietly for what is fair.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Atticus_Finch',
    wikiTitle: 'To_Kill_a_Mockingbird',
    artCredit: 'Novel reference visual (Wikimedia Commons)',
  },
  {
    id: 'harry-potter',
    name: 'Harry Potter',
    gender: 'male',
    workTitle: 'Harry Potter Series (J. K. Rowling)',
    medium: 'Movie & Novel',
    accent: '#F59E7B',
    traits: ['Loyal', 'Brave', 'Instinctive', 'Protective'],
    matchExplanation:
      'You care deeply about the people beside you and step forward even when a challenge feels bigger than you.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Harry_Potter_(character)',
    localImage: '/art/clockwork-scholar.jpg',
    artCredit: 'Original editorial illustration inspired by magic & astronomy themes',
  },
  {
    id: 'aragorn',
    name: 'Aragorn',
    gender: 'male',
    workTitle: 'The Lord of the Rings (J. R. R. Tolkien)',
    medium: 'Movie & Novel',
    accent: '#5CD6A9',
    traits: ['Steady', 'Humble', 'Courageous', 'Reliable'],
    matchExplanation:
      'You lead through action rather than noise, staying grounded while guiding others through uncertain terrain.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Aragorn',
    localImage: '/art/star-voyager.jpg',
    artCredit: 'Original editorial illustration inspired by classic fantasy quests',
  },
  {
    id: 'frodo-baggins',
    name: 'Frodo Baggins',
    gender: 'male',
    workTitle: 'The Lord of the Rings (J. R. R. Tolkien)',
    medium: 'Movie & Novel',
    accent: '#60A5FA',
    traits: ['Compassionate', 'Persevering', 'Gentle', 'Thoughtful'],
    matchExplanation:
      'Proof that quiet kindness and endurance can carry far greater weight than loud strength.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Frodo_Baggins',
    localImage: '/art/sky-dreamer.jpg',
    artCredit: 'Original editorial illustration inspired by long journeys',
  },
  {
    id: 'peter-parker',
    name: 'Peter Parker',
    gender: 'male',
    workTitle: 'Spider-Man (Comics & Movies)',
    medium: 'Movie',
    accent: '#60A5FA',
    traits: ['Inventive', 'Humorous', 'Responsible', 'Warm'],
    matchExplanation:
      'Balancing curiosity with heart, you turn clever problem-solving and humour into quiet everyday heroism.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Spider-Man',
    localImage: '/art/clockwork-scholar.jpg',
    artCredit: 'Original editorial illustration inspired by science & discovery',
  },

  // ── FEMALE CHARACTERS (8) ─────────────────────────────────────────
  {
    id: 'elizabeth-bennet',
    name: 'Elizabeth Bennet',
    gender: 'female',
    workTitle: 'Pride and Prejudice (Jane Austen)',
    medium: 'Novel',
    accent: '#F59E7B',
    traits: ['Quick-witted', 'Independent', 'Honest', 'Perceptive'],
    matchExplanation:
      'Sharp humour paired with strong self-respect — you look past first impressions to see people clearly.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Elizabeth_Bennet',
    wikiTitle: 'Elizabeth_Bennet',
    artCredit: 'Hugh Thomson 1894 illustration (Public Domain, Wikimedia Commons)',
  },
  {
    id: 'jo-march',
    name: 'Jo March',
    gender: 'female',
    workTitle: 'Little Women (Louisa May Alcott)',
    medium: 'Novel',
    accent: '#F5D58A',
    traits: ['Creative', 'Passionate', 'Ambitious', 'Fierce'],
    matchExplanation:
      'Bursting with stories and big ideas, you treasure creative freedom and loyalty to the people you love.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Jo_March',
    wikiTitle: 'Little_Women',
    artCredit: 'Classic edition artwork (Public Domain, Wikimedia Commons)',
  },
  {
    id: 'anne-shirley',
    name: 'Anne Shirley',
    gender: 'female',
    workTitle: 'Anne of Green Gables (L. M. Montgomery)',
    medium: 'Novel',
    accent: '#A78BFA',
    traits: ['Imaginative', 'Expressive', 'Optimistic', 'Curious'],
    matchExplanation:
      'You find poetry in ordinary places, ask bold questions, and bring warmth and colour into every room.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Anne_Shirley',
    wikiTitle: 'Anne_of_Green_Gables',
    artCredit: '1908 first edition cover art (Public Domain, Wikimedia Commons)',
  },
  {
    id: 'jane-eyre',
    name: 'Jane Eyre',
    gender: 'female',
    workTitle: 'Jane Eyre (Charlotte Brontë)',
    medium: 'Novel',
    accent: '#C9D2E7',
    traits: ['Principled', 'Resilient', 'Thoughtful', 'Self-reliant'],
    matchExplanation:
      'Quietly fearless with a strong moral compass, you refuse to compromise your integrity to fit someone else’s script.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Jane_Eyre_(character)',
    wikiTitle: 'Jane_Eyre',
    artCredit: 'Classic novel artwork (Public Domain, Wikimedia Commons)',
  },
  {
    id: 'mulan',
    name: 'Hua Mulan',
    gender: 'female',
    workTitle: 'The Ballad of Mulan & Film Adaptations',
    medium: 'Movie & Novel',
    accent: '#F5B86E',
    traits: ['Resourceful', 'Devoted', 'Courageous', 'Adaptable'],
    matchExplanation:
      'When duty calls, you adapt fast, think creatively under pressure, and protect the people who count on you.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Hua_Mulan',
    wikiTitle: 'Hua_Mulan',
    artCredit: 'Historical Chinese artwork (Public Domain, Wikimedia Commons)',
  },
  {
    id: 'hermione-granger',
    name: 'Hermione Granger',
    gender: 'female',
    workTitle: 'Harry Potter Series (J. K. Rowling)',
    medium: 'Movie & Novel',
    accent: '#A78BFA',
    traits: ['Brilliant', 'Prepared', 'Loyal', 'Driven'],
    matchExplanation:
      'Curiosity is your superpower — you love learning how things work and show up ready when friends need help.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Hermione_Granger',
    localImage: '/art/clockwork-scholar.jpg',
    artCredit: 'Original editorial illustration inspired by scholars & star charts',
  },
  {
    id: 'katniss-everdeen',
    name: 'Katniss Everdeen',
    gender: 'female',
    workTitle: 'The Hunger Games (Suzanne Collins)',
    medium: 'Movie & Novel',
    accent: '#5CD6A9',
    traits: ['Protective', 'Determined', 'Authentic', 'Sharp'],
    matchExplanation:
      'Practical and fiercely loyal, you stay clear-headed in difficult moments and act when it truly matters.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Katniss_Everdeen',
    localImage: '/art/star-voyager.jpg',
    artCredit: 'Original editorial illustration inspired by adventure & resilience',
  },
  {
    id: 'matilda-wormwood',
    name: 'Matilda Wormwood',
    gender: 'female',
    workTitle: 'Matilda (Roald Dahl)',
    medium: 'Movie & Novel',
    accent: '#60A5FA',
    traits: ['Inquisitive', 'Kind', 'Independent', 'Clever'],
    matchExplanation:
      'An eager mind paired with a generous spirit — books, puzzles, and learning open whole worlds for you.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Matilda_Wormwood',
    localImage: '/art/sky-dreamer.jpg',
    artCredit: 'Original editorial illustration inspired by imagination & wonder',
  },
];

export function getCharacterPoolForGender(gender: GenderOption | null | undefined): SpiritCharacter[] {
  if (gender === 'male') {
    return SPIRIT_CHARACTERS.filter((c) => c.gender === 'male');
  }
  if (gender === 'female') {
    return SPIRIT_CHARACTERS.filter((c) => c.gender === 'female');
  }
  // Prefer not to say or omitted -> balanced mixed selection
  return [...SPIRIT_CHARACTERS];
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function getInitialSpiritCharacter(
  seedText: string,
  gender: GenderOption | null | undefined,
): SpiritCharacter {
  const pool = getCharacterPoolForGender(gender);
  const index = hashString(`char:${seedText}:${gender ?? 'mixed'}`) % pool.length;
  return pool[index] ?? pool[0]!;
}

/**
 * Picks a random character strictly inside the active gender pool,
 * avoiding repeats until every character in that pool has been viewed.
 */
export function pickNextUnseenSpiritCharacter(
  gender: GenderOption | null | undefined,
  seenIds: readonly string[],
  currentId?: string,
): { character: SpiritCharacter; nextSeenIds: string[] } {
  const pool = getCharacterPoolForGender(gender);
  let unseen = pool.filter((c) => !seenIds.includes(c.id));
  let baseSeen = seenIds.filter((id) => pool.some((c) => c.id === id));

  if (unseen.length === 0) {
    unseen = currentId && pool.length > 1 ? pool.filter((c) => c.id !== currentId) : [...pool];
    baseSeen = [];
  }

  const next = unseen[Math.floor(Math.random() * unseen.length)] ?? pool[0]!;
  return {
    character: next,
    nextSeenIds: [...baseSeen, next.id],
  };
}
