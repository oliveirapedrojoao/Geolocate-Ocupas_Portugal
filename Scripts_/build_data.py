# Build the map's data files from the project sources.
import json, re, sys, unicodedata, difflib, collections, datetime
import openpyxl
import os as _os
_ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
def _p(*a): return _os.path.join(_ROOT, *a)
sys.path.insert(0, _os.path.dirname(__file__))
import cases_def as C
from geocode import nom

N = json.load(open(_p('build', 'work_N.json')))
R = json.load(open(_p('build', 'work_texts.json')))
XLSX = _p('fontes', 'Empresas_Ocupadas_ATUAL.xlsx')
OUT = _p('data') + _os.sep

# ---------- GeoNames
GN = {}
for line in open(_p('build', 'geo', 'PT.txt'), encoding='utf-8'):
    f = line.split('\t'); GN[int(f[0])] = (float(f[4]), float(f[5]), f[1])
LX_C = (38.71390, -9.13940)   # Rossio
PO_C = (41.14610, -8.61080)   # Aliados

# ---------- sector labels
SECT = {
 'Extrativas, Vidros e Cimentos': 'Extrativas, vidros e cimentos', 'Quimicas e do Petroleo': 'Químicas e petróleo',
 'Metalurgicas e Metalomecanicas': 'Metalurgia e metalomecânica', 'Material Eletrico e de Transportes': 'Material elétrico e de transportes',
 'Produtoras de Meios de Consumo': 'Bens de consumo', 'Vesturario': 'Têxtil e vestuário', 'Graficas': 'Gráficas e imprensa',
 'Gráficas': 'Gráficas e imprensa', 'Laboratórios': 'Laboratórios farmacêuticos', 'Construçao e Obras Públicas': 'Construção e obras públicas',
 'Comercio': 'Comércio', 'Transportes e Comunicacoes': 'Transportes e comunicações', 'Servicos': 'Serviços',
 'Banca e Seguros': 'Banca e seguros', 'Servicos Prestados as Empresas': 'Serviços às empresas',
 'Eletrecidade. Gás e Água': 'Eletricidade, gás e água', 'Alimentares': 'Alimentares', 'Mobiliário': 'Mobiliário',
 'Sindicatos e associações': 'Sindicatos e associações', 'Administração e previdência': 'Administração e previdência',
 'Ensino e cultura': 'Ensino e cultura', 'Agricultura e pescas': 'Agricultura e pescas', '': 'Sem classificação',
}
def sect(s): return SECT[re.sub(r'\s+', ' ', (s or '')).strip()]

# ---------- company table
wb = openpyxl.load_workbook(XLSX, data_only=True)
ws = wb['Ocupações_']
FORMCOL = {6: 'ct', 7: 'gp', 8: 'pl', 9: 'oc', 10: 'ag', 11: 'gt'}
csv = {}
for r in list(ws.iter_rows(values_only=True))[1:]:
    if r[0] is None: continue
    i = int(r[0]); fx = C.CSV_FIX.get(i, {})
    def num(v):
        try: return float(str(v).strip().rstrip(','))
        except: return None
    lat, lon = num(r[2]), num(r[3])
    lat = fx.get('lat', lat); lon = fx.get('lon', lon)
    prec = 'tabela' if lat is not None else None
    if 'gn' in fx: lat, lon, _ = GN[fx['gn']]; prec = fx['prec']
    if 'nom' in fx: g = nom(fx['nom'])[0]; lat, lon = g['lat'], g['lon']; prec = fx['prec']
    if 'prec' in fx and prec: prec = fx['prec']
    def day(v):
        if isinstance(v, datetime.datetime): return v.day
        try: return int(v)
        except: return 0
    mes = (r[14] or '').strip().upper()
    m0 = 4 if mes == 'ABRIL' else 5
    ini, fim = day(r[15]), day(r[16])
    if i == 19: ini, fim = 11, 17
    d0 = f'1974-{m0:02d}-{ini:02d}' if ini else None
    m1 = 6 if (i == 19 or (fim and ini and fim < ini)) else m0
    d1 = f'1974-{m1:02d}-{fim:02d}' if fim else None
    w = r[4]
    try: w = int(w)
    except: w = None
    if w == 0: w = None
    forms = [FORMCOL[c] for c in FORMCOL if r[c] and str(r[c]).strip()]
    csv[i] = dict(id=i, nome=re.sub(r'\s+', ' ', str(r[1])).strip(), lat=lat, lon=lon, prec=prec, setor=sect(r[5]),
                  formas=forms, d0=d0, d1=d1, trab=w, nota=fx.get('note', ''))

