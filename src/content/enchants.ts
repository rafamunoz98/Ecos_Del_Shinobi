/*
 * Encantamientos y maldiciones del equipo. Un arma o una vestimenta con modificador lleva su marca en el id: «hoja_afilada~llama».
 * Hasta que se equipa por primera vez está SIN IDENTIFICAR: el jugador ve el nombre base con «(?)» y no sabe si es buena, mala o corriente.
 * Al equiparla se identifica. Un objeto MALDITO se queda pegado al cuerpo hasta que se purifica (pergamino, forja).
 */
export type GearSlot = 'weapon' | 'armor';

export interface ModDef {
  id: string;
  /** Sufijo del nombre: «Hoja afilada de Llama». */
  name: string;
  slot: GearSlot;
  kind: 'enchant' | 'curse';
  description: string;
  /** Afinidad del arma encantada: sus golpes cuentan como esa afinidad contra la debilidad del enemigo. */
  affinity?: 'ascua' | 'marea' | 'vendaval' | 'piedra' | 'rayo';
  /** Poder / defensa que suma (o resta, si es negativo). */
  power?: number;
  defense?: number;
  /** Arma: estado que inflige al golpear y turnos. */
  onHitStatus?: { status: 'quemadura' | 'ralentizado' | 'aturdido' | 'veneno' | 'vulnerable' | 'ceguera'; turns: number; chance: number };
  /** Arma: segundo estado que puede infligir (p. ej. la escarcha ralentiza y, a veces, congela). */
  onHitStatus2?: { status: 'quemadura' | 'ralentizado' | 'aturdido' | 'veneno' | 'vulnerable' | 'ceguera'; turns: number; chance: number };
  /** Arma: la descarga salta a otro enemigo cercano (fracción del daño del golpe). */
  chain?: number;
  /** Arma: probabilidad de empujar al enemigo `cells` casillas (los jefes no se mueven). */
  push?: { cells: number; chance: number };
  /** Arma: probabilidad de que el golpe «se pliegue» y caiga una segunda vez (espacio). */
  echo?: number;
  /** De dónde sale: 'loot' (cofres, tiendas, pergaminos), 'crafted' (solo el encantador de la aldea) o 'legend' (armas legendarias). */
  source?: 'loot' | 'crafted' | 'legend';
  /** Arma: vida / kiro que recuperas por golpe, o vida que pierdes (maldición). */
  onHitHeal?: number;
  onHitKiro?: number;
  onHitSelfDamage?: number;
  /** Vestimenta: vida que recuperas cada N rondas. */
  regenEvery?: number;
  /** Vestimenta: daño que devuelves al enemigo que te golpea cuerpo a cuerpo. */
  thorns?: number;
  /** Vestimenta: kiro extra recuperado cada vez que el kiro se regenera con el tiempo. */
  kiroRegenBonus?: number;
  /** Maldición de vestimenta: no recuperas kiro con el tiempo. */
  noKiroRegen?: boolean;
  /** Maldición de vestimenta: daño extra que recibes de cada golpe. */
  damageTaken?: number;
}

