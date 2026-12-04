# Gera cópias do motor do snapshot com uma variante do stepToward (só no laboratório).
import sys, shutil, os, re
src, dst, variant = sys.argv[1], sys.argv[2], sys.argv[3]
here = os.path.dirname(os.path.abspath(__file__))
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(src, dst)
p = os.path.join(dst, 'space.ts'); s = open(p).read()
i = s.index('export function stepToward(')
j = s.index('  /**\n   * MANHATTAN', i)          # depois do `if (goalIds.has(start)) return null;`
end = s.index('\n}\n', j) + 3                    # fim da função
OCC = "  return (at) => list.some((tile) => samePosition(tile, at));\n"
def occset(dst):
    q = os.path.join(dst, 'party-hunt.ts'); t = open(q).read()
    assert OCC in t
    # Índice exato: o mesmo conjunto de tiles, consultado por chave inteira (x, y, z) em vez de varrer a lista.
    t = t.replace(OCC, "  const keys = new Set<number>();\n  for (const tile of list) keys.add((tile.z * 65536 + tile.y) * 65536 + tile.x);\n  return (at) => keys.has((at.z * 65536 + at.y) * 65536 + at.x);\n", 1)
    open(q, 'w').write(t)
base_variant = variant
if variant.endswith('+occset'):
    variant = variant[:-len('+occset')]
if variant == 'occset':
    occset(dst); print('ok', base_variant); raise SystemExit(0)
if variant in ('heap-pure', 'heap-module', 'heap-mut'):
    body = open(os.path.join(here, 'heap-body.ts.txt')).read()
    scr = open(os.path.join(here, 'scratch-pure.ts.txt' if variant == 'heap-pure' else 'scratch-module.ts.txt')).read()
    if variant == 'heap-mut':
        # CONTROLE NEGATIVO: desempate final invertido (índice maior primeiro). Tem de divergir.
        body = body.replace('hid[i]! < hid[j]!', 'hid[i]! > hid[j]!')
        assert 'hid[i]! > hid[j]!' in body
    s = s[:j] + body + '\n' + scr + s[end:]
elif variant == 'hcache':
    # Só guarda a heurística por nó (Map por chamada); mantém a fronteira varrida.
    k = s.index('  const heuristic = (x: number, y: number) => {', j)
    k2 = s.index('  };\n', k) + 5
    s = s[:k2] + "  const __hc = new Map<number, number>();\n  const hOf = (node: number) => { let v = __hc.get(node); if (v === undefined) { v = heuristic(node % map.width, Math.floor(node / map.width)); __hc.set(node, v); } return v; };\n" + s[k2:]
    s = s.replace("      const f = nodeG + heuristic(node % map.width, Math.floor(node / map.width));", "      const f = nodeG + hOf(node);", 1)
    assert 'hOf(node)' in s
else:
    raise SystemExit('variante?')
open(p, 'w').write(s)
if base_variant.endswith('+occset'): occset(dst)
print('ok', base_variant)
