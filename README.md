# Ocupações 1974 — mapa das lutas

Mapa interativo de investigação sobre as **ocupações, greves totais e greves parciais** noticiadas no *Diário de Lisboa* e n'*O Combate* entre maio e dezembro de 1974. Cada caso está georreferenciado e ligado às notícias que o mencionam; cada notícia tem a transcrição integral (quando existe) e a ligação ao item digitalizado na coleção Omeka S do projeto [Memórias Impressas da Autogestão](https://oliveirapedrojoao.github.io/Mem-rias-Impressas-da-Autogest-o/).

- **237** notícias · **222** casos · **190** com coordenadas · **220** transcrições integrais
- Página inicial com entradas por forma de luta, jornal, cronologia e dossiers
- Mapa com filtros (forma de luta, jornal, setor, período), pesquisa no texto integral, linha do tempo semanal e dossier por caso
- Ligações diretas e partilháveis: `#mapa`, `#metodo`, `#caso-<id>`, `#noticia-<id>`

## Estrutura

```
index.html              página (HTML + CSS; o CSS do Leaflet está embutido)
app.js                  aplicação (vista inicial, mapa, filtros, leitor de notícias)
data/
  dados.json            casos e notícias (metadados) — carregado no arranque
  textos.json           transcrições integrais — carregado em segundo plano
  basemap.json          mapa de base vetorial (TopoJSON)
dados-abertos/
  casos.csv             um caso por linha, com coordenadas e tipo de localização
  casos.geojson         os 190 casos com coordenadas, para QGIS / ArcGIS
  noticias.csv          uma notícia por linha, com os casos associados e o URL Omeka
fontes/                 dados de partida (tabela de empresas, folhas de transcrição, projeto QGIS)
scripts/                pipeline em Python que gera data/ e dados-abertos/
build/work_geocache.json  cache das geocodificações (Nominatim) usadas na versão publicada
.nojekyll               impede o GitHub Pages de processar o site com Jekyll
```

## Ver localmente

O site carrega os dados com `fetch`, que os browsers bloqueiam quando se abre o `index.html` diretamente do disco (`file://`). Use um servidor local:

```bash
cd ocupacoes-1974
python -m http.server 8000
# abrir http://localhost:8000
```

## Publicar no GitHub Pages

1. Crie um repositório (por exemplo `ocupacoes-1974`) e carregue **todo o conteúdo desta pasta**, mantendo as subpastas (`data/`, `dados-abertos/`, …). Pela interface web basta arrastar os ficheiros e pastas para *Add file → Upload files*; nenhum ficheiro passa o limite de 25 MB.
2. Em *Settings → Pages*, escolha *Deploy from a branch*, ramo `main`, pasta `/ (root)`.
3. Ao fim de um ou dois minutos o mapa fica em `https://<utilizador>.github.io/ocupacoes-1974/`.

O site não precisa de compilação. As bibliotecas vêm de CDN: Leaflet 1.9.4, Leaflet.markercluster 1.5.3 e topojson-client 3.0.2 (cdnjs), e os tipos de letra Abril Fatface, Chivo, Courier Prime e Spectral (Google Fonts, licença SIL Open Font License).

## Dados abertos

| Ficheiro | Conteúdo |
|---|---|
| `casos.csv` | `id`, `nome`, `setor`, `lat`, `lon`, `tipo_localizacao`, `formas_de_luta`, `n_noticias`, `primeira_data`, `ultima_data`, `trabalhadores`, `ids_noticias`, `id_tabela_empresas`, `nota` |
| `casos.geojson` | os mesmos casos, só os que têm coordenadas (WGS84) |
| `noticias.csv` | `id_omeka`, `titulo`, `data`, `data_fim`, `data_apresentada`, `jornal`, `numero`, `pagina`, `forma_de_luta`, `palavras_chave`, `ids_casos`, `casos`, `sem_lugar_unico`, `transcricao_integral`, `url_omeka` |

Os CSV estão em UTF-8, separados por vírgulas. `ids_noticias` e `ids_casos` separam vários valores com espaços.

## Método, em resumo

