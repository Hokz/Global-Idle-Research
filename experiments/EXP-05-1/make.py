# EXP-05-1 (R&D-05): cópia do motor do main ea111dbd (fatia 3d-β) com instrumentos e políticas do LABORATÓRIO,
# lidos de globalThis.__exp05 a cada chamada. Com __exp05 indefinido o motor é idêntico ao base (provado por sha, equiv.mjs).
#  second[unitId|'*'] = { spell, thresholdPercent, order: 'self'|'ally'|'urgency' }
#           — HIPÓTESE de produto: um SEGUNDO Healing Spell (SELF) no mesmo ator. Hoje o GI tem UM slot por tipo
#             (P4-M3 @@id([characterId, kind])). Os dois dividem o grupo HEALING (1000 ms): no máximo uma cura por tick.
#  reserve  — piso de mana do Attack Spell (RIP-0014, como no EXP-04-2): 'heal' = custo do(s) Healing Spell; N = N% da mana máxima.
#  supportReserve — piso de mana do Support Spell: 'heal' = custo do Healing Spell (checado ANTES do gatilho, que aplica o taunt).
#  assist   — 'r1' | 'r2': ASSIST_FRONTLINE dos seguidores (RIP-0001): r1 = escolha do Slot 0 na S2 deste tick;
#             r2 = política do Slot 0 recalculada sobre o alcance do Slot 0 na hora do seguidor. Fallback FIRST_IN_REACH.
#  manaPotRule — 'healCost': a Mana Potion também bebe quando a mana não paga o Healing Spell e a vida está no limiar dele.
#  audit    — acumula em globalThis.__exp05acc: rolado × aplicado (cura e poção), alvo self/ally, poção de mana
#             bloqueada pelo cooldown compartilhado, divergência r1×r2.
# Uso: python3 make.py <motor-fonte> <destino>
import sys, shutil, os
src, dst = sys.argv[1], sys.argv[2]
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(src, dst)
def patch(fn, old, new, count=1):
    p = os.path.join(dst, fn); s = open(p).read()
    assert s.count(old) == count, (fn, old[:60], s.count(old))
    s = s.replace(old, new); open(p, 'w').write(s)

LAB = '''
// ── EXP-05-1 (laboratório) ─────────────────────────────────────────────────
const __lab5 = (): any => (globalThis as any).__exp05;
const __acc5 = (): any => {
  const a: any = ((globalThis as any).__exp05acc ??= {});
  for (const k of ['healRolled', 'healApplied', 'healSelf', 'healAlly', 'potRolled', 'potApplied', 'manaPotBlocked', 'doubleHeal']) a[k] ??= 0;
  return a;
};
function __castHealingLab(span: SpanState, unit: ActorUnit, heal: readonly ActorUnit[]): ActorUnit | null {
  const L = __lab5(); const u: any = unit;
  const sec = L?.second?.[unit.id] ?? L?.second?.['*'];
  if (!sec) return castHealing(span, unit, heal);
  const trySelf = (): ActorUnit | null => { u.__slotOverride = { kind: 'HEALING_SPELL', enabled: true, thresholdPercent: sec.thresholdPercent, spell: sec.spell };
    try { return castHealing(span, unit, heal); } finally { u.__slotOverride = undefined; } };
  const tryMain = (): ActorUnit | null => castHealing(span, unit, heal);
  if (sec.order === 'self') return trySelf() ?? tryMain();
  if (sec.order === 'ally') return tryMain() ?? trySelf();
  // 'urgency': quem tem o menor percentual elegível primeiro (multiplicação cruzada; empate = self)
  const main = unit.healingSlot;
  const selfOk = unit.health > 0 && unit.health * 100 <= sec.thresholdPercent * unit.current.maxHealth;
  let ally: ActorUnit | null = null;
  if (main && main.enabled) for (const a of heal) {
    if (a === unit || a.health <= 0) continue;
    if (a.health * 100 > main.thresholdPercent * a.current.maxHealth) continue;
    if (ally === null || a.health * ally.current.maxHealth < ally.health * a.current.maxHealth) ally = a;
  }
  if (selfOk && ally && ally.health * unit.current.maxHealth < unit.health * ally.current.maxHealth) return tryMain() ?? trySelf();
  return trySelf() ?? tryMain();
}
'''
anchor = "function castable(span: SpanState, unit: ActorUnit, spell: KitSpell): boolean {"
patch('hunt.ts', anchor, LAB + anchor)
patch('hunt.ts', "  const slot = caster.healingSlot;\n", "  const slot = (caster as any).__slotOverride ?? caster.healingSlot;\n")
patch('hunt.ts', "  const before = target.health;\n  target.health = Math.min(target.current.maxHealth, target.health + rolled);\n",
      "  const before = target.health;\n  target.health = Math.min(target.current.maxHealth, target.health + rolled);\n"
      "  if (__lab5()?.audit) { const a = __acc5(); a.healRolled += rolled; a.healApplied += target.health - before; if (target === caster) a.healSelf += 1; else a.healAlly += 1;\n"
      "    const t: any = target; if (t.__lastHealMs === span.nowMs) a.doubleHeal += 1; t.__lastHealMs = span.nowMs; }\n")
