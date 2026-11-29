# Lê os arquivos-fonte f4 da Bíblia Livre e monta o texto corrido de cada versículo.
import os, re, unicodedata
AUX = ('adaptac', 'skandalizo', 'partes', 'progresso')
def norm(t):
    t = unicodedata.normalize('NFC', t).replace(' ', ' ')
    t = re.sub(r'\{[^}]*\}', '', t)               # marcadores de edição {tr|rp}
    t = re.sub(r'\s+', ' ', t).strip()
    return re.sub(r'\s+([,.;:!?])', r'\1', t)     # sem espaço antes de pontuação
def comparavel(t):
    return norm(re.sub('[\"“”‘’\']', '', t)).lower()
def carregar(pasta):
    versos = {}
    for f in sorted(os.listdir(pasta)):
        if not f.endswith('.txt') or any(a in f for a in AUX): continue
        linhas = open(os.path.join(pasta, f), encoding='utf-8-sig').read().split('\n')
        nome, atual, buf, pular, campo, apos_nota = None, None, [], 0, None, False
        def fechar():
            if atual: versos[atual] = ''.join(buf)
        for l in linhas:
            l = l.rstrip('\r')
            m = re.match(r'^\\(\*?)([a-z-]+)(?: (.*))?$', l)
            if m:
                fim, tag, arg = m.group(1) == '*', m.group(2), m.group(3)
                if tag == 'v':
                    fechar(); buf = []; pular = 0; apos_nota = False  # notas nunca passam de um versículo
                    mm = re.match(r'^[1-3]?[A-Za-z]+[ .](\d+)[.:](\d+)(?:-(\d+))?\s*$', arg or '')
                    if not nome or not mm: atual = None; continue
                    c, a, b = int(mm.group(1)), int(mm.group(2)), int(mm.group(3) or mm.group(2))
                    atual = (nome, c, a)
                    for extra in range(a + 1, b + 1): versos[(nome, c, extra)] = ''
                    continue
                if tag in ('fn', 'psalm-title', 'name-long', 'abbreviation', 'ubs-code'):
                    pular += -1 if fim else 1
                    if tag == 'fn' and fim: apos_nota = True; buf.append(' ')
                    continue
                if tag == 'name-short': campo = None if fim else 'nome'; continue
                # palavra acrescentada pelos tradutores: a fonte às vezes omite o espaço antes dela
                if tag == 'added' and not fim and not pular and buf and buf[-1] and not buf[-1][-1].isspace() and buf[-1][-1] not in '“"‘(': buf.append(' ')
                continue
            if campo == 'nome': nome = l.strip(); continue
            if pular or not atual: continue
            # nota de manuscritos escrita fora do \fn (ex.: "RP, TR, NA e SBL: temos")
            if apos_nota and re.match(r'^(RP|TR|NA|SBL|N4|BYZ)\b[^:]*:', l): apos_nota = False; continue
            # nota solta sem marcação no fim do versículo (ex.: Mt 5:44 "perseguem”. Comparar com Lucas 6:27,28")
            if re.search(r'Comparar com ', l): continue
            apos_nota = False
            buf.append(l)
        fechar()
    return versos
