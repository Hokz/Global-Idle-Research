# EXP-07-1 (R&D-07): cópia do motor do main ea111dbd (motor idêntico em ed317a8b: nenhum arquivo de packages/game-engine mudou)
# com flags do LABORATÓRIO lidas de globalThis.__exp07 a cada chamada. Com __exp07 indefinido o motor é idêntico ao base (equiv.mjs).
# Objetivo: separar o efeito da ordem de assento da party (R&D-06, F-06-10) em fatores, cada um como uma ORDEM de slots:
#   trail — formação física: a ordem da trilha (quem segue quem) e a ordem das chegadas/partidas no beat; a posição inicial
#           (assento) é permutada no harness pela mesma ordem.
#   proc  — ordem de processamento dos atores: S2 (golpes), S4 (quedas) e S5 (slots).
#   heal  — prioridade de cura: a ordem dos aliados que a cura ALLY vê (desempate de lowestHealthAlly: o primeiro).
#   tie   — desempate das criaturas: a ordem de "ties go to the lower slot" (bySlot) na escolha de alvo.
#   sched — agendamento das ações no S5: GI = por ator (cada ator roda todos os seus slots); 'phase' = HIPÓTESE por fase
#           (todas as poções/regeneração, depois todas as curas, Mana Potions, suportes, ataques; a ordem PO-Q7 dentro de cada
#           ator é mantida).
#   rng   — 'role': cada papel (roles[s]) e as criaturas ('C') sorteiam de fluxos próprios derivados de `seed`, para que permutar
#           a ordem não troque os sorteios entre atores (só no laboratório; o GI usa um fluxo de combate por corrida).
#   audit — conta empates de alvo das criaturas e as decisões P0–P7 em globalThis.__exp07acc.
# Uso: python3 make.py <motor-fonte> <destino>
import sys, shutil, os
src, dst = sys.argv[1], sys.argv[2]
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(src, dst)
def patch(fn, old, new, count=1):
    p = os.path.join(dst, fn); s = open(p).read()
    assert s.count(old) == count, (fn, old[:70], s.count(old))
    s = s.replace(old, new); open(p, 'w').write(s)

# ── hunt.ts: actionSlots com fase opcional (sem fase = o motor) ─────────────
patch('hunt.ts', '''  choose: () => number,
): ActorUnit | null {
  let healed: ActorUnit | null = null;
  regenerateMana(span, unit);
''', '''  choose: () => number,
  __phase?: number,
): ActorUnit | null {
  let healed: ActorUnit | null = null;
  const __ph = (k: number): boolean => __phase === undefined || __phase === k;
  if (__ph(0)) regenerateMana(span, unit);
''')
patch('hunt.ts', '''  drinkHealthPotion(span, unit);
  if (unit.kit) {
    healed = castHealing(span, unit, heal);
    drinkManaPotion(span, unit);
    castSupport(span, unit, support);
    castAttack(span, unit, choose);
  }
  return healed;''', '''  if (__ph(0)) drinkHealthPotion(span, unit);
  if (unit.kit) {
    if (__ph(1)) healed = castHealing(span, unit, heal);
    if (__ph(2)) drinkManaPotion(span, unit);
    if (__ph(3)) castSupport(span, unit, support);
    if (__ph(4)) castAttack(span, unit, choose);
  }
  return healed;''')

# ── party-targeting.ts: desempate e auditoria ───────────────────────────────
patch('party-targeting.ts', '''const bySlot = (actors: readonly TargetActor[]): TargetActor[] =>
  [...actors].sort((a, b) => a.slotIndex - b.slotIndex);''', '''const bySlot = (actors: readonly TargetActor[]): TargetActor[] => {
  const tie: number[] | undefined = (globalThis as any).__exp07?.tie;
  return tie
    ? [...actors].sort((a, b) => tie.indexOf(a.slotIndex) - tie.indexOf(b.slotIndex))
    : [...actors].sort((a, b) => a.slotIndex - b.slotIndex);
};''')
patch('party-targeting.ts', '''      bestScore = actorScore;
    }
  }
  return best.slotIndex;''', '''      bestScore = actorScore;
    }
  }
  if ((globalThis as any).__exp07?.audit) {
    const acc: any = ((globalThis as any).__exp07acc ??= {});
    const tied = ordered.filter((a) => score(strategy, a, creatureTile, damageBy) === bestScore).length;
    acc.choose = (acc.choose ?? 0) + 1;
    if (tied > 1) { acc.ties = (acc.ties ?? 0) + 1; (acc.tieWin ??= {})[best.slotIndex] = ((acc.tieWin ?? {})[best.slotIndex] ?? 0) + 1; }
  }
  return best.slotIndex;''')
