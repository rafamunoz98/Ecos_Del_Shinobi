import type { Player, WorldState } from '../core/types';
import { getArcana } from './arcana';
import { getMaterial } from './crafting';
import { getEnemy } from './enemies';
import { getEquipment } from './items';
import { getTrinket } from './trinkets';
import { getWeapon } from './weapons';
import { getZone } from './world';

/*
 * Encargos (Hito 8.2): misiones secundarias opcionales del tablón de Hotaru. Se aceptan en la aldea, se cumplen en las zonas y se
 * cobran en el tablón. Cuatro tipos de objetivo:
 *   kill   · derrota N enemigos (de unos tipos concretos o de una familia) dentro de la zona del encargo
 *   hunt   · derrota a un shinobi con nombre que espera en un sector concreto de la zona (duelo serio, ver quest_enemies)
 *   gather · lleva N materiales u objetos al tablón (se entregan al cobrar)
 *   clear  · despeja N sectores de la zona
 * Las recompensas desbloquean equipo único, técnicas, mejoras de la aldea y materiales. Todos los textos y nombres son originales.
 */

export type QuestObjective =
  | { kind: 'kill'; count: number; enemy?: readonly string[]; family?: 'monster' | 'shinobi' | 'echo' }
  | { kind: 'hunt'; enemy: string; /** Sector de la zona (1 = el primero) donde espera. */ at: number }
  | { kind: 'gather'; item: string; count: number }
  | { kind: 'clear'; count: number };

export type QuestReward =
  | { kind: 'coins'; amount: number }
  | { kind: 'shards'; amount: number }
  | { kind: 'xp'; amount: number }
  /** Una pieza de equipo única (arma, vestimenta o joya). */
  | { kind: 'gear'; id: string }
  /** Objetos corrientes (pociones, pergaminos, materiales). */
  | { kind: 'item'; id: string; count: number }
  /** Una técnica concreta, o `'next'` = la primera aprendible de tus afinidades que aún no conozcas. */
  | { kind: 'technique'; id: string }
  | { kind: 'stat'; stat: 'maxHp' | 'maxKiro' | 'power' | 'defense'; amount: number }
  | { kind: 'perk'; id: string };

export interface QuestDef {
  id: string;
  title: string;
  /** Quién lo pide (se muestra en el tablón). */
  giver: string;
  zone: string;
  objective: QuestObjective;
  rewards: QuestReward[];
  /** Cómo se cuenta al aceptarlo y al cobrarlo (líneas de diálogo). */
  start: string[];
  done: string[];
  /** Otro encargo que debe estar cobrado antes de que aparezca este. */
  requires?: string;
}

/** Mejoras de la aldea que se ganan con encargos. */
export interface PerkDef {
  id: string;
  name: string;
  description: string;
}

export const PERKS: Record<string, PerkDef> = {
  ofrenda_del_pueblo: { id: 'ofrenda_del_pueblo', name: 'Ofrenda del pueblo', description: 'Cada vez que vuelves a Hotaru el pueblo te deja una Poción de Sanación (hasta tener 3).' },
  herreria_rebajada: { id: 'herreria_rebajada', name: 'Herrería rebajada', description: 'Gonbei, el herrero, te cobra un 25 % menos por mejorar armas.' },
  mercader_amigo: { id: 'mercader_amigo', name: 'Mercader amigo', description: 'Los mercaderes te rebajan un 20 % todo lo que venden (se nota desde que vuelvas a Hotaru).' },
};

export const getPerk = (id: string): PerkDef | undefined => (Object.hasOwn(PERKS, id) ? PERKS[id] : undefined);
export const hasPerk = (w: Pick<WorldState, 'perks'> | undefined | null, id: string): boolean => !!w?.perks?.includes(id);

export const MAX_ACTIVE_QUESTS = 4;