# pre-25 de Abril sheet
pre = []
for r in list(wb['Pré_25_Abril'].iter_rows(values_only=True))[1:]:
    if not r[0]: continue
    pre.append(dict(nome=re.sub(r'\s+', ' ', str(r[1])).strip(), part=r[4], env=r[5], ano=r[6], forma=r[9]))
PRE_LINK = {'Applied Magnetics': 'applied', 'Standard Eléctrica (Antigas instalações)': 'standard',
            'sorefame — Sociedades Reunidas de Fabricações Metálicas sarl': 'sorefame', 'Melka Confeccoes, Lda': 'csv-89',
            'Sociedade Estoril': 'csv-57', 'Metropolitano de Lisboa, sarl': 'metro', 'Petroquímica': 'petroquimica',
            'ucal - União das Cooperativas Abastecedoras de Leite de Lisboa': 'csv-19', 'Diário de Popular': 'csv-24',
            'Philips Porutguesa sarl': 'csv-118'}

# ---------- full texts: re-match with strict acceptance
def nt(s): return ' '.join(re.sub(r'[^a-z0-9 ]+', ' ', unicodedata.normalize('NFKD', str(s or '')).encode('ascii', 'ignore').decode().lower()).split())
def nti(s): s = nt(s); s = re.sub(r'^o ', '', s); return re.sub(r' p \d+.*$', '', s)
pairs = []
for a in N:
    nid, title, date, src, tp, kw, num_, page, ab, L, rel = a
    mm = re.match(r'(\d{4})/(\d{2})(?:/(\d{1,2}))?', date); mon = int(mm.group(2)); dd = int(mm.group(3)) if mm.group(3) else None
    for i, r in enumerate(R):
        if r['src'] != src: continue
        s1 = difflib.SequenceMatcher(None, nti(title), nti(r['title'])).ratio()
        s2 = difflib.SequenceMatcher(None, nt(ab)[:150], nt(r['text'])[:150]).ratio() if r['text'] and ab else 0
        exact = bool(L) and abs(len(r['text']) - L) <= 2
        sc = max(s1, s2) + (0.15 if (str(r['day']).split('.')[0] == str(dd) and r['mon'] == mon) else 0) + (0.3 if exact else 0)
        ok = (max(s1, s2) >= 0.72) or (exact and max(s1, s2) >= 0.45)
        pairs.append((sc, nid, i, ok))
BAD_TEXT = {67111, 67147}  # spreadsheet rows whose text belongs to another news item
pairs.sort(reverse=True)
TXT = {}; usedR = set(); seen = set()
for sc, nid, i, ok in pairs:
    if nid in seen or i in usedR: continue
    if not ok: continue
    seen.add(nid); usedR.add(i)
    if nid in BAD_TEXT: continue
    TXT[nid] = R[i]['text']

def tidy(t):
    t = (t or '').replace('\r', '')
    t = re.sub(r'([a-záéíóúâêôãõçà»”\)]{3,}[.!?:])(?=[«“A-ZÁÉÍÓÚÂÊÔÃÕÇ—])', r'\1\n\n', t)
    t = re.sub(r'(?<=[^\s\n])(—\s)', r'\n\n\1', t)
    t = re.sub(r'[ \t]+', ' ', t); t = re.sub(r'\n\s*\n+', '\n\n', t)
    return t.strip()

# ---------- cases
def resolve(loc):
    if loc is None: return None, None
    k = loc[0]
    if k == 'csv':
        c = csv[loc[1]]; return (c['lat'], c['lon']) if c['lat'] is not None else (None, None)
    if k == 'gn': lat, lon, _ = GN[loc[1]]; return lat, lon
    if k == 'nom': g = nom(loc[1])[0]; return g['lat'], g['lon']
    if k == 'xy': return loc[1], loc[2]
    if k == 'lx': return LX_C
    if k == 'po': return PO_C

cases = {}
for key, (name, sector, loc, prec, csv_ids, note, aliases) in C.CASES.items():
    if key == 'leixoes': loc, prec = ('xy', 41.1858, -8.7010), 'local'
    lat, lon = resolve(loc)
    cases[key] = dict(k=key, n=name, s=sect(sector), lat=lat, lon=lon, p=prec if lat is not None else None,
                      note=note, al=aliases, csv=[csv[i] for i in csv_ids], news=[], pre=[])