patch('party-targeting.ts', '''    decisions.push({ index, decision: result.decision, draws: result.draws });''', '''    decisions.push({ index, decision: result.decision, draws: result.draws });
    if ((globalThis as any).__exp07?.audit) { const acc: any = ((globalThis as any).__exp07acc ??= {}); (acc.dec ??= {})[result.decision] = (acc.dec[result.decision] ?? 0) + 1; }''')

# ── party-hunt.ts ──────────────────────────────────────────────────────────
patch('party-hunt.ts', '''import type { CombatTraceSink } from './trace.js';
''', '''import type { CombatTraceSink } from './trace.js';
import { createSeededRandom } from './random.js';

// ── EXP-07-1 (laboratório) ─────────────────────────────────────────────────
const __L7 = (): any => (globalThis as any).__exp07;
/** A ordem `key` (lista de slots) do laboratório, ou a ordem crescente do motor. */
function __order7(n: number, key: 'proc' | 'trail'): number[] {
  const o = __L7()?.[key];
  return o ? [...o] : Array.from({ length: n }, (_v, i) => i);
}
/** Posição do slot na trilha (o `slotIndex` que a trilha guarda) e o inverso. Sem a flag: o próprio slot. */
const __R7 = (s: number): number => { const o = __L7()?.trail; return o ? o.indexOf(s) : s; };
const __S7 = (r: number): number => { const o = __L7()?.trail; return o ? o[r] : r; };
/** Troca o fluxo de combate pelo fluxo do papel `who` (flag rng = 'role'); devolve o fluxo a restaurar. */
function __rng7(span: SpanState, who: string | null): SeededRandom | null {
  const L = __L7();
  if (L?.rng !== 'role' || who === null || who === undefined) return null;
  const st: any = ((globalThis as any).__exp07streams ??= {});
  st[who] ??= createSeededRandom(`${L.seed}:${who}`);
  const saved = span.rng;
  (span as any).rng = st[who];
  return saved;
}
const __back7 = (span: SpanState, saved: SeededRandom | null): void => { if (saved) (span as any).rng = saved; };
const __role7 = (s: number): string | null => __L7()?.roles?.[s] ?? null;
''')
# trilha: o slotIndex guardado é a posição na trilha
patch('party-hunt.ts', '''    trail: state.actors.map((actor, s) => ({
      slotIndex: s,''', '''    trail: state.actors.map((actor, s) => ({
      slotIndex: __R7(s),''')
# beat: chegadas e partidas na ordem da trilha
patch('party-hunt.ts', '''  run.units.forEach((unit, s) => {
    if (!isActive(run, s) || !unit.movement || span.nowMs < unit.movement.arrivesAtMs) return;
    const from = unit.movement.from;
    unit.position = arrive(unit.movement);
    unit.movement = undefined;
    run.trail = arriveOnTrail(run.trail, s, unit.position);
    run.trail = commitTrailStep(run.trail, s, from);
  });''', '''  __order7(run.n, 'trail').forEach((s) => {
    const unit = run.units[s]!;
    if (!isActive(run, s) || !unit.movement || span.nowMs < unit.movement.arrivesAtMs) return;
    const from = unit.movement.from;
    unit.position = arrive(unit.movement);
    unit.movement = undefined;
    run.trail = arriveOnTrail(run.trail, __R7(s), unit.position);
    run.trail = commitTrailStep(run.trail, __R7(s), from);
  });''')
patch('party-hunt.ts', '''  run.units.forEach((unit, s) => {
    if (!isActive(run, s) || !unit.position || unit.movement) return;
    const p = trailPredecessor(run.trail, s);''', '''  __order7(run.n, 'trail').forEach((s) => {
    const unit = run.units[s]!;
    if (!isActive(run, s) || !unit.position || unit.movement) return;
    const __pr = trailPredecessor(run.trail, __R7(s));
    const p = __pr === null ? null : __S7(__pr);''')
