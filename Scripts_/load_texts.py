import openpyxl, json, re, unicodedata, difflib, sys
import os as _os
_ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
def _p(*a): return _os.path.join(_ROOT, *a)
D=_p('fontes', 'Dados') + _os.sep
def norm(s):
    s = unicodedata.normalize('NFKD', str(s or '')).encode('ascii','ignore').decode().lower()
    s = re.sub(r'\(continua[^)]*\)|continuacao[^)]*', ' ', s)
    return re.sub(r'[^a-z0-9 ]+',' ', s).split()
MONTHS={'maio':5,'junho':6,'julho':7,'agosto':8,'setembro':9,'outubro':10,'novembro':11,'dezembro':12}
def month(v):
    if v is None: return None
    try: return int(float(v))
    except: return MONTHS.get(str(v).strip().lower())
recs=[]
def load(fn, sheet_cols, src, cat):
    wb=openpyxl.load_workbook(D+fn, read_only=True, data_only=True)
    ws=wb.worksheets[0]
    rows=list(ws.iter_rows(values_only=True)); hdr=[str(h).strip() if h else '' for h in rows[0]]
    for r in rows[1:]:
        d=dict(zip(hdr,r))
        title=d.get('Título da Notícia'); 
        if not title: continue
        txt=d.get(sheet_cols) or ''
        if src=='OC' and not txt: txt=d.get('Texto Extraído V1') or ''
        recs.append(dict(file=fn,src=src,cat=cat,title=str(title),day=d.get('Dia'),mon=month(d.get('Mês')),page=d.get('Página'),num=d.get('Número'),text=str(txt)))
load('Notícias Extraídas Diário de Lisboa.xlsx','Texto Extraído','DL','Ocupação')
load('Notícias Extraídas Greves Parciais - Diário de Lisboa.xlsx','Texto Extraído','DL','Greve Parcial')
load('Notícias Extraídas de Greves Totais - Diário de Lisboa.xlsx','Texto Extraído','DL','Greve Total')
load('Notícias Extraídas Outros Casos - Diário de Lisboa.xlsx','Texto Extraído','DL','Outros casos')
load('Texto extraído Notícias Combate.xlsx','Texto das Notícias','OC','?')
print(len(recs),'records with title')
from collections import Counter; print(Counter((r['file'][:30]) for r in recs))
json.dump(recs, open(_p('build', 'work_texts.json'),'w'), ensure_ascii=False, default=str)
