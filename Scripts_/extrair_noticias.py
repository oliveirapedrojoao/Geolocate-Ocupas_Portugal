"""Extrai as notícias (window.N) do index.html do site Memórias Impressas da Autogestão.

O site define a lista em vários blocos (window.N = [...] seguido de window.N.push(...)),
por isso o trecho entre «window.N =» e «window.EN =» é avaliado com Node.js.

Uso: python scripts/extrair_noticias.py [caminho/para/index.html]
Saída: build/work_N.json
"""
import json, os, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'fontes', 'site_index.html')
html = open(src, encoding='utf-8').read()
a = html.index('window.N =')
b = html.index('window.EN', a)
js = 'var window = {};\n' + html[a:b] + '\nprocess.stdout.write(JSON.stringify(window.N));'
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as t:
    t.write(js)
try:
    out = subprocess.run(['node', t.name], capture_output=True, text=True, check=True).stdout
finally:
    os.unlink(t.name)
N = json.loads(out)
os.makedirs(os.path.join(ROOT, 'build'), exist_ok=True)
json.dump(N, open(os.path.join(ROOT, 'build', 'work_N.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print(len(N), 'notícias extraídas')