const list: ModDef[] = [
  // ----- Armas: encantamientos -----
  { id: 'llama', name: 'de Llama', slot: 'weapon', kind: 'enchant', affinity: 'ascua', description: 'Los golpes prenden al enemigo (quemadura, 50 %).', onHitStatus: { status: 'quemadura', turns: 3, chance: 0.5 } },
  { id: 'marea', name: 'de Marea', slot: 'weapon', kind: 'enchant', affinity: 'marea', description: 'Sus golpes ralentizan al enemigo (50 %).', onHitStatus: { status: 'ralentizado', turns: 3, chance: 0.5 } },
  { id: 'trueno', name: 'de Trueno', slot: 'weapon', kind: 'enchant', affinity: 'rayo', description: 'Electriza: a veces aturde al enemigo (25 %) y la descarga salta a otro enemigo cercano (40 % del daño).', onHitStatus: { status: 'aturdido', turns: 1, chance: 0.25 }, chain: 0.4 },
  { id: 'colmillo', name: 'del Colmillo', slot: 'weapon', kind: 'enchant', description: 'Inyecta veneno con cada golpe.', onHitStatus: { status: 'veneno', turns: 4, chance: 0.5 } },
  { id: 'filo_fino', name: 'de Filo Fino', slot: 'weapon', kind: 'enchant', description: '+2 de poder.', power: 2 },
  { id: 'sed', name: 'de la Sed Oscura', slot: 'weapon', kind: 'enchant', description: 'Cada golpe te devuelve 1 de vida.', onHitHeal: 1 },
  { id: 'eco_de_kiro', name: 'del Eco de Kiro', slot: 'weapon', kind: 'enchant', description: 'Cada golpe te devuelve 1 de kiro.', onHitKiro: 1 },
  // ----- Armas: encantamientos que solo hace el encantador de la aldea (cristales), y efectos de las armas legendarias -----
  { id: 'escarcha', name: 'de Escarcha', slot: 'weapon', kind: 'enchant', source: 'crafted', affinity: 'marea', description: 'Hielo: ralentiza (60 %) y a veces congela al enemigo en el sitio (20 %, 2 rondas).', onHitStatus: { status: 'ralentizado', turns: 3, chance: 0.6 }, onHitStatus2: { status: 'aturdido', turns: 2, chance: 0.2 } },
  { id: 'vendaval', name: 'del Vendaval', slot: 'weapon', kind: 'enchant', source: 'crafted', affinity: 'vendaval', description: 'Viento: empuja al enemigo una casilla (45 %) y a veces le llena los ojos de polvo (20 %).', push: { cells: 1, chance: 0.45 }, onHitStatus: { status: 'ceguera', turns: 2, chance: 0.2 } },
  { id: 'quebranto', name: 'del Quebranto', slot: 'weapon', kind: 'enchant', source: 'crafted', affinity: 'piedra', description: 'Piedra: resquebraja la defensa del enemigo (35 %, vulnerable) y a veces lo aturde (12 %).', onHitStatus: { status: 'vulnerable', turns: 3, chance: 0.35 }, onHitStatus2: { status: 'aturdido', turns: 1, chance: 0.12 } },
  { id: 'pliegue', name: 'del Pliegue', slot: 'weapon', kind: 'enchant', source: 'crafted', description: 'Espacio: el golpe se pliega y cae una segunda vez sobre el mismo enemigo (30 %).', echo: 0.3 },
  { id: 'leg_tormenta', name: 'de la Tormenta Muda', slot: 'weapon', kind: 'enchant', source: 'legend', affinity: 'rayo', description: 'Legendaria. Aturde (35 %) y la descarga salta a un enemigo cercano con el 70 % del daño.', onHitStatus: { status: 'aturdido', turns: 1, chance: 0.35 }, chain: 0.7 },
  { id: 'leg_marea', name: 'de la Marea Negra', slot: 'weapon', kind: 'enchant', source: 'legend', affinity: 'marea', description: 'Legendaria. Ralentiza (60 %), congela (20 %) y cada golpe te devuelve 2 de vida.', onHitStatus: { status: 'ralentizado', turns: 3, chance: 0.6 }, onHitStatus2: { status: 'aturdido', turns: 2, chance: 0.2 }, onHitHeal: 2 },
  { id: 'leg_pira', name: 'de la Pira Viva', slot: 'weapon', kind: 'enchant', source: 'legend', affinity: 'ascua', description: 'Legendaria. Prende al enemigo casi siempre (80 %) y lo deja vulnerable (30 %).', onHitStatus: { status: 'quemadura', turns: 4, chance: 0.8 }, onHitStatus2: { status: 'vulnerable', turns: 3, chance: 0.3 } },
  { id: 'leg_abismo', name: 'del Abismo', slot: 'weapon', kind: 'enchant', source: 'legend', description: 'Legendaria. Cada golpe te devuelve 2 de vida y 2 de kiro: devora lo que corta.', onHitHeal: 2, onHitKiro: 2 },
  { id: 'leg_vendaval', name: 'del Vendaval sin Nombre', slot: 'weapon', kind: 'enchant', source: 'legend', affinity: 'vendaval', description: 'Legendaria. Empuja al enemigo (60 %) y el golpe se pliega con el viento (25 %).', push: { cells: 1, chance: 0.6 }, echo: 0.25 },
  { id: 'leg_vacio', name: 'del Vacío Plegado', slot: 'weapon', kind: 'enchant', source: 'legend', description: 'Legendaria. El golpe se pliega y cae otra vez (40 %), y la herida salta a otro enemigo cercano (50 % del daño).', echo: 0.4, chain: 0.5 },
  { id: 'leg_piedra', name: 'de la Piedra Hueca', slot: 'weapon', kind: 'enchant', source: 'legend', affinity: 'piedra', description: 'Legendaria. Hace añicos la defensa (60 %, vulnerable) y aturde (20 %).', onHitStatus: { status: 'vulnerable', turns: 4, chance: 0.6 }, onHitStatus2: { status: 'aturdido', turns: 1, chance: 0.2 } },
  // ----- Armas: maldiciones -----
  { id: 'oxido', name: 'Oxidada', slot: 'weapon', kind: 'curse', description: 'Maldita: −2 de poder. No puedes soltarla hasta purificarla.', power: -2 },
  { id: 'sello_de_sangre', name: 'del Sello de Sangre', slot: 'weapon', kind: 'curse', description: 'Maldita: cada golpe te cuesta 1 de vida. No puedes soltarla.', onHitSelfDamage: 1 },
  { id: 'plomo', name: 'de Plomo', slot: 'weapon', kind: 'curse', description: 'Maldita: −1 de poder y te roba 1 de kiro con cada golpe. No puedes soltarla.', power: -1, onHitKiro: -1 },
  // ----- Vestimenta: encantamientos -----
  { id: 'roca', name: 'de Roca', slot: 'armor', kind: 'enchant', description: '+1 de defensa extra.', defense: 1 },
  { id: 'corriente', name: 'de Corriente', slot: 'armor', kind: 'enchant', description: 'Recuperas 1 de vida cada 6 rondas.', regenEvery: 6 },
  { id: 'espinas', name: 'de Espinas', slot: 'armor', kind: 'enchant', description: 'Quien te golpea cuerpo a cuerpo recibe 2 de daño.', thorns: 2 },
  { id: 'pluma', name: 'de Pluma', slot: 'armor', kind: 'enchant', description: 'Recuperas 1 de kiro extra cuando el kiro se regenera.', kiroRegenBonus: 1 },
  // ----- Vestimenta: maldiciones -----
  { id: 'quebradiza', name: 'Quebradiza', slot: 'armor', kind: 'curse', description: 'Maldita: −2 de defensa. No puedes quitártela hasta purificarla.', defense: -2 },
  { id: 'cadenas', name: 'de Cadenas', slot: 'armor', kind: 'curse', description: 'Maldita: no recuperas kiro con el tiempo. No puedes quitártela.', noKiroRegen: true },
  { id: 'presa', name: 'de la Presa', slot: 'armor', kind: 'curse', description: 'Maldita: cada golpe que recibes duele 1 más. No puedes quitártela.', damageTaken: 1 },
];