export const QUESTS: QuestDef[] = [
  // ---------- Bosque del Umbral ----------
  {
    id: 'q_hilos_grises', title: 'Hilos grises', giver: 'Hotaru, la tejedora', zone: 'umbral',
    objective: { kind: 'kill', count: 6, family: 'shinobi' },
    rewards: [{ kind: 'coins', amount: 40 }, { kind: 'gear', id: 'tanto_del_peregrino' }],
    start: ['«Los hombres del Hilo Gris se llevaron a medio pueblo a las ruinas, y lo que volvió ya no entiende de hilos.»', '«Derriba a seis shinobi del Umbral y te daré el tantō que dejó un peregrino en mi puerta.»'],
    done: ['«Seis menos. Quédate el tantō: es ligero y no pide fuerza. Ojalá no tengas que saber para qué sirve.»'],
  },
  {
    id: 'q_hoja_errante', title: 'La Hoja Errante', giver: 'Un viejo mercader', zone: 'umbral',
    objective: { kind: 'hunt', enemy: 'hajime_hoja_errante', at: 4 },
    rewards: [{ kind: 'gear', id: 'hoja_errante' }, { kind: 'xp', amount: 80 }],
    start: ['«Un ronin recorre el Umbral retando a todo el que baja. Se hace llamar Hajime, la Hoja Errante. Nadie ha vuelto con la bolsa entera.»', '«Dicen que espera en el cuarto sector del bosque. No mata... del todo. Si le ganas, su katana es tuya: la ha ganado a mejores.»'],
    done: ['«¡Lo hiciste! Hajime cojeaba por la plaza ayer, diciendo que por fin alguien le ha ganado. La katana te la dejó en el tablón.»'],
  },
  // ---------- Raíces Hundidas ----------
  {
    id: 'q_savia_herbolaria', title: 'Savia para la herbolaria', giver: 'Takemi, la herbolaria', zone: 'raices',
    objective: { kind: 'gather', item: 'mat:savia_endurecida', count: 5 },
    rewards: [{ kind: 'perk', id: 'ofrenda_del_pueblo' }, { kind: 'item', id: 'pocion:sanacion', count: 2 }],
    start: ['«La savia endurecida de las Raíces es lo único que cierra las heridas de la campana. Tráeme cinco trozos y prepararé algo para todos los que bajáis.»'],
    done: ['«Con esto doy de comer a medio pueblo. Desde hoy, cada vez que vuelvas, te dejaré una poción lista en la puerta.»'],
  },
  {
    id: 'q_cazador_de_raices', title: 'El Cazador de Raíces', giver: 'Los leñadores', zone: 'raices',
    objective: { kind: 'hunt', enemy: 'nezu_cazador_de_raices', at: 3 },
    rewards: [{ kind: 'gear', id: 'arco_de_nezu' }, { kind: 'shards', amount: 4 }],
    start: ['«Un tirador, Nezu, caza a todo lo que se mueve entre las raíces, y a los leñadores también. Se esconde en el tercer sector.»', '«Es mejor tirador que tú, así que no le dejes ver cuándo tensas la cuerda.»'],
    done: ['«Nezu ya no cazará más. Su arco te lo hemos guardado: de raíz trenzada, no falla.»'],
  },
  {
    id: 'q_lobos_de_raiz', title: 'Lobos entre las raíces', giver: 'Los pastores', zone: 'raices',
    objective: { kind: 'kill', count: 6, enemy: ['lobo_de_raiz'] },
    rewards: [{ kind: 'gear', id: 'colgante_del_cazador' }, { kind: 'coins', amount: 50 }],
    start: ['«Los lobos de raíz bajan a las majadas por las noches. Seis de ellos, y las ovejas dormirán tranquilas.»'],
    done: ['«Mira cómo respiran las ovejas. Toma este colgante de un cazador que ya no lo necesita: te hará ver más lejos.»'],
  },
  // ---------- Santuario de Ceniza ----------
  {
    id: 'q_voz_de_ceniza', title: 'La Voz de Ceniza', giver: 'Los peregrinos del santuario', zone: 'ceniza',
    objective: { kind: 'hunt', enemy: 'shiori_voz_de_ceniza', at: 3 },
    rewards: [{ kind: 'technique', id: 'next' }, { kind: 'gear', id: 'tunica_de_la_cantora' }],
    start: ['«Shiori cantaba para los peregrinos. Ahora canta para la pira, y todos los que la oyen se quedan quietos y arden.»', '«Está en el tercer sector del santuario. Te enseñaré lo que sé si traes su silencio.»'],
    done: ['«Se acabó el canto. Toma: lo que te prometí, y la túnica que ella tejía con la ceniza.»'],
  },
  {
    id: 'q_carbon_para_gonbei', title: 'Carbón para Gonbei', giver: 'Gonbei, el herrero', zone: 'ceniza',
    objective: { kind: 'gather', item: 'mat:carbon_vivo', count: 6 },
    rewards: [{ kind: 'perk', id: 'herreria_rebajada' }, { kind: 'coins', amount: 60 }],
    start: ['«El carbón vivo del Santuario no se apaga nunca, y eso es oro para un herrero. Tráeme seis trozos y te mejoro las armas a mitad de cuenta... bueno, a tres cuartos.»'],
    done: ['«Ahora sí que se forja. A partir de hoy, tú pagas un cuarto menos. Y no se lo digas a nadie: el negocio no es la caridad.»'],
    requires: 'q_savia_herbolaria',
  },
  {
    id: 'q_despejar_ceniza', title: 'Despejar el santuario', giver: 'Los peregrinos del santuario', zone: 'ceniza',
    objective: { kind: 'clear', count: 3 },
    rewards: [{ kind: 'item', id: 'pergamino:refuerzo', count: 1 }, { kind: 'item', id: 'mat:nucleo_de_kagaribi', count: 1 }],
    start: ['«Los fieles no se atreven a pasar de las puertas. Despeja tres sectores del Santuario de Ceniza y volverán a rezar.»'],
    done: ['«Tres pasillos limpios. Esto es todo lo que tenemos: un pergamino de refuerzo y un trozo de lo que quedó de la pira.»'],
  },
  // ---------- Canteras del Trueno Mudo ----------
  {
    id: 'q_el_yunque', title: 'El Yunque', giver: 'Los mineros', zone: 'canteras',
    objective: { kind: 'hunt', enemy: 'daigo_el_yunque', at: 3 },
    rewards: [{ kind: 'gear', id: 'martillo_del_yunque' }, { kind: 'shards', amount: 5 }],
    start: ['«Daigo era el mejor herrero de las Canteras. Hoy golpea lo que se le pone delante. Cuando llega el trueno mudo, ni el suelo aguanta.»', '«Está en el tercer sector. Su martillo vale más que tu vida; esperemos que no te lo demuestre.»'],
    done: ['«Daigo descansa. Su martillo es tuyo, y que el trueno vuelva a sonar por fin.»'],
  },
  {
    id: 'q_chispas', title: 'Chispas sueltas', giver: 'Los capataces', zone: 'canteras',
    objective: { kind: 'kill', count: 8, family: 'shinobi' },
    rewards: [{ kind: 'gear', id: 'anillo_del_relampago_domado' }, { kind: 'coins', amount: 90 }],
    start: ['«Hay shinobi entre las vetas que han perdido el oído y la cabeza con él. Ocho de ellos fuera, y podremos volver a trabajar.»'],
    done: ['«Silencio, por fin. Este anillo lo hizo un electricista de aquí: relámpago de bolsillo.»'],
  },
  // ---------- Santuario de la Marea Negra ----------
  {
    id: 'q_ruri_la_ahogada', title: 'Ruri, la Ahogada', giver: 'Una pescadora', zone: 'marea',
    objective: { kind: 'hunt', enemy: 'ruri_la_ahogada', at: 4 },
    rewards: [{ kind: 'gear', id: 'hoja_de_ruri' }, { kind: 'xp', amount: 160 }],
    start: ['«Mi hermana Ruri se metió en la marea negra para rescatar a un niño y volvió diferente. Ahora ahoga a quien se acerca.»', '«Está en el cuarto sector. No te pido que la mates por mí; te pido que la dejes descansar.»'],
    done: ['«Gracias. Dicen que su hoja no refleja nada. Llévala: ella no la quiere para nada ya.»'],
  },
  {
    id: 'q_perlas_negras', title: 'Perlas para el mercader', giver: 'El mercader de Hotaru', zone: 'marea',
    objective: { kind: 'gather', item: 'mat:perla_negra', count: 6 },
    rewards: [{ kind: 'perk', id: 'mercader_amigo' }, { kind: 'coins', amount: 90 }],
    start: ['«Las perlas negras de la Marea valen mil monedas en la costa. Tráeme seis y los precios de mi puesto serán un regalo para ti... un 20 % menos.»'],
    done: ['«¡Qué brillo! Trato cerrado: a partir de ahora, los precios de mi puesto son amigos tuyos.»'],
    requires: 'q_carbon_para_gonbei',
  },
  // ---------- Observatorio Roto ----------
  {
    id: 'q_tejedor_de_astros', title: 'El Tejedor de Astros', giver: 'La astróloga del pueblo', zone: 'observatorio',
    objective: { kind: 'hunt', enemy: 'sen_tejedor_de_astros', at: 4 },
    rewards: [{ kind: 'technique', id: 'next' }, { kind: 'gear', id: 'colgante_del_tejedor' }],
    start: ['«Sen leía el cielo hasta que el cielo le contestó. Ahora teje lentes con los hilos de las estrellas y las lanza contra quien sube.»', '«Está en el cuarto sector del Observatorio. Si caes, no te pongas de espaldas al cielo.»'],
    done: ['«Las estrellas vuelven a callar. Toma lo que sé y lo que él tejía.»'],
  },
  {
    id: 'q_lentes_rotas', title: 'Lentes rotas', giver: 'La astróloga del pueblo', zone: 'observatorio',
    objective: { kind: 'kill', count: 8, family: 'monster' },
    rewards: [{ kind: 'shards', amount: 8 }, { kind: 'item', id: 'mat:nucleo_de_hoshi', count: 1 }],
    start: ['«Los monstruos del cielo caen en el Observatorio por la lentes rotas. Elimina a ocho y podré trabajar en paz.»'],
    done: ['«Ocho menos. Tómate estas esquirlas y un núcleo de lo que quedó de la observadora: te servirá en la forja.»'],
  },
  // ---------- Yermo del Silencio ----------
  {
    id: 'q_sin_sombra', title: 'El Sin Sombra', giver: 'Un peregrino mudo', zone: 'yermo',
    objective: { kind: 'hunt', enemy: 'mugen_sin_sombra', at: 4 },
    rewards: [{ kind: 'gear', id: 'capa_sin_sombra' }, { kind: 'xp', amount: 220 }],
    start: ['El peregrino no habla. Señala el cuarto sector del Yermo y dibuja en el polvo una figura sin sombra.', 'Entiendes que algo allí abajo se ha quedado sin su sombra... y que quiere la tuya.'],
    done: ['El peregrino te entrega la capa de la figura. Sonríe sin decir nada.'],
  },
  // ---------- Cumbre de la Ventisca ----------
  {
    id: 'q_madre_ventisca', title: 'Madre Ventisca', giver: 'Un sherpa', zone: 'cumbre',
    objective: { kind: 'hunt', enemy: 'yuki_madre_ventisca', at: 5 },
    rewards: [{ kind: 'gear', id: 'lanza_de_la_ventisca' }, { kind: 'stat', stat: 'maxHp', amount: 4 }],
    start: ['«La llaman Madre Ventisca. Cuando sopla, nadie ve la montaña, y quien la ve ya no vuelve. Está en el quinto sector.»', '«Si le ganas, la lanza que lleva te pertenece. Y tendrás el respeto de toda la sierra.»'],
    done: ['«La nieve se ha calmado por primera vez en veinte años. La lanza es tuya, y tu nombre ya se canta en las aldeas.»'],
  },
  {
    id: 'q_despejar_cumbre', title: 'Abrir el paso', giver: 'Un sherpa', zone: 'cumbre',
    objective: { kind: 'clear', count: 4 },
    rewards: [{ kind: 'stat', stat: 'maxKiro', amount: 3 }, { kind: 'item', id: 'mat:nucleo_de_kogarashi', count: 1 }],
    start: ['«El paso de la Cumbre está cerrado por los guardianes. Despeja cuatro sectores y las caravanas podrán subir otra vez.»'],
    done: ['«Cuatro sectores abiertos. Es poco, pero a nosotros nos basta para respirar. Toma lo que nos queda de valor.»'],
  },
  // ---------- Campanario Hueco ----------
  {
    id: 'q_ultimo_custodio', title: 'El último Custodio', giver: 'Los Custodios supervivientes', zone: 'campanario',
    objective: { kind: 'hunt', enemy: 'gen_ultimo_custodio', at: 5 },
    rewards: [{ kind: 'gear', id: 'badajo_de_gen' }, { kind: 'gear', id: 'coraza_de_gen' }, { kind: 'gear', id: 'anillo_del_ultimo_custodio' }],
    start: ['«Gen era el último de nosotros que seguía bajo la campana. Los Ecos le susurraron tanto que dejó de saber quién era. Lo que le quede de memoria, te lo agradecerá.»', '«Está en el quinto sector del Campanario. Quítale el badajo: no puede soltarlo solo.»'],
    done: ['«Gen... por fin. Que su coraza, su mazo y su anillo te sean leves: eran de los mejores de nuestra casa.»'],
  },
  {
    id: 'q_campanas_rotas', title: 'Campanas rotas', giver: 'Los Custodios supervivientes', zone: 'campanario',
    objective: { kind: 'kill', count: 10, enemy: ['guardia_de_la_campana', 'cantor_del_hueco'] },
    rewards: [{ kind: 'stat', stat: 'power', amount: 1 }, { kind: 'shards', amount: 10 }],
    start: ['«Los guardias y los cantores del Campanario ya no nos reconocen. Diez de ellos menos, y el campanario dejará de oírse en el valle.»'],
    done: ['«Diez menos. Poco es, pero cada nota que no suena es un Eco que no despierta.»'],
  },
];

