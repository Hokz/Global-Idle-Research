# EXP-03-1: gera cópias do motor do snapshot (112a753f) com políticas de posicionamento do LABORATÓRIO.
# São modelos NÃO exatos (mudam o comportamento), feitos só para medir opções de produto. Nada vai ao GI.
#  base  — o motor do snapshot (trilha LOCKED: seguidores pisam no tile do predecessor).
#  p1    — ENGAGE_IF_IDLE: seguidor sem criatura ao alcance tenta o passo de perseguição do líder
#          (`chaseStep`); se não houver passo, segue a trilha.
#  p2    — HOLD_WHEN_ENGAGED: seguidor com criatura ao alcance não anda (não segue a trilha).
#  p3    — RANGED: os slots configurados atacam criatura a Chebyshev ≤ R com linha de visão simétrica
#          (Bresenham nos dois sentidos sobre `blocksProjectile`), sem andar até ela; fórmula de dano inalterada.
#  p1g   — como p1, mas a perseguição do ocioso é UMA busca com as metas de todas as criaturas vivas
#          (variante de custo: anda para a criatura mais próxima, não para a primeira em ordem de índice).
#  p1d=R — como p1g, mas só persegue criaturas a Chebyshev ≤ R do seguidor (variante de custo; sem criatura
#          perto, segue a trilha sem buscar).
#  As flags combinam (p1+p2, p1+p2+p3...). Com todas desligadas o motor é idêntico ao base (provado por sha).
#  No p3, o líder à distância com criatura ao alcance R também fica parado.
import sys, shutil, os
src, dst, variant = sys.argv[1], sys.argv[2], sys.argv[3]
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(src, dst)
p = os.path.join(dst, 'party-hunt.ts'); s = open(p).read()
LAB = '''
// ── EXP-03-1 (laboratório) ─────────────────────────────────────────────────
// Lido a cada chamada, para um mesmo processo medir várias políticas.
type __Lab = { p1: boolean; p2: boolean; p3: boolean; ranged: readonly number[]; range: number; p1g?: boolean; p1d?: number };
const __OFF: __Lab = { p1: false, p2: false, p3: false, ranged: [], range: 1 };
const __lab = (): __Lab => (globalThis as any).__exp031 ?? __OFF;
const __any = (): boolean => __lab().p1 || __lab().p2 || __lab().p3;
function __losClear(map: any, a: TilePosition, b: TilePosition): boolean {
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, x = x0, y = y0;
    for (;;) {
      if (x === x1 && y === y1) return true;
      if (!(x === x0 && y === y0) && blocksProjectile(map, { x, y, z: a.z })) return false;
      const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; }
    }
  };
  return line(a.x, a.y, b.x, b.y) && line(b.x, b.y, a.x, a.y);
}
function __reach(run: PartyRun, s: number, index: number): boolean {
  const unit = run.units[s]!; const c = run.span.creatures[index]!;
  if (!c.position || !unit.position) return false;
  if (__lab().p3 && __lab().ranged.includes(s)) {
    const d = Math.max(Math.abs(c.position.x - unit.position.x), Math.abs(c.position.y - unit.position.y));
    return c.position.z === unit.position.z && d <= __lab().range && (d <= 1 || __losClear(run.map, unit.position, c.position));
  }
  return inReachOf(run.span, unit, index);
}
// p1g: a perseguição do ocioso numa ÚNICA busca, com as metas de todas as criaturas vivas (variante de custo).
function __chaseAny(run: PartyRun, s: number): void {
  const { span, map } = run; const unit = run.units[s]!;
  const d = __lab().p1d; const u = unit.position!;
  const live = span.creatures.filter((c) => c.health > 0 && !!c.position &&
    (d === undefined || (c.position.z === u.z && Math.max(Math.abs(c.position.x - u.x), Math.abs(c.position.y - u.y)) <= d)));
  if (live.length === 0) return;
  const started = startStep(span, unit.id, unit.current.stepSpeed ?? DEFAULT_STEP_SPEED, unit.position!,
    (blocked) => live.flatMap((c) => meleeGoals(map, c.position!, blocked)), () => takenBy(run, { actor: s }));
  if (started) unit.movement = started;
}
function __engaged(run: PartyRun, s: number): boolean {
  return run.span.creatures.some((c, i) => c.health > 0 && !!c.position && __reach(run, s, i));
}
'''
anchor = "/** Slot s's own target policy, over its own reach. */"
assert anchor in s
s = s.replace(anchor, LAB + anchor, 1)
old_ch = "      inReachOf(span, unit, index),\n    );\n}"
assert old_ch in s
s = s.replace(old_ch, "      __reach(run, s, index),\n    );\n}", 1)
old_dep = "    if (p === null) chaseStep(span, unit, () => takenBy(run, { actor: s }));\n    else followerStep(run, s, p);"
assert old_dep in s
s = s.replace(old_dep, """    const eng = __any() && __engaged(run, s);
    if (p === null) {
      if (!(__lab().p3 && __lab().ranged.includes(s) && eng)) chaseStep(span, unit, () => takenBy(run, { actor: s }));
    } else if (__lab().p2 && eng) {
      // segura a posição: há criatura ao alcance
    } else if (__lab().p1 && !eng) {
      if (__lab().p1g || __lab().p1d !== undefined) __chaseAny(run, s); else chaseStep(span, unit, () => takenBy(run, { actor: s }));
      if (!unit.movement) followerStep(run, s, p);
    } else followerStep(run, s, p);""", 1)
if 'blocksProjectile' not in s.split('from')[0:5].__str__():
    s = s.replace("import {", "import { blocksProjectile } from './space';\nimport {", 1)
open(p, 'w').write(s)
print('ok', variant)