patch('party-hunt.ts', '''  let f = -1;
  for (let s = d + 1; s < run.n; s += 1) {
    if (!isDowned(run, s)) {
      f = s;
      break;
    }
  }
  if (f < 0) return;
  const handed = run.trail[d]!.follow;
  if (trailPredecessor(run.trail, f) !== null && handed) {''', '''  let f = -1;
  for (let r = __R7(d) + 1; r < run.n; r += 1) {
    const s = __S7(r);
    if (!isDowned(run, s)) {
      f = s;
      break;
    }
  }
  if (f < 0) return;
  const handed = run.trail[d]!.follow;
  if (trailPredecessor(run.trail, __R7(f)) !== null && handed) {''')
# S1: fluxo das criaturas
patch('party-hunt.ts', '''function spawnStep(run: PartyRun): void {
  const { span, map } = run;''', '''function spawnStep(run: PartyRun): void {
  const __sv = __rng7(run.span, 'C');
  try { __spawnStep(run); } finally { __back7(run.span, __sv); }
}
function __spawnStep(run: PartyRun): void {
  const { span, map } = run;''')
# S2
patch('party-hunt.ts', '''  run.units.forEach((unit, s) => {
    if (!isActive(run, s)) return;
    const chosen = chooserFor(run, s)();
    actorAttack(run.span, unit, chosen);
    feed(run, drain(run, { kind: 'S2', slot: s }), chosen, s);
  });''', '''  __order7(run.n, 'proc').forEach((s) => {
    const unit = run.units[s]!;
    if (!isActive(run, s)) return;
    const __sv = __rng7(run.span, __role7(s));
    const chosen = chooserFor(run, s)();
    actorAttack(run.span, unit, chosen);
    __back7(run.span, __sv);
    feed(run, drain(run, { kind: 'S2', slot: s }), chosen, s);
  });''')
# S3a e S3b: fluxo das criaturas
patch('party-hunt.ts', '''function selectStep(run: PartyRun): void {
  const { span, map, units } = run;''', '''function selectStep(run: PartyRun): void {
  const __sv = __rng7(run.span, 'C');
  try { __selectStep(run); } finally { __back7(run.span, __sv); }
}
function __selectStep(run: PartyRun): void {
  const { span, map, units } = run;''')
patch('party-hunt.ts', '''function strikeStep(run: PartyRun): void {
  const { span } = run;''', '''function strikeStep(run: PartyRun): void {
  const __sv = __rng7(run.span, 'C');
  try { __strikeStep(run); } finally { __back7(run.span, __sv); }
}
function __strikeStep(run: PartyRun): void {
  const { span } = run;''')
# S4
patch('party-hunt.ts', '''  run.units.forEach((unit, s) => {
    if (isDowned(run, s) || unit.health > 0) return;''', '''  __order7(run.n, 'proc').forEach((s) => {
    const unit = run.units[s]!;
    if (isDowned(run, s) || unit.health > 0) return;''')
# aliados da cura
patch('party-hunt.ts', '''  return run.units.filter((_unit, a) => a !== s && isActive(run, a));''', '''  const h: number[] | undefined = __L7()?.heal;
  if (h) return h.filter((a) => a !== s && isActive(run, a)).map((a) => run.units[a]!);
  return run.units.filter((_unit, a) => a !== s && isActive(run, a));''')
# S5
patch('party-hunt.ts', '''function slotStep(run: PartyRun): void {
  run.units.forEach((unit, s) => {
    if (!isActive(run, s)) return;
    const chooser = chooserFor(run, s);
    let chosen = -1;
    const choose = (): number => (chosen = chooser());
    const healed = actionSlots(
      run.span,
      unit,
      alliesOf(run, s),
      (durationMs) => castTaunt(run, s, durationMs),
      choose,
    );''', '''function slotStep(run: PartyRun): void {
  const __one = (s: number, __phase?: number): void => {
    const unit = run.units[s]!;
    if (!isActive(run, s)) return;
    const __sv = __rng7(run.span, __role7(s));
    const chooser = chooserFor(run, s);
    let chosen = -1;
    const choose = (): number => (chosen = chooser());
    const healed = actionSlots(
      run.span,
      unit,
      alliesOf(run, s),
      (durationMs) => castTaunt(run, s, durationMs),
      choose,
      __phase,
    );
    __back7(run.span, __sv);''')
patch('party-hunt.ts', '''    feed(run, drain(run, window), chosen, s);
  });
}''', '''    feed(run, drain(run, window), chosen, s);
  };
  const __ord = __order7(run.n, 'proc');
  if (__L7()?.sched === 'phase') {
    for (let ph = 0; ph < 5; ph += 1) for (const s of __ord) __one(s, ph);
  } else for (const s of __ord) __one(s);
}''')
print('ok', dst)