patch('hunt.ts', "    unit.health = Math.min(unit.current.maxHealth, unit.health + healed);\n",
      "    const __b5 = unit.health;\n    unit.health = Math.min(unit.current.maxHealth, unit.health + healed);\n"
      "    if (__lab5()?.audit) { const a = __acc5(); a.potRolled += healed; a.potApplied += unit.health - __b5; }\n")
# Mana Potion: regra alternativa (HIPÓTESE de produto) — também bebe quando a mana não paga o Healing Spell e a vida está no limiar dele.
patch('hunt.ts', "  if (max <= 0 || unit.mana * 100 > slot.thresholdPercent * max) return;\n",
      "  const __hs = unit.healingSlot;\n"
      "  const __cannotHeal = __lab5()?.manaPotRule === 'healCost' && !!__hs?.enabled && unit.mana < __hs.spell.mana && unit.health * 100 <= __hs.thresholdPercent * unit.current.maxHealth;\n"
      "  if (max <= 0 || (unit.mana * 100 > slot.thresholdPercent * max && !__cannotHeal)) return;\n")
patch('hunt.ts', "  if (unit.cooldowns.potionReadyAtMs > span.nowMs) return;\n  const max = maxManaOf(unit);\n",
      "  if (unit.cooldowns.potionReadyAtMs > span.nowMs) {\n"
      "    if (__lab5()?.audit) { const m = maxManaOf(unit); if (m > 0 && unit.mana * 100 <= slot.thresholdPercent * m) __acc5().manaPotBlocked += 1; }\n"
      "    return;\n  }\n  const max = maxManaOf(unit);\n")
# Support: piso ANTES do gatilho
patch('hunt.ts', "  if (!castable(span, unit, slot.spell)) return;\n  if (!fires(",
      "  if (!castable(span, unit, slot.spell)) return;\n"
      "  if (__lab5()?.supportReserve === 'heal' && unit.healingSlot?.enabled && unit.mana - slot.spell.mana < unit.healingSlot.spell.mana) return;\n"
      "  if (!fires(")
# Attack: piso (RIP-0014)
patch('hunt.ts', "  if (!castable(span, unit, spell)) return;\n  const index = choose();",
      "  if (!castable(span, unit, spell)) return;\n  {\n    const r = __lab5()?.reserve;\n    if (r !== undefined) {\n"
      "      const sec = __lab5()?.second?.[unit.id] ?? __lab5()?.second?.['*'];\n"
      "      const healCost = Math.max(unit.healingSlot?.enabled ? unit.healingSlot.spell.mana : 0, sec ? sec.spell.mana : 0);\n"
      "      const floor = r === 'heal' ? healCost : Math.ceil((maxManaOf(unit) * r) / 100);\n"
      "      if (unit.mana - spell.mana < floor) return;\n    }\n  }\n  const index = choose();")
patch('hunt.ts', "    healed = castHealing(span, unit, heal);\n", "    healed = __castHealingLab(span, unit, heal);\n")

# party-hunt.ts: ASSIST_FRONTLINE (RIP-0001)
old_ch = """function chooserFor(run: PartyRun, s: number): () => number {
  const { span } = run;
  const unit = run.units[s]!;
  return () =>
    selectTarget(run.tactics[s]!.targetSelection, span.creatures, (index) =>
      inReachOf(span, unit, index),
    );
}"""
new_ch = """function chooserFor(run: PartyRun, s: number): () => number {
  const { span } = run;
  const unit = run.units[s]!;
  const own = (): number =>
    selectTarget(run.tactics[s]!.targetSelection, span.creatures, (index) =>
      inReachOf(span, unit, index),
    );
  const A = (globalThis as any).__exp05?.assist;
  if (!A || s === 0) return own;
  return () => {
    if (!isActive(run, 0)) return own();
    const ok = (t: number): boolean => t >= 0 && span.creatures[t]!.health > 0 && inReachOf(span, unit, t);
    const s2 = (run as any).__s2pick;
    const t1 = s2 && s2.tick === span.tick ? s2.idx : -1;
    const t2 = selectTarget(run.tactics[0]!.targetSelection, span.creatures, (index) => inReachOf(span, run.units[0]!, index));
    const t = A === 'r1' ? t1 : t2;
    if ((globalThis as any).__exp05?.audit) {
      const a = (globalThis as any).__exp05acc ??= {}; a.assistCalls = (a.assistCalls ?? 0) + 1;
      const pick1 = ok(t1) ? t1 : own(); const pick2 = ok(t2) ? t2 : own();
      if (pick1 !== pick2) a.assistDiffer = (a.assistDiffer ?? 0) + 1;
      if (ok(t)) a.assistUsedFront = (a.assistUsedFront ?? 0) + 1;
    }
    return ok(t) ? t : own();
  };
}"""
patch('party-hunt.ts', old_ch, new_ch)
patch('party-hunt.ts', "    const chosen = chooserFor(run, s)();\n    actorAttack(run.span, unit, chosen);\n",
      "    const chosen = chooserFor(run, s)();\n    if (s === 0) (run as any).__s2pick = { tick: run.span.tick, idx: chosen };\n    actorAttack(run.span, unit, chosen);\n")
print('ok exp05-1')
