import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonte import carregar, norm, comparavel
base = os.path.join(sys.argv[1], 'textos', 'f4')
F = {v: carregar(os.path.join(base, v)) for v in ('geral', 'tr', 'n4')}
d = json.load(open(sys.argv[2], encoding='utf-8'))
def oficial(ref, ed):
    m = re.match(r'^(.+) (\d+):(\d+)(?:-(\d+))?$', ref)
    l, c, a, b = m.group(1), int(m.group(2)), int(m.group(3)), int(m.group(4) or m.group(3))
    p = [F[ed].get((l, c, v)) for v in range(a, b + 1)]
    return None if None in p or not all(x.strip() for x in p) else norm(' '.join(p))
ok, dif = 0, []
for i, x in enumerate(d):
    alvo = comparavel(x['texto']); t = alvo.strip('…').strip()
    ofs = {ed: oficial(x['ref'], ed) for ed in ('tr', 'geral', 'n4')}
    if any(o and (comparavel(o) == alvo or ((x['texto'].startswith('…') or x['texto'].endswith('…')) and t in comparavel(o))) for o in ofs.values()):
        ok += 1
    else:
        dif.append({'n': i + 1, 'ref': x['ref'], 'arquivo': x['texto'], 'oficial': ofs['tr'] or ofs['geral']})
print(f'conferem: {ok}/{len(d)} · divergem: {len(dif)}')
json.dump(dif, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for x in dif: print(f"\n#{x['n']} {x['ref']}\n  - {x['arquivo']}\n  + {x['oficial']}")