export const getQuest = (id: string): QuestDef | undefined => QUESTS.find((q) => q.id === id);

// ---------- Estado ----------

export interface QuestState {
  status: 'active' | 'ready' | 'done';
  progress: number;
}

export type QuestBook = Record<string, QuestState>;

export const questBook = (w: Pick<WorldState, 'quests'>): QuestBook => w.quests ?? {};

/** Cuánto hay que conseguir (1 en las cacerías). */
export function questTarget(q: QuestDef): number {
  const o = q.objective;
  return o.kind === 'hunt' ? 1 : o.count;
}

/** Sector global donde espera el objetivo de una cacería (null si no es una cacería). */
export function huntFloor(q: QuestDef): number | null {
  if (q.objective.kind !== 'hunt') return null;
  const z = getZone(q.zone);
  return z ? z.first + q.objective.at - 1 : null;
}

/** Texto corto del objetivo («Derrota a 6 shinobi en el Bosque del Umbral»). */
export function objectiveText(q: QuestDef): string {
  const o = q.objective;
  const zn = getZone(q.zone)?.name ?? q.zone;
  switch (o.kind) {
    case 'kill': {
      const what = o.enemy ? o.enemy.map((id) => getEnemy(id)?.name ?? id).join(' o ') : o.family === 'shinobi' ? 'shinobi' : o.family === 'monster' ? 'monstruos' : 'ecos';
      return `Derrota a ${o.count} ${what} en ${zn}`;
    }
    case 'hunt':
      return `Derrota a ${getEnemy(o.enemy)?.name ?? o.enemy} (sector ${o.at} de ${zn})`;
    case 'gather':
      return `Entrega ${o.count} ${getMaterial(o.item)?.name ?? o.item}`;
    case 'clear':
      return `Despeja ${o.count} sectores de ${zn}`;
  }
}