export const MODS: Record<string, ModDef> = Object.fromEntries(list.map((m) => [m.id, m]));

export const GEAR_SEP = '~';

/** Separa «hoja_afilada~llama» en base y modificador. */
export function splitGear(id: string): { base: string; mod: string | null } {
  const i = id.indexOf(GEAR_SEP);
  return i < 0 ? { base: id, mod: null } : { base: id.slice(0, i), mod: id.slice(i + 1) };
}

export const baseGearId = (id: string): string => splitGear(id).base;
export const makeGearId = (base: string, mod: string | null): string => (mod ? `${base}${GEAR_SEP}${mod}` : base);

export function getMod(id: string | null | undefined): ModDef | undefined {
  if (!id) return undefined;
  const { mod } = splitGear(id);
  return mod && Object.hasOwn(MODS, mod) ? MODS[mod] : undefined;
}

export const isCursedGear = (id: string | null | undefined): boolean => getMod(id)?.kind === 'curse';

/** Modificadores posibles para una pieza, separados por tipo. */
export function modsFor(slot: GearSlot, kind: 'enchant' | 'curse'): ModDef[] {
  return list.filter((m) => m.slot === slot && m.kind === kind && (m.source ?? 'loot') === 'loot');
}

/** Resumen corto de lo que hace el efecto de un arma (para fichas y tiendas). */
export function fxSummary(m: ModDef): string {
  return m.description;
}

