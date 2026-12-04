# EXP-04-1: o motor do EXP-03-1 (experiments/EXP-03-1/make.py, políticas do laboratório) mais duas flags
# de CUSTO para a forma da RIP-0012 que o PO decidiu (C: P1d4+P2, uma busca, a criatura mais próxima):
#  p1lim=N  — a busca do seguidor ocioso expande no máximo N nós (o GI usa 4096 em toda busca).
#             Sem a flag, 4096: o motor fica igual ao do EXP-03-1.
#  p1audit  — além da busca limitada, roda a busca de 4096 (pura, sem efeito) e conta em
#             globalThis.__exp041audit quantas decisões mudaram por causa do limite.
# O startStep ganha um parâmetro `limit` opcional (padrão 4096, o valor do GI): sem flag, nada muda.
# Uso: python3 make.py <motor-fonte> <destino>
import sys, os, subprocess
src, dst = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
subprocess.check_call(['python3', os.path.join(here, '..', 'EXP-03-1', 'make.py'), src, dst, 'exp041'])
h = os.path.join(dst, 'hunt.ts'); s = open(h).read()
old_sig = "  occupiedFor: (exclude: string) => (at: TilePosition) => boolean,\n): Movement | null {"
assert s.count(old_sig) == 1
s = s.replace(old_sig, "  occupiedFor: (exclude: string) => (at: TilePosition) => boolean,\n  limit = 4096,\n): Movement | null {", 1)
old_call = "  const next = stepToward(span.space.map, from, goals, blocked);"
assert s.count(old_call) == 1
s = s.replace(old_call, "  const next = stepToward(span.space.map, from, goals, blocked, limit);", 1)
open(h, 'w').write(s)
p = os.path.join(dst, 'party-hunt.ts'); s = open(p).read()
old_t = "type __Lab = { p1: boolean; p2: boolean; p3: boolean; ranged: readonly number[]; range: number; p1g?: boolean; p1d?: number };"
assert old_t in s
s = s.replace(old_t, "type __Lab = { p1: boolean; p2: boolean; p3: boolean; ranged: readonly number[]; range: number; p1g?: boolean; p1d?: number; p1lim?: number; p1audit?: boolean };", 1)
old_ss = """  const started = startStep(span, unit.id, unit.current.stepSpeed ?? DEFAULT_STEP_SPEED, unit.position!,
    (blocked) => live.flatMap((c) => meleeGoals(map, c.position!, blocked)), () => takenBy(run, { actor: s }));
  if (started) unit.movement = started;"""
assert old_ss in s
s = s.replace(old_ss, """  const lim = __lab().p1lim ?? 4096;
  if (__lab().p1audit && span.space) {
    const a: any = ((globalThis as any).__exp041audit ??= { calls: 0, diverge: 0, limitedNull: 0, fullNull: 0 });
    const blocked = takenBy(run, { actor: s });
    const goals = live.flatMap((c) => meleeGoals(map, c.position!, blocked));
    const full = __stepToward(span.space.map, unit.position!, goals, blocked);
    const cut = __stepToward(span.space.map, unit.position!, goals, blocked, lim);
    a.calls++; if (!full) a.fullNull++; if (!cut) a.limitedNull++;
    if (JSON.stringify(full) !== JSON.stringify(cut)) a.diverge++;
  }
  const started = startStep(span, unit.id, unit.current.stepSpeed ?? DEFAULT_STEP_SPEED, unit.position!,
    (blocked) => live.flatMap((c) => meleeGoals(map, c.position!, blocked)), () => takenBy(run, { actor: s }), lim);
  if (started) unit.movement = started;""", 1)
s = s.replace("import { blocksProjectile } from './space';", "import { blocksProjectile, stepToward as __stepToward } from './space';", 1)
assert "__stepToward } from './space'" in s
open(p, 'w').write(s)
print('ok exp041')
