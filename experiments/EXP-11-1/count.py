"""EXP-11-1: contagem reproduzível dos achados (FINDINGS_INDEX.md) e dos status das RIPs (handoff/).
Uso: python3 -I experiments/EXP-11-1/count.py <raiz do laboratório>
Saída determinística (só depende dos arquivos lidos)."""
import collections, glob, os, re, sys
root = sys.argv[1]
rows = [[x.strip() for x in l.split('|')[1:-1]]
        for l in open(os.path.join(root, 'FINDINGS_INDEX.md'), encoding='utf-8') if l.startswith('| F-')]
ORDER = ['KEEP', 'IMPROVE', 'MISSING', 'INCOMPATIBLE', 'REQUIRES_EXPERIMENT',
         'PRODUCT_DECISION_REQUIRED', 'REQUIRES_DECISION']
def first_class(c):
    hits = [(c.find(k), k) for k in ORDER if k in c]
    return min(hits)[1] if hits else 'REGISTRO'
def nature(n):
    l = n.lower()
    if l.startswith('h'): return 'H'
    if l.startswith('infer') or l == 'i': return 'I'
    if 'infer' in l: return 'V+I'
    return 'V'
by_phase = collections.defaultdict(collections.Counter)
tot = collections.Counter(); nat = collections.Counter()
for r in rows:
    ph = r[0][:4]; k = first_class(r[3])
    by_phase[ph][k] += 1; tot[k] += 1; nat[nature(r[2])] += 1
print('achados', len(rows))
print('classe (primeira citada na célula)', dict(sorted(tot.items())))
print('natureza', dict(sorted(nat.items())))
for ph in sorted(by_phase): print(ph, dict(sorted(by_phase[ph].items())))
st = {}
for f in sorted(glob.glob(os.path.join(root, 'handoff', 'RIP-00*.md'))):
    s = open(f, encoding='utf-8').read()
    m = re.search(r'^\| Status \| (.*)$', s, re.M)
    v = re.findall(r'`([A-Z_]+)`', m.group(1))
    st[os.path.basename(f)[:8]] = v[0] if v else '?'
for k, v in st.items(): print(k, v)
print('status', dict(sorted(collections.Counter(st.values()).items())))