- **Notícias**: lista e metadados extraídos do site *Memórias Impressas da Autogestão*; transcrições das folhas de cálculo do projeto (`fontes/Dados`). Duas linhas das folhas têm o texto de outra notícia (67111 tem o texto da Celulose do Tejo; 67147 tem um texto sobre o setor elétrico) e por isso ficaram sem transcrição.
- **Casos**: a tabela de empresas ocupadas (`fontes/Empresas_Ocupadas_ATUAL.xlsx`) foi cruzada com os casos citados nas notícias. Os casos sem linha na tabela foram localizados pelas próprias notícias, com o GeoNames e o Nominatim.
- **Tipo de localização**, visível em cada dossier: coordenadas da tabela · local identificado (edifício, rua ou praça) · localidade indicada nas notícias · localidade inferida · só a cidade (ponto aproximado, desenhado a tracejado e afastado em espiral para não se sobrepor).
- **Correções à tabela** (latitude da Olaio, vírgula da Sorefame, datas da UCAL e outras) estão em `scripts/cases_def.py` (`CSV_FIX`) e são explicadas no separador *Método* do site. Onde a tabela e as notícias apontam lugares diferentes (Timex, ITT, Petroquímica, Siderurgia), mantiveram-se as coordenadas da tabela e o desacordo fica anotado no caso.

## Regenerar os dados

Requer Python 3.10+, `pip install -r requirements.txt` e Node.js (só para ler a lista de notícias do site de origem).

```bash
python scripts/extrair_noticias.py      # fontes/site_index.html  → build/work_N.json
python scripts/load_texts.py            # fontes/Dados/*.xlsx      → build/work_texts.json
python scripts/build_data.py            # → data/dados.json, data/textos.json
python scripts/dados_abertos.py         # → dados-abertos/*
```

`build_data.py` usa também o ficheiro do GeoNames para Portugal: descarregue `PT.zip` de <https://download.geonames.org/export/dump/> e coloque o `PT.txt` em `build/geo/`. O gazetteer dos casos (nomes, localizações, ligações às notícias) está em `scripts/cases_def.py`. `scripts/geocode.py` só volta a consultar o Nominatim para lugares que não estejam em `build/work_geocache.json`.

Com estes passos, os ficheiros `data/dados.json` e `data/textos.json` saem idênticos aos publicados (exceto a data de geração).

### Mapa de base (opcional)

`data/basemap.json` já está incluído. Para o refazer:

1. Descarregue para `build/basemap/raw/` os ficheiros do Natural Earth 1:10m `ne_10m_admin_0_countries`, `ne_10m_admin_1_states_provinces` e `ne_10m_rivers_lake_centerlines` em GeoJSON, com os nomes `ne10_admin0.geojson`, `ne10_admin1.geojson` e `ne10_rivers.geojson`.
2. Descarregue os extratos OpenStreetMap de Lisboa e do Porto do BBBike (<https://download.bbbike.org/osm/bbbike/>) e extraia as camadas:
   ```bash
   python scripts/pbf_extract.py Lisbon.osm.pbf lx -9.235,38.685,-9.085,38.800
   python scripts/pbf_extract.py Porto.osm.pbf po
   ```
3. Instale `npm install -g mapshaper osmtogeojson` e corra `python scripts/build_basemap.py`.
4. `python scripts/mapa_capa.py` gera o desenho de Lisboa da página inicial (constante `MINI` em `app.js`).

## Licenças e créditos

- Notícias, transcrições e metadados: projeto *Memórias Impressas da Autogestão*, de João Pedro Oliveira, sob [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Fontes: *Diário de Lisboa* (Casa Comum / Fundação Mário Soares e Maria Barroso) e *O Combate* (Biblioteca Nacional de Portugal).
- Mapa de base: © contribuidores do [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL), [Natural Earth](https://www.naturalearthdata.com/) (domínio público) e [GeoNames](https://www.geonames.org/) (CC BY 4.0). Geocodificação com o Nominatim (dados OSM, ODbL).

## Como citar

Oliveira, João Pedro (2026). *Ocupações 1974: mapa das lutas*. Memórias Impressas da Autogestão [mapa interativo]. Notícias do *Diário de Lisboa* e d'*O Combate*, maio a dezembro de 1974.
