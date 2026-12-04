# EXP-04-2: cópia do motor do snapshot (112a753f) com duas coisas do LABORATÓRIO no hunt.ts, lidas de
# globalThis.__exp042 a cada chamada (desligadas = motor idêntico ao base, provado por sha):
#  reserve — o Attack Spell só é lançado se a mana DEPOIS do lançamento ficar >= um piso:
#            'heal' = o custo do Healing Spell configurado (0 sem ele); um número N = N% da mana máxima.
#            (No GI de hoje o Attack Spell não tem piso: `castable` = cooldown e mana >= custo.)
#  audit   — soma, sem mudar nada, o dano e o excesso (dano além da vida que a criatura tinha) do golpe
#            corpo a corpo e do Attack Spell em globalThis.__exp042acc.
# Uso: python3 make.py <motor-fonte> <destino>
import sys, shutil, os
src, dst = sys.argv[1], sys.argv[2]
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(src, dst)
p = os.path.join(dst, 'hunt.ts'); s = open(p).read()
LAB = '''
// ── EXP-04-2 (laboratório) ─────────────────────────────────────────────────
const __lab42 = (): { reserve?: 'heal' | number; audit?: boolean } | undefined => (globalThis as any).__exp042;
function __aud42(kind: 'melee' | 'spell', damage: number, healthBefore: number): void {
  if (!__lab42()?.audit) return;
  const a: any = ((globalThis as any).__exp042acc ??= { melee: 0, meleeOver: 0, meleeHits: 0, spell: 0, spellOver: 0, spellHits: 0 });
  a[kind] += damage; a[kind + 'Over'] += Math.max(0, damage - Math.max(0, healthBefore)); a[kind + 'Hits'] += 1;
}
'''
anchor = "function castable(span: SpanState, unit: ActorUnit, spell: KitSpell): boolean {"
assert s.count(anchor) == 1
s = s.replace(anchor, LAB + anchor, 1)
old = "  if (!castable(span, unit, spell)) return;\n  const index = choose();"
assert s.count(old) == 1
s = s.replace(old, """  if (!castable(span, unit, spell)) return;
  {
    const r = __lab42()?.reserve;
    if (r !== undefined) {
      const floor = r === 'heal' ? (unit.healingSlot?.enabled ? unit.healingSlot.spell.mana : 0) : Math.ceil((maxManaOf(unit) * r) / 100);
      if (unit.mana - spell.mana < floor) return;
    }
  }
  const index = choose();""", 1)
old_m = "  const healthBefore = target.health;\n  target.health -= damage;\n"
assert s.count(old_m) == 1
s = s.replace(old_m, old_m + "  __aud42('melee', damage, healthBefore);\n", 1)
old_s = "  span.events.push({ tick: span.tick, kind: 'cast', spell: spell.key, mana: spell.mana });\n  target.health -= damage;\n"
assert s.count(old_s) == 1
s = s.replace(old_s, old_s + "  __aud42('spell', damage, healthBefore);\n", 1)
open(p, 'w').write(s)
print('ok exp042')
