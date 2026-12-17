import type { Affinity, HeroId, NewHeroId } from '../core/types';

/**
 * Protagonistas: cada afinidad inicial trae un shinobi distinto. Son personajes ORIGINALES del universo de Ecos del
 * Shinobi (nombres, ropa y rasgos propios); lo único que comparten con el estilo clásico del género es el color del pelo.
 */

export type HairStyle = 'spiky' | 'long' | 'swept' | 'wave' | 'buns' | 'short' | 'tail';
export type HeroAccessory = 'goggles' | 'tie' | 'bolt' | 'pearl' | 'beads' | 'headband' | 'beard' | 'scar' | 'pin' | 'sprout' | 'feather' | 'none';

export interface HeroPalette {
  main: string;
  light: string;
  dark: string;
}

export interface Hero {
  id: HeroId;
  /** Elemento del personaje (los cinco originales: su propio id). */
  affinity: Affinity;
  name: string;
  /** Apodo que se usa en el menú y en el registro. */
  epithet: string;
  /** Una línea de presentación. */
  blurb: string;
  female: boolean;
  hairStyle: HairStyle;
  hair: HeroPalette;
  tunic: HeroPalette;
  /** Bufanda, cinturón y adornos. */
  trim: { main: string; dark: string };
  eyes: string;
  accessory: HeroAccessory;
}