linked_csv = {i for v in C.CASES.values() for i in v[4]}
for i, c in csv.items():
    if i in linked_csv: continue
    nm = c['nome']; nm = nm[0].upper() + nm[1:]
    cases[f'csv-{i}'] = dict(k=f'csv-{i}', n=nm, s=c['setor'], lat=c['lat'], lon=c['lon'], p=c['prec'], note=c['nota'], al=[], csv=[c], news=[], pre=[])
for p in pre:
    k = PRE_LINK.get(p['nome'])
    if k: cases[k]['pre'].append(p)
    else:
        kk = 'pre-' + re.sub(r'[^a-z0-9]+', '-', nt(p['nome']))[:30].strip('-')
        nm = p['nome'][0].upper() + p['nome'][1:]
        cases[kk] = dict(k=kk, n=nm, s='Sem classificação', lat=None, lon=None, p=None, note='Luta anterior ao 25 de Abril, registada na folha «Pré_25_Abril»; sem localização.', al=[], csv=[], news=[], pre=[p])

# ---------- news
CAT = {'Ocupação': 'oc', 'Greve Total': 'gt', 'Greve Parcial': 'gp', 'Outros casos': 'ou'}
MES = ['', 'jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.']
MESL = ['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
def fmt_date(d):
    m = re.match(r'(\d{4})/(\d{2})(?:/(\d{1,2}))?(?:\s*a\s*(\d{4})/(\d{2})/(\d{1,2}))?', d)
    y, mo, da = int(m.group(1)), int(m.group(2)), m.group(3)
    key = f'{y}-{mo:02d}-{int(da) if da else 1:02d}'
    if not da: return f'{MESL[mo]} de {y}', key, None
    if m.group(4):
        mo2, da2 = int(m.group(5)), int(m.group(6))
        disp = f'{int(da)}–{da2} {MES[mo]} {y}' if mo2 == mo else f'{int(da)} {MES[mo]} – {da2} {MES[mo2]} {y}'
        return disp, key, f'{y}-{mo2:02d}-{da2:02d}'
    return f'{int(da)} {MES[mo]} {y}', key, None

news = []; texts = {}
for a in N:
    nid, title, date, src, tp, kw, num_, page, ab, L, rel = a
    disp, key, key2 = fmt_date(date)
    cs = C.LINKS[nid]
    t = TXT.get(nid)
    if t: texts[nid] = tidy(t)
    news.append(dict(id=nid, t=title, d=disp, k=key, k2=key2, j=src, c=CAT[tp], kw=kw, num=num_, pg=page,
                     ab=ab, L=L, rel=rel, cs=cs, np=C.NOPLACE.get(nid), ft=bool(t)))
    for ck in cs: cases[ck]['news'].append(nid)
news.sort(key=lambda x: (x['k'], x['id']))
order = {x['id']: i for i, x in enumerate(news)}

# derived case attributes
for c in cases.values():
    c['news'].sort(key=lambda i: order[i])
    f = set()
    for x in c['csv']: f |= set(x['formas'])
    nn = [n for n in news if n['id'] in set(c['news'])]
    for n in nn: f.add(n['c'])
    c['f'] = sorted(f)
    ds = [n['k'] for n in nn] + [x['d0'] for x in c['csv'] if x['d0']]
    de = [n['k2'] or n['k'] for n in nn] + [x['d1'] or x['d0'] for x in c['csv'] if x['d0']]
    c['d0'] = min(ds) if ds else None; c['d1'] = max(de) if de else None
    ws_ = [x['trab'] for x in c['csv'] if x['trab']]
    c['w'] = max(ws_) if ws_ else None
    c['j'] = sorted({n['j'] for n in nn})

out_cases = sorted(cases.values(), key=lambda c: (-len(c['news']), c['n']))
meta = dict(gerado=datetime.date.today().isoformat(), n_news=len(news), n_cases=len(out_cases),
            n_texts=len(texts), omeka='https://projetos.dhlab.fcsh.unl.pt/s/memorias-impressas-da-autogestao/item/')
import os; os.makedirs(OUT, exist_ok=True)
json.dump(dict(meta=meta, cases=out_cases, news=news), open(OUT + 'dados.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump({str(k): v for k, v in texts.items()}, open(OUT + 'textos.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# report
cnt = collections.Counter(c['p'] for c in out_cases)
print('cases', len(out_cases), dict(cnt))
print('news', len(news), 'with full text', len(texts))
print('news by cat', collections.Counter(n['c'] for n in news))
print('cases with news', sum(1 for c in out_cases if c['news']))
print('located news', sum(1 for n in news if any(cases[k]['lat'] is not None for k in n['cs'])))
nofull = [(n['id'], n['t'][:50]) for n in news if not n['ft']]
print('no full text', len(nofull), nofull)