/** Las recompensas en una frase. */
export function rewardsText(q: QuestDef): string {
  return q.rewards
    .map((r) => {
      switch (r.kind) {
        case 'coins': return `${r.amount} monedas`;
        case 'shards': return `${r.amount} esquirlas`;
        case 'xp': return `${r.amount} de experiencia`;
        case 'gear': return gearName(r.id);
        case 'item': return `${r.count > 1 ? `${r.count} × ` : ''}${getMaterial(r.id)?.name ?? itemName(r.id)}`;
        case 'technique': return r.id === 'next' ? 'una técnica nueva' : `técnica ${r.id}`;
        case 'stat': return `+${r.amount} ${{ maxHp: 'de vida máxima', maxKiro: 'de kiro máximo', power: 'de poder', defense: 'de defensa' }[r.stat]}`;
        case 'perk': return `mejora de la aldea: ${PERKS[r.id]?.name ?? r.id}`;
      }
    })
    .join(', ');
}

const gearName = (id: string): string => getWeapon(id)?.name ?? getEquipment(id)?.name ?? getTrinket(id)?.name ?? id;
const itemName = (id: string): string => getArcana(id)?.name ?? id;

/** Encargos que se pueden aceptar ahora: zona abierta, requisito cobrado y aún sin empezar. */
export function availableQuests(w: Pick<WorldState, 'unlocked' | 'quests'>): QuestDef[] {
  const book = questBook(w);
  return QUESTS.filter((q) => !book[q.id] && w.unlocked.includes(q.zone) && (!q.requires || book[q.requires]?.status === 'done'));
}

/** Cantidad de objetos de un encargo `gather` que lleva el jugador. */
export const gatherHeld = (p: Pick<Player, 'inventory'>, q: QuestDef): number => (q.objective.kind === 'gather' ? (p.inventory[q.objective.item] ?? 0) : 0);

/** ¿Está el encargo listo para cobrar? (cumplido, o con los objetos en la bolsa en los de entrega). */
export function questReady(q: QuestDef, st: QuestState | undefined, p: Pick<Player, 'inventory'>): boolean {
  if (!st || st.status === 'done') return false;
  if (q.objective.kind === 'gather') return gatherHeld(p, q) >= q.objective.count;
  return st.status === 'ready';
}

/** ¿Cuenta esta baja para el encargo? */
export function killCounts(q: QuestDef, enemyKind: string): boolean {
  const o = q.objective;
  if (o.kind !== 'kill') return false;
  if (o.enemy) return o.enemy.includes(enemyKind);
  return o.family ? getEnemy(enemyKind)?.family === o.family : true;
}

export const questOptionIds = {
  accept: (id: string): string => `aceptar:${id}`,
  claim: (id: string): string => `cobrar:${id}`,
  status: (id: string): string => `estado:${id}`,
};
