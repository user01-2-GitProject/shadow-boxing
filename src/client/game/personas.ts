export type Direction = 'up' | 'down' | 'left' | 'right';

export const DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right'];

export type PersonaId = 'captain' | 'bandi' | 'seo' | 'baek';

export type Accessory = 'cap' | 'sweatband' | 'sunglasses' | 'mustache';

export type Persona = {
  id: PersonaId;
  name: string;
  title: string;
  skinTone: string;
  hair: string;
  shirt: string;
  accent: string;
  accessory: Accessory;
  freckles: boolean;
  bushyBrows: boolean;
  /** Chant beat interval (ms) on round 1; shrinks as rounds climb. */
  baseBeatMs: number;
  /** Voice pitch multiplier for the chant synth. */
  pitch: number;
  /** Chance the rival looks the player's way when the player points. */
  catchChance: number;
  intro: string;
  /** Lines when the player gets caught. */
  taunts: string[];
  /** Lines when the player dodges. */
  dodged: string[];
  /** Lines when the player catches the rival on a point turn. */
  caughtByPlayer: string[];
  /** Lines when the rival survives the player's point turn. */
  escapedPlayer: string[];
};

export const PERSONAS: Record<PersonaId, Persona> = {
  captain: {
    id: 'captain',
    name: 'Captain Cham',
    title: 'By the book',
    skinTone: '#f2c894',
    hair: '#26355d',
    shirt: '#2f4d8f',
    accent: '#ffd23f',
    accessory: 'cap',
    freckles: false,
    bushyBrows: false,
    baseBeatMs: 520,
    pitch: 1.0,
    catchChance: 0.45,
    intro: 'By the book. No funny business.',
    taunts: ['Textbook.', 'You looked right at it.', 'Predictable, recruit.'],
    dodged: ['Hmph. Again.', 'Lucky. Very lucky.', "That won't work twice."],
    caughtByPlayer: ['Impossible. The book said nothing about this.'],
    escapedPlayer: ['As the book foretold.', 'Drill complete.'],
  },
  bandi: {
    id: 'bandi',
    name: 'Bandi',
    title: 'The Rookie',
    skinTone: '#ffd9a8',
    hair: '#7a4a21',
    shirt: '#7ac74f',
    accent: '#ff5964',
    accessory: 'sweatband',
    freckles: true,
    bushyBrows: false,
    baseBeatMs: 400,
    pitch: 1.4,
    catchChance: 0.6,
    intro: "Okay okay okay LET'S GO!",
    taunts: ['GOTCHA! Did you see that?!', 'YES! Point for me!', 'You blinked! I saw it!'],
    dodged: ['Whoa whoa whoa—', 'So fast! Teach me!', 'I almost had you!'],
    caughtByPlayer: ['Wha— you POINTED?! No fair! …Okay, fair.'],
    escapedPlayer: ["Can't touch this!", 'Too slow, too slow!'],
  },
  seo: {
    id: 'seo',
    name: 'Madame Seo',
    title: 'The Deadpan',
    skinTone: '#f7cf9f',
    hair: '#1c1c22',
    shirt: '#5c2434',
    accent: '#c0c6ce',
    accessory: 'sunglasses',
    freckles: false,
    bushyBrows: false,
    baseBeatMs: 680,
    pitch: 0.8,
    catchChance: 0.35,
    intro: '…Begin.',
    taunts: ['As expected.', 'Tsk. Too easy.', 'I saw that coming yesterday.'],
    dodged: ['…Interesting.', 'Hm. Again.', 'You amuse me.'],
    caughtByPlayer: ['…A miscalculation. It will not repeat.'],
    escapedPlayer: ['Predictable.', '…Was that all?'],
  },
  baek: {
    id: 'baek',
    name: 'Grandpa Baek',
    title: 'The Warm Chuckle',
    skinTone: '#eebd8a',
    hair: '#d8d8d8',
    shirt: '#6b5136',
    accent: '#ffb35c',
    accessory: 'mustache',
    freckles: false,
    bushyBrows: true,
    baseBeatMs: 560,
    pitch: 0.95,
    catchChance: 0.5,
    intro: 'Ho ho. Come, sit, play.',
    taunts: ['Ho ho! Got you, kiddo.', 'These old eyes still work!', 'Back in my day…'],
    dodged: ['Ohh, quick one!', 'Ha! The youth wins this round.', 'Not bad, not bad.'],
    caughtByPlayer: ['Ho ho! Caught by the student. Well done.'],
    escapedPlayer: ['Ho ho. This old fox still moves.', 'Experience, kiddo.'],
  },
};

export const PERSONA_ORDER: PersonaId[] = ['captain', 'bandi', 'seo', 'baek'];

export const pickRandom = (lines: string[]): string =>
  lines[Math.floor(Math.random() * lines.length)] ?? lines[0] ?? '';

export const randomDirection = (): Direction =>
  DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)] ?? 'up';

export const randomDirectionExcept = (except: Direction): Direction => {
  const options = DIRECTIONS.filter((d) => d !== except);
  return options[Math.floor(Math.random() * options.length)] ?? 'up';
};

export const randomPersonaExcept = (except: PersonaId): PersonaId => {
  const options = PERSONA_ORDER.filter((id) => id !== except);
  return options[Math.floor(Math.random() * options.length)] ?? 'captain';
};
