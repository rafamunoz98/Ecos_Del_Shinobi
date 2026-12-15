import type { SkillDef } from './enemies';

/** Constructores cortos de habilidades de enemigos y jefes (los catálogos de la campaña los comparten). */

export const shot = (id: string, name: string, range: number, power: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'shot', range }, power, delay: 0, cooldown, minDist: 2, ...extra });
export const burst = (id: string, name: string, radius: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'burst', radius }, power, delay, cooldown, ...extra });
export const zone = (id: string, name: string, radius: number, range: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'zone', radius, range }, power, delay, cooldown, ...extra });
export const cross = (id: string, name: string, length: number, range: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'cross', length, range }, power, delay, cooldown, ...extra });
export const beam = (id: string, name: string, length: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'beam', length }, power, delay, cooldown, ...extra });
export const dash = (id: string, name: string, range: number, cooldown: number, flavor: string): SkillDef => ({ id, name, shape: { kind: 'dash', range }, power: 0, delay: 0, cooldown, minDist: 3, flavor });
export const summon = (id: string, name: string, enemy: string, count: number, cooldown: number, minPhase?: number): SkillDef => ({ id, name, shape: { kind: 'summon', enemy, count }, power: 0, delay: 0, cooldown, minDist: 2, ...(minPhase ? { minPhase } : {}) });
