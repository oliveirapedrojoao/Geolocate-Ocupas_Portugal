"""Gera os dados abertos (CSV e GeoJSON) a partir de data/dados.json.

Uso: python scripts/dados_abertos.py
Saída: dados-abertos/casos.csv, dados-abertos/casos.geojson, dados-abertos/noticias.csv
"""
import csv, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(os.path.join(ROOT, 'data', 'dados.json'), encoding='utf-8'))
OUT = os.path.join(ROOT, 'dados-abertos'); os.makedirs(OUT, exist_ok=True)
FORMS = {'oc': 'Ocupação / autogestão', 'gt': 'Greve total', 'gp': 'Greve parcial', 'ag': 'Ameaça de greve',
         'ct': 'Comissão de trabalhadores', 'pl': 'Participação nos lucros', 'ou': 'Outros casos'}
PREC = {'tabela': 'coordenadas da tabela de empresas', 'local': 'local identificado (edifício, rua ou praça)',
        'localidade': 'localidade indicada nas notícias', 'inferida': 'localidade inferida',
        'cidade': 'só a cidade (ponto aproximado)', None: 'sem localização'}
JN = {'DL': 'Diário de Lisboa', 'OC': 'O Combate'}
CASE = {c['k']: c for c in D['cases']}

with open(os.path.join(OUT, 'casos.csv'), 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f)
    w.writerow(['id', 'nome', 'setor', 'lat', 'lon', 'tipo_localizacao', 'formas_de_luta', 'n_noticias', 'primeira_data', 'ultima_data',
                'trabalhadores', 'ids_noticias', 'id_tabela_empresas', 'nota'])
    for c in D['cases']:
        w.writerow([c['k'], c['n'], c['s'], c['lat'] if c['lat'] is not None else '', c['lon'] if c['lon'] is not None else '',
                    PREC[c['p']], '; '.join(FORMS[x] for x in c['f']), len(c['news']), c['d0'] or '', c['d1'] or '',
                    c['w'] or '', ' '.join(map(str, c['news'])), ' '.join(str(x['id']) for x in c['csv']),
                    ' '.join(filter(None, [c['note']] + [x['nota'] for x in c['csv']]))])

feats = [{'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [c['lon'], c['lat']]},
          'properties': {'id': c['k'], 'nome': c['n'], 'setor': c['s'], 'tipo_localizacao': PREC[c['p']],
                         'formas_de_luta': '; '.join(FORMS[x] for x in c['f']), 'n_noticias': len(c['news']),
                         'primeira_data': c['d0'], 'ultima_data': c['d1'], 'trabalhadores': c['w'],
                         'ids_noticias': ' '.join(map(str, c['news']))}}
         for c in D['cases'] if c['lat'] is not None]
json.dump({'type': 'FeatureCollection', 'features': feats}, open(os.path.join(OUT, 'casos.geojson'), 'w', encoding='utf-8'), ensure_ascii=False)

with open(os.path.join(OUT, 'noticias.csv'), 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f)
    w.writerow(['id_omeka', 'titulo', 'data', 'data_fim', 'data_apresentada', 'jornal', 'numero', 'pagina', 'forma_de_luta',
                'palavras_chave', 'ids_casos', 'casos', 'sem_lugar_unico', 'transcricao_integral', 'url_omeka'])
    for n in D['news']:
        w.writerow([n['id'], n['t'], n['k'], n['k2'] or '', n['d'], JN[n['j']], n['num'] or '', n['pg'] or '', FORMS[n['c']], n['kw'],
                    ' '.join(n['cs']), '; '.join(CASE[k]['n'] for k in n['cs']), n['np'] or '', 'sim' if n['ft'] else 'não',
                    D['meta']['omeka'] + str(n['id'])])
print(len(D['cases']), 'casos,', len(feats), 'com coordenadas,', len(D['news']), 'notícias')