/** Quita la maldición (y solo la maldición): un encantamiento se conserva. */
export function purified(id: string): string {
  return isCursedGear(id) ? baseGearId(id) : id;
}

/**
 * Efecto propio de las armas de la campaña (Hito 9.2): cada una trae el de su elemento sin encantar. Un encantamiento (o una
 * maldición) lo sustituye mientras dure. Los ids de arma y de efecto no se renombran: viajan en las partidas guardadas.
 */
export const NATIVE_FX: Record<string, string> = {
  hoja_de_ceniza: 'llama',
  katana_de_raiz: 'colmillo', hacha_de_musgo: 'quebranto', arco_de_junco: 'vendaval', gemelas_de_corteza: 'colmillo',
  espada_de_brasa: 'llama', martillo_de_forja: 'llama', lanza_de_pira: 'llama', kusarigama_de_ceniza: 'llama',
  hoja_de_veta: 'trueno', martillo_de_veta: 'quebranto', gemelas_de_chispa: 'trueno', arco_de_rayo: 'trueno',
  hoja_de_marea: 'marea', hacha_de_coral: 'marea', arpon_de_la_marea: 'marea', latigo_de_anguila: 'trueno',
  espada_astral: 'pliegue', martillo_de_cometa: 'quebranto', arco_estelar: 'pliegue', gemelas_de_lente: 'trueno',
  hoja_del_silencio: 'sed', hacha_del_yermo: 'quebranto', latigo_de_cadena_muda: 'vendaval', gemelas_del_silencio: 'sed',
  espada_de_escarcha: 'escarcha', lanza_de_ventisca: 'vendaval', arco_de_ventisca: 'escarcha', martillo_de_hielo_eterno: 'escarcha',
  hoja_de_la_campana: 'quebranto', guadana_del_badajo: 'sed', gemelas_de_la_campana: 'pliegue', badajo_hendido: 'quebranto',
  maza_del_musgo: 'quebranto', ala_de_alua: 'vendaval', cuerno_de_cenicorno: 'llama', colmillo_de_tronante: 'trueno', espina_de_marejal: 'marea', rayo_de_lumbrel: 'pliegue', badajo_de_sordal: 'quebranto',
  // Armas de encargos
  hoja_de_ruri: 'marea', lanza_de_la_ventisca: 'escarcha', martillo_del_yunque: 'quebranto', badajo_de_gen: 'quebranto',
  // Las siete hojas legendarias (ver content/legends)
  hoja_de_la_tormenta_muda: 'leg_tormenta', filo_de_la_marea_negra: 'leg_marea', colmillo_de_la_pira: 'leg_pira', sierra_del_abismo: 'leg_abismo',
  gemelas_del_vendaval_sin_nombre: 'leg_vendaval', estoque_del_vacio_plegado: 'leg_vacio', guadana_de_la_piedra_hueca: 'leg_piedra',
};

/** Efecto activo de un arma: el del encantamiento (o la maldición) si lo lleva, y si no, el propio del arma. */
export function weaponFx(weaponId: string | null | undefined): { mod: ModDef; native: boolean } | undefined {
  if (!weaponId) return undefined;
  const own = getMod(weaponId);
  if (own) return { mod: own, native: false };
  const id = NATIVE_FX[baseGearId(weaponId)];
  return id && Object.hasOwn(MODS, id) ? { mod: MODS[id], native: true } : undefined;
}