export const HEROES: Record<HeroId, Hero> = {
  vendaval: {
    id: 'vendaval',
    affinity: 'vendaval',
    name: 'Ren Sorae',
    epithet: 'el Viento Inquieto',
    blurb: 'Rubio, travieso y incapaz de quedarse quieto. Corre por los tejados con las gafas de vuelo siempre en la frente.',
    female: false,
    hairStyle: 'spiky',
    hair: { main: '#f6d557', light: '#fff2a6', dark: '#c99a22' },
    tunic: { main: '#1f8a8a', light: '#3fbfb5', dark: '#0f4f55' },
    trim: { main: '#f3efe0', dark: '#b9b29a' },
    eyes: '#3a9bdc',
    accessory: 'goggles',
  },
  ascua: {
    id: 'ascua',
    affinity: 'ascua',
    name: 'Jūrō Kurobane',
    epithet: 'la Brasa Callada',
    blurb: 'Moreno, de melena larga recogida en una coleta. Habla poco; su fuego, mucho.',
    female: false,
    hairStyle: 'long',
    hair: { main: '#1b1620', light: '#4a3b52', dark: '#0b090e' },
    tunic: { main: '#9c2a2a', light: '#c84a3a', dark: '#541414' },
    trim: { main: '#e8803a', dark: '#a04a14' },
    eyes: '#7a3a22',
    accessory: 'tie',
  },
  rayo: {
    id: 'rayo',
    affinity: 'rayo',
    name: 'Tōma Shirasagi',
    epithet: 'el Relámpago Blanco',
    blurb: 'Pelo blanco desde niño, mirada serena y un pulso que no tiembla. Golpea antes de que oigas el trueno.',
    female: false,
    hairStyle: 'swept',
    hair: { main: '#eef1fb', light: '#ffffff', dark: '#a8b1d2' },
    tunic: { main: '#3b3470', light: '#5d56a8', dark: '#1d1a3d' },
    trim: { main: '#ffd23f', dark: '#b8901a' },
    eyes: '#d9b94a',
    accessory: 'bolt',
  },
  marea: {
    id: 'marea',
    affinity: 'marea',
    name: 'Mizuna Aoyagi',
    epithet: 'la Calma del Oleaje',
    blurb: 'Pelo azul y larga trenza lateral. Cura, protege y empuja: el agua nunca tiene prisa, pero siempre llega.',
    female: true,
    hairStyle: 'wave',
    hair: { main: '#3f8fe0', light: '#86ccff', dark: '#1f5fa8' },
    tunic: { main: '#1f4f8f', light: '#3d7dc8', dark: '#10294f' },
    trim: { main: '#d8f3ff', dark: '#7bb6cc' },
    eyes: '#2a6fa0',
    accessory: 'pearl',
  },
  piedra: {
    id: 'piedra',
    affinity: 'piedra',
    name: 'Momoka Iwase',
    epithet: 'el Muro Florecido',
    blurb: 'Pelo rosa recogido en dos moños y puños de granito. Donde ella planta los pies, el suelo obedece.',
    female: true,
    hairStyle: 'buns',
    hair: { main: '#f58fb3', light: '#ffc6d9', dark: '#c55a85' },
    tunic: { main: '#a8793a', light: '#cfa05a', dark: '#5e4020' },
    trim: { main: '#6aa84f', dark: '#3d6b2c' },
    eyes: '#3a8a5a',
    accessory: 'beads',
  },

  // ---------- Los once que se desbloquean durante la expedición (Hito 9.4) ----------
  gondai: {
    id: 'gondai',
    affinity: 'ascua',
    name: 'Gōdai Tetsumaru',
    epithet: 'el Puño Desbocado',
    blurb: 'Siempre sonríe y siempre suda. Entrena hasta que los músculos le tiemblan y luego entrena otra vez.',
    female: false,
    hairStyle: 'short',
    hair: { main: '#4a3020', light: '#7a5238', dark: '#2a180e' },
    tunic: { main: '#e8e2d0', light: '#fff8e8', dark: '#a89e84' },
    trim: { main: '#e8602a', dark: '#9a3a12' },
    eyes: '#3a2a1a',
    accessory: 'headband',
  },
  raizo: {
    id: 'raizo',
    affinity: 'rayo',
    name: 'Raizō Ōtsuki',
    epithet: 'el Trueno Mayor',
    blurb: 'Corpulento como un portón y con un genio parecido. Llama «hijos» a sus puños y a veces les habla.',
    female: false,
    hairStyle: 'short',
    hair: { main: '#7d8aa6', light: '#aab6d0', dark: '#444e68' },
    tunic: { main: '#2a2a3a', light: '#4a4a62', dark: '#14141e' },
    trim: { main: '#ffd23f', dark: '#b8901a' },
    eyes: '#c9a02a',
    accessory: 'scar',
  },
  hanae: {
    id: 'hanae',
    affinity: 'marea',
    name: 'Hanae Tsukimizu',
    epithet: 'la Gran Sanadora',
    blurb: 'Parece más joven de lo que es y apuesta más de lo que debería. Sus manos cierran lo que otros rompen... y rompen lo que se les pone delante.',
    female: true,
    hairStyle: 'long',
    hair: { main: '#e8b84a', light: '#ffe39a', dark: '#a8782a' },
    tunic: { main: '#3a7a58', light: '#5ab07e', dark: '#1c4430' },
    trim: { main: '#f3efe0', dark: '#b9b29a' },
    eyes: '#8a5a2a',
    accessory: 'pin',
  },
  kozan: {
    id: 'kozan',
    affinity: 'piedra',
    name: 'Kōzan Gamaoka',
    epithet: 'el Ermitaño del Sapo',
    blurb: 'Viejo, pícaro y con más chistes que dientes. Habla con los sapos del monte y ellos, a veces, le contestan.',
    female: false,
    hairStyle: 'spiky',
    hair: { main: '#f0eee8', light: '#ffffff', dark: '#b8b4a8' },
    tunic: { main: '#7a4a2a', light: '#a8703c', dark: '#3e2410' },
    trim: { main: '#c83a2a', dark: '#7a1a10' },
    eyes: '#3a3a3a',
    accessory: 'beard',
  },
  haruki: {
    id: 'haruki',
    affinity: 'vendaval',
    name: 'Haruki Sōma',
    epithet: 'el Destello Fugaz',
    blurb: 'Rubio, sereno y siempre un paso por delante: cuando lo buscas, ya estuvo allí.',
    female: false,
    hairStyle: 'short',
    hair: { main: '#f4d03a', light: '#fff0a0', dark: '#c29a14' },
    tunic: { main: '#2a3a5a', light: '#4a62a0', dark: '#141c30' },
    trim: { main: '#e8f4ff', dark: '#8aa8c8' },
    eyes: '#3a8adc',
    accessory: 'none',
  },
  kagetora: {
    id: 'kagetora',
    affinity: 'ascua',
    name: 'Kagetora Mugen',
    epithet: 'el Último Señor de la Guerra',
    blurb: 'Melena negra como una noche sin luna y una voluntad que ninguna guerra ha doblado. Todos creen que murió; a él no se lo han dicho.',
    female: false,
    hairStyle: 'spiky',
    hair: { main: '#14101c', light: '#3a2e4a', dark: '#06040a' },
    tunic: { main: '#8a1c24', light: '#b8343c', dark: '#4a0a10' },
    trim: { main: '#2a2a2a', dark: '#0a0a0a' },
    eyes: '#c0302a',
    accessory: 'none',
  },
  sojiro: {
    id: 'sojiro',
    affinity: 'piedra',
    name: 'Sōjirō Hinoki',
    epithet: 'el Bosque Vivo',
    blurb: 'Sonríe como quien sabe que el bosque ganará al final. Donde pisa, brota algo; donde se enfada, brota algo más grande.',
    female: false,
    hairStyle: 'long',
    hair: { main: '#5a3a22', light: '#8a5e3a', dark: '#2e1c0e' },
    tunic: { main: '#3f7a3a', light: '#68b05a', dark: '#1e4020' },
    trim: { main: '#d8c898', dark: '#8a7a4a' },
    eyes: '#2a6a3a',
    accessory: 'sprout',
  },
  sota: {
    id: 'sota',
    affinity: 'vendaval',
    name: 'Sōta Karasuba',
    epithet: 'el Hermano del Cuervo',
    blurb: 'Pálido, correcto y con una mirada que cuenta lo que calla. Los cuervos lo siguen sin que los llame.',
    female: false,
    hairStyle: 'tail',
    hair: { main: '#16141c', light: '#3a3646', dark: '#07060a' },
    tunic: { main: '#262a4a', light: '#444a82', dark: '#10122a' },
    trim: { main: '#c8202a', dark: '#7a0e14' },
    eyes: '#c0302a',
    accessory: 'feather',
  },
  hisoka: {
    id: 'hisoka',
    affinity: 'piedra',
    name: 'Hisoka Kageyama',
    epithet: 'la Sombra Paciente',
    blurb: 'Bosteza, mira las nubes y gana la partida cuarenta jugadas antes que tú. Odia las prisas y a quien las tiene.',
    female: false,
    hairStyle: 'tail',
    hair: { main: '#3a2a24', light: '#6a5248', dark: '#1a100c' },
    tunic: { main: '#4a5a6a', light: '#7a8ea2', dark: '#222c36' },
    trim: { main: '#a8c4a0', dark: '#5a7a52' },
    eyes: '#3a2a1a',
    accessory: 'none',
  },
  kaien: {
    id: 'kaien',
    affinity: 'marea',
    name: 'Kaien Samegawa',
    epithet: 'la Marea Dentada',
    blurb: 'Enorme, sonriente y con dientes de más. Pelea como respira: sin pensarlo y sin cansarse.',
    female: false,
    hairStyle: 'short',
    hair: { main: '#2a5a7a', light: '#4a90b8', dark: '#12303f' },
    tunic: { main: '#34506a', light: '#56809e', dark: '#182836' },
    trim: { main: '#e8f0f4', dark: '#9ab0bc' },
    eyes: '#1a1a2a',
    accessory: 'scar',
  },
  senri: {
    id: 'senri',
    affinity: 'rayo',
    name: 'Senri Hibana',
    epithet: 'el Tirador del Trueno',
    blurb: 'Hombre de pocas palabras y pocos fallos. Ve el blanco antes de que el blanco sepa que lo es.',
    female: false,
    hairStyle: 'swept',
    hair: { main: '#241c3a', light: '#4a3e72', dark: '#100c1e' },
    tunic: { main: '#e8e8f0', light: '#ffffff', dark: '#9a9aae' },
    trim: { main: '#7a4ad8', dark: '#3e1e8a' },
    eyes: '#7a4ad8',
    accessory: 'bolt',
  },
};

/** Los cinco protagonistas originales: su id es su afinidad. */
export const BASE_HERO_IDS: readonly Affinity[] = ['piedra', 'marea', 'ascua', 'rayo', 'vendaval'];
/** Los once que se desbloquean durante la expedición, en el orden en que suelen aparecer. */
export const NEW_HERO_IDS: readonly NewHeroId[] = ['gondai', 'hanae', 'kozan', 'sojiro', 'raizo', 'haruki', 'sota', 'kaien', 'hisoka', 'senri', 'kagetora'];
/** Todos los personajes, en el orden de la pantalla de selección. */
export const HERO_IDS: readonly HeroId[] = [...BASE_HERO_IDS, ...NEW_HERO_IDS];
/** Con quién se puede empezar de entrada: el resto se desbloquea reclutándolo (ver recruits). */
export const STARTING_HEROES: readonly HeroId[] = ['rayo', 'piedra'];
export const isHeroId = (id: string): id is HeroId => Object.hasOwn(HEROES, id);

/** El personaje que corresponde a un id (los cinco originales se llaman como su afinidad). */
export function heroFor(id: HeroId): Hero {
  return HEROES[id];
}
