{
'use strict';
/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const FORMS = {
  oc: { l: 'Ocupação / autogestão', s: 'Ocupação', g: 'oc' }, gt: { l: 'Greve total', s: 'Greve total', g: 'gt' },
  gp: { l: 'Greve parcial', s: 'Greve parcial', g: 'gp' }, ag: { l: 'Ameaça de greve', s: 'Ameaça de greve', g: 'ot' },
  ct: { l: 'Comissão de trabalhadores', s: 'Comissão de trab.', g: 'ot' }, pl: { l: 'Participação nos lucros', s: 'Particip. lucros', g: 'ot' },
  ou: { l: 'Outros casos', s: 'Outros casos', g: 'ot' }
};
const ORDER = ['oc', 'gt', 'gp', 'ag', 'ct', 'pl', 'ou'];
const GROUPS = ['oc', 'gt', 'gp', 'ot'];
const GNAME = { oc: 'Ocupação / autogestão', gt: 'Greve total', gp: 'Greve parcial', ot: 'Outras formas' };
const PREC = {
  tabela: 'Coordenadas da tabela de empresas do projeto (Empresas_Ocupadas)',
  local: 'Local identificado (edifício, rua ou praça)',
  localidade: 'Localidade indicada nas notícias',
  inferida: 'Localidade inferida — as notícias não a indicam com clareza',
  cidade: 'Só se conhece a cidade — ponto aproximado, junto ao centro'
};
const NP = { tema: 'Reflexão / doutrina', internacional: 'Internacional', setor: 'Setor inteiro' };
const JN = { DL: 'Diário de Lisboa', OC: 'O Combate' };
const MES = ['', 'jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
const VIEWS = { pt: [[36.9, -9.6], [42.2, -6.1]], lx: [[38.69, -9.235], [38.80, -9.09]], am: [[38.48, -9.45], [38.95, -8.82]], po: [[41.0, -8.75], [41.45, -8.2]] };
let D, BM, CASE = {}, NEWS = {}, TX = null, map, cluster, layers = {}, markers = {}, sel = null, curNews = null;
const MINI = 'M410,0L397,14L388,32L385,33L387,34L385,40L386,42L383,41L384,45L381,54L377,56L376,60L374,60L376,62L372,66L365,82L359,121L360,134L357,143L358,160L355,160L358,161L359,164L357,181L359,191L357,202L354,204L357,204L353,205L352,211L355,212L355,212L352,211L348,226L343,233L345,233L337,256L307,289L293,296L276,299L271,297L259,299L256,303L236,305L237,307L259,304L250,308L232,312L229,310L231,307L226,312L190,320L190,317L178,322L178,320L176,320L177,322L172,324L166,321L161,323L158,322L160,320L153,315L152,317L157,321L147,315L142,317L143,320L139,313L131,310L101,308L81,313L73,311L60,317L55,325L54,323L52,326L55,326L48,327L38,337L25,340L24,338L23,344L19,350L21,352L15,354L20,354L18,356L11,355L9,359L0,352L0,0L410,0ZM586,0L575,21L553,38L545,49L544,48L539,60L533,56L530,37L528,40L523,31L521,31L514,12L515,5L517,3L518,6L520,0L586,0ZM597,163L591,167L596,161L599,160L597,160L594,162L599,155L588,167L586,162L590,162L593,160L583,160L583,156L586,153L599,152L594,150L599,149L596,148L599,143L594,141L600,137L599,134L588,132L590,131L588,130L590,126L595,127L598,124L593,112L590,113L592,111L591,106L586,109L587,105L591,105L588,100L586,103L582,103L580,99L578,101L581,98L587,101L580,86L575,85L576,83L575,82L572,83L573,79L568,77L564,68L555,68L562,61L558,62L560,56L556,60L559,53L561,53L559,52L554,62L550,63L554,58L552,57L553,58L549,63L547,62L549,61L547,61L548,55L553,56L548,54L550,50L556,52L550,49L554,43L559,41L561,46L560,38L568,33L568,34L572,35L573,35L568,32L578,27L589,0L600,0L600,163L597,163ZM419,498L419,490L421,493L420,490L422,479L418,471L411,464L415,452L415,444L404,432L396,433L398,418L396,406L385,399L380,402L374,400L377,391L370,383L369,390L365,391L368,393L374,392L372,394L362,392L363,391L359,387L360,385L357,390L362,392L359,393L356,391L356,385L382,374L381,370L386,371L385,368L387,371L389,370L382,364L405,355L406,349L403,342L408,339L413,351L422,348L424,352L432,348L429,353L432,361L429,364L430,376L434,377L435,380L433,383L437,385L442,376L444,376L442,385L446,393L448,392L445,382L448,381L449,376L447,368L449,366L451,368L449,366L448,368L450,368L449,371L451,370L450,371L450,372L451,370L453,369L456,369L458,369L458,369L457,371L458,369L453,369L453,373L457,372L454,374L456,376L462,367L465,370L460,371L461,378L462,375L472,381L478,378L480,380L479,378L480,377L492,394L502,397L503,403L503,396L500,392L492,388L492,384L495,383L493,379L495,373L493,369L489,365L479,366L476,364L479,342L486,330L492,329L493,335L494,333L502,339L495,343L500,346L505,339L499,332L508,328L513,332L525,333L529,343L527,346L533,345L531,340L533,336L529,329L531,327L530,319L537,312L553,314L567,332L570,328L562,324L556,311L551,308L547,311L531,303L529,306L531,299L524,301L523,297L523,304L510,301L505,303L505,306L499,307L488,302L487,309L485,309L484,301L455,307L452,306L452,303L442,309L439,308L440,311L438,312L437,310L436,315L436,311L433,315L432,323L422,327L420,324L425,283L430,275L440,266L482,252L483,250L480,251L477,245L479,242L497,229L537,214L549,200L546,198L549,200L576,189L600,191L600,500L419,498ZM180,500L161,456L141,426L138,427L140,425L136,423L135,418L130,418L133,415L128,407L125,408L128,406L123,402L123,397L109,383L105,385L107,384L105,380L100,380L107,379L109,374L113,373L112,375L120,374L123,370L118,361L120,360L125,370L132,358L138,356L138,354L142,354L138,356L144,359L183,352L191,348L198,350L226,348L248,341L267,331L276,330L276,336L272,344L278,337L273,348L276,345L270,355L277,345L282,346L270,359L276,359L268,361L270,364L273,363L270,365L271,366L275,364L271,366L272,369L277,366L273,369L276,369L274,372L282,374L283,363L283,374L287,379L287,385L310,397L340,401L344,406L340,406L334,410L337,407L333,410L333,407L329,413L328,408L327,411L329,414L323,414L325,413L318,412L319,410L316,409L320,407L315,408L317,411L305,396L297,395L293,401L295,398L294,401L296,399L305,403L298,402L295,406L291,405L295,406L292,410L296,413L293,412L293,417L282,413L284,410L280,412L278,414L279,419L284,417L285,421L300,423L301,418L304,417L307,422L324,429L322,430L325,434L323,437L325,443L331,450L333,459L335,459L338,447L335,438L336,422L334,419L336,415L340,413L345,415L345,412L349,415L348,412L351,412L346,408L352,408L358,413L372,414L378,406L372,415L377,420L369,418L363,428L379,420L383,429L385,428L384,429L386,429L384,430L388,437L398,450L394,460L396,458L394,460L397,463L397,458L400,467L400,465L403,466L402,469L405,475L410,476L407,480L419,500L180,500ZM503,4L465,8L462,5L463,0L511,0L503,4ZM433,20L425,44L418,50L412,49L409,56L403,58L404,60L398,64L398,67L394,63L391,65L376,84L376,89L372,90L376,70L394,41L402,17L408,7L413,7L411,5L421,0L444,0L433,20Z';
const st = { forms: new Set(ORDER), j: '', s: '', only: false, q: '', words: [], t0: null, t1: null, tab: 'casos', sort: 'news' };

const toast = m => { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', 2200); };
const mainForm = c => ORDER.find(f => c.f.includes(f)) || 'ou';
const grp = f => FORMS[f].g;
const groupsOf = c => GROUPS.filter(g => c.f.some(f => grp(f) === g));
const fmtD = k => { if (!k) return ''; const [y, m, d] = k.split('-'); return `${+d} ${MES[+m]} ${y}`; };
const fmtMY = k => { const [y, m] = k.split('-'); return `${MES[+m]} ${y}`; };
const period = (a, b) => !a ? '' : (a === b || !b) ? fmtD(a) : (a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8)}–${+b.slice(8)} ${MES[+a.slice(5, 7)]} ${a.slice(0, 4)}` : `${fmtD(a)} – ${fmtD(b)}`);
const nwords = n => n === 1 ? '1 notícia' : `${n} notícias`;
const placeOf = c => c.lat == null ? 'Sem localização' : (c.p === 'cidade' ? (c.lat > 40 ? 'Porto (aprox.)' : 'Lisboa (aprox.)') : '');

/* highlight words (accent-insensitive) inside escaped text */
function hl(text, words) {
  text = String(text || '');
  if (!words.length) return esc(text);
  const f = fold(text); const rs = [];
  words.forEach(w => { let i = 0; while ((i = f.indexOf(w, i)) > -1) { rs.push([i, i + w.length]); i += w.length; } });
  if (!rs.length) return esc(text);
  rs.sort((a, b) => a[0] - b[0]); const m = [];
  rs.forEach(r => { const l = m[m.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else m.push([...r]); });
  let o = '', p = 0; m.forEach(([a, b]) => { o += esc(text.slice(p, a)) + '<mark>' + esc(text.slice(a, b)) + '</mark>'; p = b; });
  return o + esc(text.slice(p));
}
function snippet(text, words, len = 220) {
  const f = fold(text); let i = -1;
  for (const w of words) { i = f.indexOf(w); if (i > -1) break; }
  if (i < 0) return null;
  const a = Math.max(0, i - 70), s = text.slice(a, a + len).replace(/\s+/g, ' ');
  return (a > 0 ? '…' : '') + s + (a + len < text.length ? '…' : '');
}

/* ================= data loading ================= */
async function getJSON(url, onp) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  if (!r.body || !onp) return r.json();
  const rd = r.body.getReader(); const ch = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); n += value.length; onp(n); }
  const b = new Uint8Array(n); let o = 0; ch.forEach(c => { b.set(c, o); o += c.length; });
  return JSON.parse(new TextDecoder().decode(b));
}
const EXPECT = 1650000; let got = { a: 0, b: 0 };
const prog = () => { $('#lbar').style.width = Math.min(100, (got.a + got.b) / EXPECT * 100) + '%'; };

Promise.all([getJSON('data/dados.json', n => { got.a = n; prog(); }), getJSON('data/basemap.json', n => { got.b = n; prog(); })])
  .then(([d, bm]) => { D = d; BM = bm; init(); })
  .catch(e => { $('#loading').innerHTML = '<div>Não foi possível carregar os dados.<br><small>' + esc(e.message) + '</small></div>'; });

/* ================= init ================= */
function init() {
  D.cases.forEach(c => { c.f.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)); CASE[c.k] = c; c._s = fold([c.n, c.s, c.al.join(' '), c.csv.map(x => x.nome).join(' '), c.note].join(' ')); });
  D.news.forEach(n => { NEWS[n.id] = n; n._s = fold([n.t, n.kw, n.ab].join(' ')); });
  const secs = [...new Set(D.cases.map(c => c.s))].sort((a, b) => a.localeCompare(b, 'pt'));
  $('#sect').insertAdjacentHTML('beforeend', secs.map(s => `<option>${esc(s)}</option>`).join(''));
  buildHome();
  renderMethod();
  bindUI();
  $('#loading').remove();
  route();
  getJSON('data/textos.json').then(t => {
    TX = t; D.news.forEach(n => { n._t = t[n.id] ? fold(t[n.id]) : ''; });
    if (st.words.length) apply();
    $('#q').placeholder = 'Pesquisar empresa, lugar ou qualquer palavra no texto das notícias';
  }).catch(() => {});
}
function ensureMap() { if (map) return; buildMap(BM); buildLegend(); }
function markNav(v) { $$('nav.nav a').forEach(a => a.dataset.nav === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); }
function showView(v) {
  const was = document.body.dataset.view; document.body.dataset.view = v;
  if (v === 'map') { ensureMap(); apply(true); requestAnimationFrame(() => { map.invalidateSize(); drawTL(); }); }
  if (was !== v) { scrollTo(0, 0); $('#home').scrollTop = 0; }
}
function setQuery(v) {
  st.q = v; st.words = fold(v).split(/\s+/).filter(w => w.length > 1);
  $('#q').value = v; $('#sbox').classList.toggle('has', !!v);
}
function syncControls() {
  $$('#jseg button').forEach(x => x.setAttribute('aria-pressed', x.dataset.j === st.j));
  $('#sect').value = st.s; $('#onlyNews').checked = st.only;
}
function resetFilters() { st.forms = new Set(ORDER); st.j = ''; st.s = ''; st.only = false; st.t0 = st.t1 = null; syncControls(); }
function setTab(t) {
  st.tab = t; $('#tabC').setAttribute('aria-selected', t === 'casos'); $('#tabN').setAttribute('aria-selected', t === 'noticias');
  $('#sort').options[0].text = t === 'casos' ? 'Mais notícias' : 'Cronologia'; renderList();
}

/* ================= home ================= */
function buildHome() {
  const N = D.news, C = D.cases, located = C.filter(c => c.lat != null);
  const cat = k => N.filter(n => n.c === k).length;
  $('#hN').textContent = N.length;
  $('#figs').innerHTML = [
    [N.length, 'notícias de maio a dezembro de 1974', 'r'], [located.length, 'casos georreferenciados no mapa'],
    [N.filter(n => n.ft).length, 'notícias com transcrição integral'], [2, 'jornais: <i>Diário de Lisboa</i> e <i>O Combate</i>'],
    [C.filter(c => c.news.length).length, 'casos com dossier de notícias']
  ].map(([v, l, r]) => `<div><b class="${r || ''}">${v}</b><span>${l}</span></div>`).join('');
  // cover map (same frame as the campaign posts)
  const B = [-9.33, 38.60, -8.93, 38.86], k = Math.cos(38.73 * Math.PI / 180), sc = 600 / ((B[2] - B[0]) * k);
  const P = (lon, lat) => [(lon - B[0]) * k * sc, (B[3] - lat) * sc];
  const dots = located.filter(c => c.p !== 'cidade' && c.lon > B[0] && c.lon < B[2] && c.lat > B[1] && c.lat < B[3])
    .map(c => ({ c, r: c.news.length ? Math.min(12, 3.8 + 2 * Math.sqrt(c.news.length)) : 2.6 })).sort((a, b) => b.r - a.r);
  $('#cover').innerHTML = `<svg viewBox="0 0 600 500" role="img" aria-label="Mapa de Lisboa e da margem sul do Tejo com ${dots.length} casos de 1974">
    <rect width="600" height="500" style="fill:var(--sea)"></rect><path d="${MINI}" style="fill:var(--land);stroke:var(--ink)" stroke-width=".8" fill-rule="evenodd"></path>
    <text x="352" y="190" style="font:500 15px var(--mono);fill:var(--ink2)" letter-spacing="3">TEJO</text>
    ${dots.map(({ c, r }) => { const [x, y] = P(c.lon, c.lat); return `<a href="#caso-${esc(c.k)}"><title>${esc(c.n)}${c.news.length ? ' — ' + nwords(c.news.length) : ''}</title><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" style="fill:var(--${grp(mainForm(c))});stroke:var(--paper)" stroke-width="1.2"></circle></a>`; }).join('')}</svg>`;
  // entry points
  $('#eForms').innerHTML = [['oc', 'Ocupação / autogestão'], ['gt', 'Greve total'], ['gp', 'Greve parcial'], ['ou', 'Outros casos']]
    .map(([f, l]) => `<button class="row" data-ef="${f}" style="--c:var(--${grp(f)})"><span class="d"></span><span class="t">${l}</span><span class="n">${cat(f)}</span><span class="ar">→</span></button>`).join('');
  const months = [5, 6, 7, 8, 9, 10, 11, 12].map(m => { const p = `1974-${String(m).padStart(2, '0')}`; const nn = N.filter(n => n.k.startsWith(p)); return { m, p, t: nn.length, o: nn.filter(n => n.c === 'oc').length }; });
  const mx = Math.max(...months.map(x => x.t));
  $('#eMonths').innerHTML = months.map(x => `<button data-em="${x.p}" aria-label="${MES[x.m]} de 1974: ${x.t} notícias, ${x.o} de ocupação"><span class="v">${x.t}</span><span class="bt" style="height:${((x.t - x.o) / mx * 72).toFixed(1)}%"></span><span class="bo" style="height:${(x.o / mx * 72).toFixed(1)}%"></span><span class="m">${MES[x.m]}</span></button>`).join('');
  $('#eCases').innerHTML = C.filter(c => c.news.length).sort((a, b) => b.news.length - a.news.length).slice(0, 8)
    .map(c => `<a class="row" href="#caso-${esc(c.k)}" style="--c:var(--${grp(mainForm(c))})"><span class="d"></span><span class="t">${esc(c.n)}</span><span class="n">${c.news.length}</span><span class="ar">→</span></a>`).join('');
  $('#eJournals').innerHTML = [['DL', 'Diário de Lisboa'], ['OC', 'O Combate']]
    .map(([j, l]) => `<button class="row" data-ej="${j}" style="--c:var(--ink)"><span class="t"><i>${l}</i></span><span class="n">${N.filter(n => n.j === j).length}</span><span class="ar">→</span></button>`).join('') +
    `<a class="row" href="${D.meta.omeka.replace(/item\/$/, '')}" target="_blank" rel="noopener"><span class="t">Coleção completa no Omeka S</span><span class="ar">↗</span></a>`;
  const lg = { oc: 0, gt: 0, gp: 0, ot: 0 }; located.forEach(c => lg[grp(mainForm(c))]++);
  $('#hleg').innerHTML = '<span class="h">Casos no mapa, pela forma de luta principal</span>' + GROUPS.map(g => `<i style="--c:var(--${g})"></i><span>${GNAME[g]}</span><b>${lg[g]}</b>`).join('');
}
function goMap(tab) { if (tab) setTab(tab); if (location.hash === '#mapa') route(); else location.hash = 'mapa'; }

/* ================= map ================= *//* ================= map ================= */
function probe(v) { const e = document.createElement('i'); e.style.color = `var(${v})`; e.style.display = 'none'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; }
let PAL = {};
function readPal() { ['--land', '--land2', '--road', '--road2', '--minor', '--rail', '--green', '--sea', '--border', '--lbl'].forEach(v => PAL[v.slice(2)] = probe(v)); }
function styleBase() {
  readPal();
  const S = {
    es: { stroke: false, fillColor: PAL.land2, fillOpacity: 1 },
    pt: { stroke: false, fillColor: PAL.land, fillOpacity: 1 },
    water: { stroke: false, fillColor: PAL.sea, fillOpacity: 1 },
    green: { stroke: false, fillColor: PAL.green, fillOpacity: 1 },
    rivers: { color: PAL.sea, weight: 1.2, opacity: 1 },
    dist: { color: PAL.border, weight: .7, opacity: .55, dashArray: '3 3' },
    border: { color: PAL.border, weight: 1.6, opacity: .9, dashArray: '6 3 1.5 3' },
    rail: { color: PAL.rail, weight: 1, opacity: .75, dashArray: '5 3' },
    minor: { color: PAL.minor, weight: .7, opacity: 1 }
  };
  Object.entries(S).forEach(([k, s]) => layers[k] && layers[k].setStyle(s));
  layers.roads && layers.roads.setStyle(f => {
    const c = f.properties.c, z = map.getZoom();
    return { color: c <= 2 ? PAL.road : PAL.road2, weight: (c === 1 ? 2 : c === 2 ? 1.5 : c === 3 ? 1.1 : .8) * (z >= 13 ? 1.5 : z >= 11 ? 1 : .7), opacity: 1 };
  });
}
function buildMap(bm) {
  map = L.map('map', { zoomControl: false, preferCanvas: true, minZoom: 5, maxZoom: 17, zoomSnap: .5, maxBounds: [[28, -24], [45, 2]], maxBoundsViscosity: .8 });
  L.control.zoom({ position: 'topright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(map);
  map.attributionControl.setPrefix(false).addAttribution('Base: © contribuidores <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> (ODbL) · Natural Earth · GeoNames');
  const rnd = L.canvas({ padding: .5 });
  map.createPane('labels'); map.getPane('labels').style.zIndex = 450;
  map.getPane('labels').style.pointerEvents = 'none';
  const T = bm, feat = k => T.objects[k] ? topojson.feature(T, T.objects[k]) : null;
  const add = k => { const f = feat(k); if (f) layers[k] = L.geoJSON(f, { renderer: rnd, interactive: false }).addTo(map); };
  ['es', 'pt', 'water', 'green', 'rivers', 'dist', 'border', 'roads', 'rail'].forEach(add);
  const mf = feat('minor'); if (mf) layers.minor = L.geoJSON(mf, { renderer: rnd, interactive: false });
  const pf = feat('places');
  if (pf) pf.features.forEach(f => {
    const [lon, lat] = f.geometry.coordinates;
    L.marker([lat, lon], { pane: 'labels', interactive: false, keyboard: false, icon: L.divIcon({ className: '', html: `<div class="pl k${f.properties.k}">${esc(f.properties.n)}</div>`, iconSize: [0, 0] }) }).addTo(map);
  });
  styleBase();
  const zc = () => {
    const z = Math.floor(map.getZoom()); const el = map.getContainer();
    el.className = el.className.replace(/\bz\d+\b/g, '').trim() + ' z' + z;
    if (layers.minor) { if (z >= 13 && !map.hasLayer(layers.minor)) { layers.minor.addTo(map); ['roads', 'rail'].forEach(k => layers[k] && layers[k].bringToFront()); } if (z < 13 && map.hasLayer(layers.minor)) map.removeLayer(layers.minor); }
    styleBase();
  };
  map.on('zoomend', zc);
  new MutationObserver(styleBase).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', styleBase);

  cluster = L.markerClusterGroup({
    showCoverageOnHover: false, spiderfyOnMaxZoom: true, chunkedLoading: true,
    maxClusterRadius: z => z < 9 ? 55 : z < 12 ? 42 : z < 14 ? 28 : 18,
    iconCreateFunction: cl => {
      const ms = cl.getAllChildMarkers(), cnt = { oc: 0, gt: 0, gp: 0, ot: 0 };
      ms.forEach(m => cnt[m.options.grp]++);
      const n = ms.length, R = n < 10 ? 15 : n < 30 ? 18 : 22, S = R * 2 + 8, c = S / 2;
      let a = 0, segs = '';
      GROUPS.forEach(g => { if (!cnt[g]) return; const b = a + cnt[g] / n; segs += `<path d="${arc(c, c, R, a, b, n > 1 && cnt[g] < n)}" style="stroke:var(--${g})" stroke-width="5" fill="none"/>`; a = b; });
      return L.divIcon({ className: 'cl', iconSize: [S, S], html: `<svg width="${S}" height="${S}"><circle cx="${c}" cy="${c}" r="${R}" style="fill:var(--paper)" opacity=".94"/>${segs}<text x="${c}" y="${c + 4.5}" text-anchor="middle">${n}</text></svg>` });
    }
  });
  map.addLayer(cluster);
  const spiral = {};
  D.cases.forEach(c => {
    if (c.lat == null || c.p !== 'cidade') return;
    const key = c.lat.toFixed(4) + ',' + c.lon.toFixed(4); const i = spiral[key] = (spiral[key] ?? -1) + 1;
    const a = i * 2.39996, r = 0.0011 * Math.sqrt(i + .6);
    c.mlat = c.lat + r * Math.cos(a); c.mlon = c.lon + r * Math.sin(a) / Math.cos(c.lat * Math.PI / 180);
  });
  D.cases.forEach(c => {
    if (c.lat == null) return;
    const m = L.marker([c.mlat ?? c.lat, c.mlon ?? c.lon], { icon: icon(c, false), grp: grp(mainForm(c)), title: c.n, riseOnHover: true });
    m.bindTooltip(() => `<b>${esc(c.n)}</b>${c.news.length ? nwords(c.news.length) : 'Só na tabela de empresas'}${c.p === 'cidade' ? ' · ponto aproximado' : ''}`, { direction: 'top', offset: [0, -8], opacity: 1 });
    m.on('click', () => openCase(c.k, false));
    markers[c.k] = m;
  });
  map.fitBounds(VIEWS.am);
  zc();
}
function arc(cx, cy, r, a0, a1, gap) {
  if (a1 - a0 >= .999) return `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx - .01} ${cy - r}`;
  const g = gap ? .012 : 0, P = a => [cx + r * Math.sin(a * 2 * Math.PI), cy - r * Math.cos(a * 2 * Math.PI)];
  const [x0, y0] = P(a0 + g), [x1, y1] = P(a1 - g);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > .5 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
function icon(c, on) {
  const gs = groupsOf(c), mf = grp(mainForm(c)), n = c.news.length;
  const r = n ? Math.min(13, 4.5 + 2.1 * Math.sqrt(n)) : 3.6, R = r + 2.6, S = Math.ceil(R * 2 + 6), x = S / 2;
  const approx = c.p === 'cidade' || c.p === 'inferida';
  let ring = '';
  if (gs.length > 1) { gs.forEach((g, i) => { ring += `<path d="${arc(x, x, R, i / gs.length, (i + 1) / gs.length, true)}" style="stroke:var(--${g})" stroke-width="2.4" fill="none"/>`; }); }
  const core = approx
    ? `<circle cx="${x}" cy="${x}" r="${r}" style="fill:var(--paper);stroke:var(--${mf})" stroke-width="2.2" stroke-dasharray="2.4 1.6"/><circle cx="${x}" cy="${x}" r="${Math.max(1.6, r / 3)}" style="fill:var(--${mf})"/>`
    : `<circle cx="${x}" cy="${x}" r="${r}" style="fill:var(--${mf});stroke:var(--paper)" stroke-width="${n ? 1.4 : 1}"/>`;
  const halo = on ? `<circle class="halo" cx="${x}" cy="${x}" r="${R + 2}"/>` : '';
  return L.divIcon({ className: 'cm' + (on ? ' on' : ''), iconSize: [S, S], iconAnchor: [x, x], html: `<svg width="${S}" height="${S}">${halo}${ring}${core}</svg>` });
}
function buildLegend() {
  const dot = g => `<svg width="16" height="16"><circle cx="8" cy="8" r="6" style="fill:var(--${g});stroke:var(--paper)" stroke-width="1.2"/></svg>`;
  $('#legend').innerHTML = GROUPS.map(g => `${dot(g)}<span>${GNAME[g]}</span>`).join('') +
    `<svg width="16" height="16"><circle cx="8" cy="8" r="5.6" style="fill:var(--paper);stroke:var(--ink2)" stroke-width="2" stroke-dasharray="2.4 1.6"/><circle cx="8" cy="8" r="2" style="fill:var(--ink2)"/></svg><span>Local aproximado (só a cidade ou inferido)</span>` +
    `<svg width="18" height="18"><path d="${arc(9, 9, 7, 0, .5, true)}" style="stroke:var(--oc)" stroke-width="2.4" fill="none"/><path d="${arc(9, 9, 7, .5, 1, true)}" style="stroke:var(--gt)" stroke-width="2.4" fill="none"/><circle cx="9" cy="9" r="4" style="fill:var(--oc)"/></svg><span>Anel: várias formas de luta no mesmo caso</span>` +
    `<span></span><span style="color:var(--ink2)">O tamanho do ponto cresce com o número de notícias.</span>`;
}

/* ================= filtering ================= */
function inRange(n) { return !st.t0 || ((n.k2 || n.k) >= st.t0 && n.k <= st.t1); }
function newsText(n, w) { return n._s.includes(w) || (n._t && n._t.includes(w)); }
function newsMatch(n) { return st.words.every(w => newsText(n, w)); }
function newsPass(n, ign) {
  if (ign !== 'forms' && !st.forms.has(n.c)) return false;
  if (st.j && n.j !== st.j) return false;
  if (ign !== 'time' && !inRange(n)) return false;
  if (st.s && !n.cs.some(k => CASE[k].s === st.s)) return false;
  if (st.words.length && !newsMatch(n) && !n.cs.some(k => st.words.every(w => CASE[k]._s.includes(w)))) return false;
  return true;
}
function casePass(c, ign) {
  if (st.s && c.s !== st.s) return false;
  if (st.only && !c.news.length) return false;
  if (st.j && !c.j.includes(st.j)) return false;
  if (ign !== 'forms') { const f = c.f.length ? c.f : ['ou']; if (!f.some(x => st.forms.has(x))) return false; }
  if (ign !== 'time' && st.t0) {
    const hit = c.news.some(id => inRange(NEWS[id])) || c.csv.some(x => x.d0 && (x.d1 || x.d0) >= st.t0 && x.d0 <= st.t1);
    if (!hit) return false;
  }
  if (st.words.length && !st.words.every(w => c._s.includes(w) || c.news.some(id => newsText(NEWS[id], w)))) return false;
  return true;
}
let VC = [], VN = [];
function apply(keepView) {
  VC = D.cases.filter(c => casePass(c));
  VN = D.news.filter(n => newsPass(n));
  // markers
  if (cluster) { cluster.clearLayers(); cluster.addLayers(VC.filter(c => markers[c.k]).map(c => markers[c.k])); }
  const onMap = VC.filter(c => c.lat != null).length;
  $('#stat').innerHTML = `<b>${onMap}</b>casos no mapa · ${VN.length} notícias`;
  $('#nC').textContent = VC.length; $('#nN').textContent = VN.length;
  renderChips(); renderList(); drawTL();
  if (map && !keepView && st.words.length && onMap && onMap < 40) {
    const b = L.latLngBounds(VC.filter(c => markers[c.k]).map(c => markers[c.k].getLatLng()));
    map.flyToBounds(b.pad(.25), { maxZoom: 14, duration: .6 });
  }
}
function renderChips() {
  const base = D.cases.filter(c => casePass(c, 'forms'));
  $('#forms').innerHTML = ORDER.map(f => {
    const n = base.filter(c => c.f.includes(f)).length, on = st.forms.has(f);
    return `<button class="chip${['oc', 'gt', 'gp'].includes(f) ? '' : ' sm'}" data-f="${f}" aria-pressed="${on}" style="--c:var(--${grp(f)})" title="${esc(FORMS[f].l)}"><i></i>${esc(FORMS[f].l)} <small>${n}</small></button>`;
  }).join('');
}

/* ================= lists ================= */
function caseRow(c) {
  const mf = grp(mainForm(c)), approx = c.p === 'cidade' || c.p === 'inferida';
  const nn = c.news.map(id => NEWS[id]);
  const vis = st.words.length ? nn.filter(newsMatch) : [];
  let sn = '';
  if (vis.length) { const n = vis[0]; const s = snippet(TX && TX[n.id] ? TX[n.id] : n.ab, st.words) || snippet(n.t, st.words); if (s) sn = `<p class="snip">${hl(s, st.words)}</p>`; }
  const when = c.d0 ? (c.d0.slice(0, 7) === (c.d1 || c.d0).slice(0, 7) ? fmtMY(c.d0) : `${fmtMY(c.d0)} – ${fmtMY(c.d1)}`) : '';
  const tags = c.f.map(f => `<span class="tag ${grp(f)}" style="--c:var(--${grp(f)})">${esc(FORMS[f].s)}</span>`).join('');
  return `<button class="item${sel === c.k ? ' on' : ''}" data-c="${esc(c.k)}" role="listitem">
   <h3><span class="dot${approx ? ' hollow' : ''}" style="--c:var(--${mf})"></span><span>${hl(c.n, st.words)}</span></h3>
   <div class="meta"><span>${c.news.length ? nwords(c.news.length) : 'Só na tabela de empresas'}</span>${when ? `<span>${when}</span>` : ''}<span>${esc(c.s)}</span>${placeOf(c) ? `<span>${esc(placeOf(c))}</span>` : ''}</div>
   <div class="tags">${tags}</div>${sn}</button>`;
}
function newsRow(n) {
  const cs = n.cs.map(k => CASE[k].n).join(' · ');
  let sn = '';
  if (st.words.length) { const s = snippet(TX && TX[n.id] ? TX[n.id] : n.ab, st.words); if (s) sn = `<p class="snip">${hl(s, st.words)}</p>`; }
  else if (n.ab) sn = `<p class="snip">${esc(n.ab)}</p>`;
  return `<button class="item" data-n="${n.id}" role="listitem">
   <div class="meta" style="margin:0 0 3px"><span><b>${esc(n.d)}</b></span><span>${JN[n.j]}</span>${n.np ? `<span>${NP[n.np]}</span>` : ''}</div>
   <h3 style="font:600 16.5px/1.2 var(--serif)">${hl(n.t, st.words)}</h3>
   <div class="tags"><span class="tag ${grp(n.c)}" style="--c:var(--${grp(n.c)})">${FORMS[n.c].s}</span>${cs ? `<span class="tag ln">${esc(cs)}</span>` : ''}${n.ft ? '' : '<span class="tag ln">só resumo</span>'}</div>${sn}</button>`;
}
function renderList() {
  const L_ = $('#list');
  if (st.tab === 'casos') {
    const a = [...VC];
    if (st.sort === 'news') a.sort((x, y) => y.news.length - x.news.length || (y.w || 0) - (x.w || 0) || x.n.localeCompare(y.n, 'pt'));
    else if (st.sort === 'date') a.sort((x, y) => (x.d0 || '9') .localeCompare(y.d0 || '9') || x.n.localeCompare(y.n, 'pt'));
    else a.sort((x, y) => x.n.localeCompare(y.n, 'pt'));
    L_.innerHTML = a.length ? a.slice(0, 400).map(caseRow).join('') : emptyMsg();
  } else {
    const a = [...VN]; if (st.sort === 'az') a.sort((x, y) => x.t.localeCompare(y.t, 'pt')); else if (st.sort === 'news') a.sort((x, y) => x.k.localeCompare(y.k));
    L_.innerHTML = a.length ? a.map(newsRow).join('') : emptyMsg();
  }
}
const emptyMsg = () => `<div class="empty"><b>Nada encontrado</b>Experimente outra palavra, alargue o período na linha do tempo ou reponha as formas de luta.</div>`;

/* ================= timeline ================= */
const W0 = Date.UTC(1974, 3, 29), WEEK = 6048e5, NW = 36;
const wkOf = k => { const [y, m, d] = k.split('-').map(Number); return Math.max(0, Math.min(NW - 1, Math.floor((Date.UTC(y, m - 1, d) - W0) / WEEK))); };
const wkDate = (i, end) => { const t = new Date(W0 + i * WEEK + (end ? 6 * 864e5 : 0)); return t.toISOString().slice(0, 10); };
let brush = null;
function drawTL() {
  const s = $('#tlsvg'), W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const bins = Array.from({ length: NW }, () => ({ oc: 0, gt: 0, gp: 0, ot: 0 }));
  D.news.filter(n => newsPass(n, 'time')).forEach(n => { bins[wkOf(n.k)][grp(n.c)]++; });
  const mx = Math.max(4, ...bins.map(b => b.oc + b.gt + b.gp + b.ot));
  const top = 6, bot = 18, ch = H - top - bot, bw = W / NW;
  let g = '';
  const a0 = st.t0 ? wkOf(st.t0) : -1, a1 = st.t1 ? wkOf(st.t1) : -1;
  if (st.t0) g += `<rect x="${a0 * bw}" y="0" width="${(a1 - a0 + 1) * bw}" height="${H - bot + 2}" style="fill:var(--paper2);stroke:var(--ink)" stroke-width="1"/>`;
  for (let m = 5; m <= 12; m++) { const x = wkOf(`1974-${String(m).padStart(2, '0')}-01`) * bw + (m === 5 ? 0 : bw * .5); g += `<line x1="${x}" x2="${x}" y1="${top}" y2="${H - bot + 4}" style="stroke:var(--rule)"/><text x="${x + 3}" y="${H - 4}">${W < 520 ? MES[m].slice(0, 3) : MES[m] + (m === 5 ? ' 1974' : '')}</text>`; }
  bins.forEach((b, i) => {
    let y = top + ch; const dim = st.t0 && (i < a0 || i > a1);
    GROUPS.forEach(k => { if (!b[k]) return; const h = b[k] / mx * ch; y -= h; g += `<rect x="${(i * bw + 1).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${h.toFixed(1)}" style="fill:var(--${k})" opacity="${dim ? .25 : 1}"><title>${wkDate(i)}: ${b[k]} ${GNAME[k].toLowerCase()}</title></rect>`; });
  });
  g += `<line x1="0" x2="${W}" y1="${top + ch + .5}" y2="${top + ch + .5}" style="stroke:var(--ink)"/>`;
  s.innerHTML = g;
  const nsel = st.t0 ? D.news.filter(n => newsPass(n)).length : null;
  $('#tlRead').textContent = st.t0 ? `${period(st.t0, st.t1)} · ${nwords(nsel)}` : 'maio a dezembro de 1974 · arraste sobre as barras para escolher um período';
  $('#tlReset').hidden = !st.t0;
}
function setRange(a, b, keep) {
  if (a == null) { st.t0 = st.t1 = null; } else { if (b < a) [a, b] = [b, a]; st.t0 = wkDate(a); st.t1 = wkDate(b, true); }
  apply(true);
}
function bindTL() {
  const el = $('#tl'); const wk = e => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(NW - 1, Math.floor((e.clientX - r.left) / r.width * NW))); };
  el.addEventListener('pointerdown', e => { stopPlay(); el.setPointerCapture(e.pointerId); brush = wk(e); setRange(brush, brush); });
  el.addEventListener('pointermove', e => { if (brush != null) setRange(brush, wk(e)); });
  el.addEventListener('pointerup', () => { brush = null; });
  el.addEventListener('dblclick', () => setRange(null));
  new ResizeObserver(drawTL).observe(el);
  $('#tlReset').onclick = () => { stopPlay(); setRange(null); };
  $('#play').onclick = () => playing ? stopPlay() : startPlay();
}
let playing = null;
function startPlay() {
  let i = 0; const span = 3;
  $('#play').innerHTML = '<svg viewBox="0 0 16 16"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>'; $('#play').setAttribute('aria-label', 'Parar');
  const step = () => { setRange(i, Math.min(NW - 1, i + span)); i++; if (i + span > NW) { stopPlay(); } };
  step(); playing = setInterval(step, 1100);
}
function stopPlay() { if (!playing) return; clearInterval(playing); playing = null; $('#play').innerHTML = '<svg viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z"/></svg>'; $('#play').setAttribute('aria-label', 'Percorrer o ano semana a semana'); }

/* ================= dossier ================= */
function selMarker(k) {
  if (sel && markers[sel]) markers[sel].setIcon(icon(CASE[sel], false)).setZIndexOffset(0);
  sel = k;
  if (k && markers[k]) markers[k].setIcon(icon(CASE[k], true)).setZIndexOffset(1000);
  $$('#list .item.on').forEach(e => e.classList.remove('on'));
  if (k) { const e = $(`#list .item[data-c="${CSS.escape(k)}"]`); if (e) e.classList.add('on'); }
}
function openCase(k, fly = true, fromHash) {
  const c = CASE[k]; if (!c) return;
  selMarker(k);
  if (fly && markers[k]) {
    if (!cluster.hasLayer(markers[k])) cluster.addLayer(markers[k]);
    const z = Math.max(map.getZoom(), c.p === 'cidade' ? 13 : 14.5);
    const off = innerWidth > 760 ? Math.min(440, innerWidth) / 2 : 0;
    const tgt = map.unproject(map.project(markers[k].getLatLng(), z).add([off, 0]), z);
    map.flyTo(tgt, z, { duration: .6 });
    map.once('moveend', () => setTimeout(() => { const p = cluster.getVisibleParent(markers[k]); if (p && p !== markers[k] && p.spiderfy) p.spiderfy(); }, 420));
  }
  const mf = grp(mainForm(c));
  const csv = c.csv[0];
  const facts = [];
  facts.push(['Setor', esc(c.s)]);
  facts.push(['Localização', c.lat == null ? 'Não apurada' : `${esc(PREC[c.p] || '')}${c.lat != null ? `<small>${c.lat.toFixed(5)}, ${c.lon.toFixed(5)}</small>` : ''}`]);
  if (c.w) facts.push(['Trabalhadores', `${c.w.toLocaleString('pt-PT')}<small>segundo a tabela de empresas</small>`]);
  c.csv.forEach(x => { if (x.d0) facts.push(['Luta (tabela)', `${period(x.d0, x.d1)}${x.d1 ? '' : ' <small>data de fim desconhecida</small>'}`]); });
  if (c.news.length) facts.push(['Nas notícias', `${period(NEWS[c.news[0]].k, NEWS[c.news[c.news.length - 1]].k)}<small>${nwords(c.news.length)} · ${c.j.map(j => JN[j]).join(' e ')}</small>`]);
  const tags = c.f.map(f => `<span class="tag ${grp(f)}" style="--c:var(--${grp(f)})">${esc(FORMS[f].l)}</span>`).join('');
  const notes = [c.note, ...c.csv.map(x => x.nota)].filter(Boolean);
  const pre = c.pre.map(p => `<p class="pre"><b>${esc(p.ano)}</b> · ${esc(p.forma || '?')} · ${p.part ? `${esc(p.part)} trabalhadores` : ''}${p.env ? `, ${esc(p.env)} envolvidos` : ''} <small style="color:var(--ink2)">(${esc(p.nome)})</small></p>`).join('');
  const clips = c.news.map(id => NEWS[id]).map(n => `<div class="clip" style="--c:var(--${grp(n.c)})">
     <div class="when"><span>${esc(n.d)}</span><span>${JN[n.j]}${n.pg ? `, p. ${esc(n.pg)}` : ''}</span><span style="color:var(--${grp(n.c)})">${FORMS[n.c].s}</span>${inRange(n) ? '' : '<span>fora do período</span>'}</div>
     <button class="t" data-n="${n.id}">${hl(n.t, st.words)}</button>${n.ab ? `<p>${hl(n.ab.length > 260 ? n.ab.slice(0, 250).replace(/\s\S*$/, '') + '…' : n.ab, st.words)}</p>` : ''}</div>`).join('');
  $('#dossier').innerHTML = `<div class="d-head" style="--c:var(--${mf})"><div class="kick">${esc(placeOf(c) || c.s)}${c.csv.length ? ' · na tabela de empresas' : ''}</div><h2>${esc(c.n)}</h2><button class="x" id="dX" aria-label="Fechar dossier">×</button>${markers[k] ? '<button class="btn mapbtn" id="dMap">Ver no mapa</button>' : ''}</div>
   <div class="d-body"><div class="tags">${tags}</div><dl class="facts">${facts.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
   ${notes.map(t => `<p class="note">${esc(t)}</p>`).join('')}
   ${pre ? `<div class="d-sec">Antes do 25 de Abril</div>${pre}` : ''}
   <div class="d-sec">Recortes <small>${c.news.length ? nwords(c.news.length) + ', por ordem cronológica' : 'nenhuma notícia na coleção'}</small></div>
   ${clips || '<p style="color:var(--ink2);font-size:14px">Este caso consta da tabela de empresas do projeto, mas não há notícias associadas na coleção do <i>Diário de Lisboa</i> e d’<i>O Combate</i>.</p>'}</div>`;
  $('#dossier').classList.add('open');
  $('#dX').onclick = closeCase;
  if ($('#dMap')) $('#dMap').onclick = () => { $('#dossier').classList.remove('open'); $('.mapbox').scrollIntoView({ behavior: 'smooth' }); };
  if (!fromHash) setHash('caso-' + k);
}
function closeCase() { $('#dossier').classList.remove('open'); selMarker(null); setHash('mapa'); }

/* ================= reader ================= */
function paras(t) { return t.split(/\n{2,}|\n/).map(p => p.trim()).filter(Boolean).map(p => `<p>${hl(p, st.words)}</p>`).join(''); }
function openNews(id, fromHash) {
  const n = NEWS[id]; if (!n) return; curNews = id;
  const full = TX && TX[id];
  const ctx = n.cs[0] ? CASE[n.cs[0]] : null;
  const seq = ctx ? ctx.news : D.news.map(x => x.id); const i = seq.indexOf(id);
  const prev = seq[i - 1], next = seq[i + 1];
  const body = full ? paras(full) : (TX ? `<p class="abs">${hl(n.ab || 'Sem texto transcrito disponível.', st.words)}</p><p style="font:14px var(--sans);color:var(--ink2)">A transcrição integral desta notícia não está nas folhas de dados do projeto; consulte a página digitalizada no Omeka S.</p>` : `<p class="abs">${hl(n.ab, st.words)}</p><p style="font:14px var(--sans);color:var(--ink2)">A carregar a transcrição…</p>`);
  const rel = (n.rel || []).filter(r => NEWS[r]);
  const cases = n.cs.map(k => `<button data-c="${esc(k)}">${esc(CASE[k].n)}</button>`).join(' · ');
  $('#reader').innerHTML = `<div class="sheet"><div class="mh"><b>${n.j === 'DL' ? 'Diário de Lisboa' : 'Combate'}</b><span>${esc(n.d)}${n.num ? ` · n.º ${esc(n.num)}` : ''}${n.pg ? ` · p. ${esc(n.pg)}` : ''}</span></div>
   <button class="x" id="rX" aria-label="Fechar notícia">×</button>
   <article><span class="tag ${grp(n.c)}" style="--c:var(--${grp(n.c)})">${FORMS[n.c].l}</span>${n.np ? ` <span class="tag ln">${NP[n.np]}</span>` : ''}
   <h2>${hl(n.t, st.words)}</h2>${n.kw ? `<p class="kw">${esc(n.kw)}</p>` : ''}<div class="body">${body}</div></article>
   ${cases ? `<p class="rel">Caso: ${cases}</p>` : ''}
   ${rel.length ? `<p class="rel">Notícias relacionadas: ${rel.map(r => `<button data-n="${r}">${esc(NEWS[r].t)} (${esc(NEWS[r].d)})</button>`).join('; ')}</p>` : ''}
   <p class="src">${esc(n.t)}. <i>${JN[n.j]}</i>, ${esc(n.d)}${n.num ? `, n.º ${esc(n.num)}` : ''}${n.pg ? `, p. ${esc(n.pg)}` : ''}. Coleção Memórias Impressas da Autogestão, item ${n.id}.</p>
   <div class="acts"><a class="btn pri" href="${D.meta.omeka}${n.id}" target="_blank" rel="noopener">Ver página digitalizada (Omeka S)</a><button class="btn" id="rCopy">Copiar referência</button>
   <button class="btn" id="rPrev" ${prev ? '' : 'disabled'}>← Anterior</button><button class="btn" id="rNext" ${next ? '' : 'disabled'}>Seguinte →</button></div></div>`;
  const R = $('#reader'); R.classList.add('open'); R.scrollTop = 0;
  $('#rX').onclick = closeNews; $('#rX').focus({ preventScroll: true });
  $('#rPrev').onclick = () => prev && openNews(prev); $('#rNext').onclick = () => next && openNews(next);
  $('#rCopy').onclick = () => { const t = `${n.t}. ${JN[n.j]}, ${n.d}${n.num ? `, n.º ${n.num}` : ''}${n.pg ? `, p. ${n.pg}` : ''}. Memórias Impressas da Autogestão, item ${n.id}. ${D.meta.omeka}${n.id}`; navigator.clipboard.writeText(t).then(() => toast('Referência copiada'), () => toast('Não foi possível copiar')); };
  $$('.rel button[data-c]', R).forEach(b => b.onclick = () => { closeNews(); openCase(b.dataset.c); });
  $$('.rel button[data-n]', R).forEach(b => b.onclick = () => openNews(+b.dataset.n));
  if (!fromHash) setHash('noticia-' + id);
  if (!TX) { const w = setInterval(() => { if (TX) { clearInterval(w); if (curNews === id && R.classList.contains('open')) openNews(id, true); } }, 400); }
}
function closeNews() { $('#reader').classList.remove('open'); curNews = null; setHash(document.body.dataset.view === 'map' ? (sel ? 'caso-' + sel : 'mapa') : 'inicio'); }

/* ================= about ================= */
function renderMethod() {
  const C = D.cases, located = C.filter(c => c.lat != null);
  const byP = k => C.filter(c => c.p === k).length;
  const noloc = C.filter(c => c.lat == null && c.news.length);
  const cat = k => D.news.filter(n => n.c === k).length;
  const today = new Date().toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' });
  const cite = `Oliveira, João Pedro (${D.meta.gerado.slice(0, 4)}). Ocupações 1974: mapa das lutas. Memórias Impressas da Autogestão [mapa interativo]. Notícias do Diário de Lisboa e d’O Combate, maio a dezembro de 1974. Consultado em ${today}.`;
  $('#mbody').innerHTML = `<div>
   <h3>Fontes</h3>
   <p>O mapa cruza duas fontes do projeto <a href="https://oliveirapedrojoao.github.io/Mem-rias-Impressas-da-Autogest-o/">Memórias Impressas da Autogestão</a>: as <b>${D.news.length} notícias</b> do <i>Diário de Lisboa</i> e d’<i>O Combate</i>, com as transcrições das folhas de dados do projeto, e a <b>tabela de empresas</b> (<i>Empresas_Ocupadas</i>), com coordenadas, setor, trabalhadores e formas de luta de maio de 1974.</p>
   <table><tr><th>Notícias por forma de luta</th><td class="n"></td></tr>
   <tr><td>Ocupação / autogestão</td><td class="n">${cat('oc')}</td></tr><tr><td>Greve total</td><td class="n">${cat('gt')}</td></tr><tr><td>Greve parcial</td><td class="n">${cat('gp')}</td></tr><tr><td>Outros casos</td><td class="n">${cat('ou')}</td></tr>
   <tr><td>Com transcrição integral</td><td class="n">${D.news.filter(n => n.ft).length}</td></tr></table>
   <h3>Georreferenciação</h3>
   <p>Cada notícia foi ligada a um caso: empresa, instituição ou movimento. Os casos que já constavam da tabela mantêm as coordenadas da tabela; os restantes foram situados a partir do que as notícias dizem, com o gazeteiro GeoNames e o OpenStreetMap. Cada dossier indica o tipo de localização.</p>
   <table>${['tabela', 'local', 'localidade', 'inferida', 'cidade'].map(k => `<tr><td>${esc(PREC[k])}</td><td class="n">${byP(k)}</td></tr>`).join('')}<tr><td>Sem localização (aparecem só nas listas)</td><td class="n">${C.length - located.length}</td></tr></table>
   <h3>Limites</h3>
   <p>As contagens descrevem a coleção, não a totalidade das lutas de 1974. Quando as notícias situam a luta noutro sítio que não o ponto da tabela (a Timex no Monte da Caparica, a ITT em Cascais), o ponto segue a tabela e o dossier assinala a diferença. ${D.news.filter(n => n.np).length} notícias não têm um lugar único (reflexão, notícias internacionais ou de setores inteiros). Casos com notícias mas sem localização apurada: ${noloc.map(c => esc(c.n)).join('; ') || 'nenhum'}.</p>
  </div><div>
   <h3>Correções aos dados</h3>
   <ul><li>Olaio: latitude 8.71 corrigida para 38.71; Sorefame: vírgula a mais na latitude; UCAL: datas de 2024 corrigidas para 1974.</li>
   <li>Cimento Tejo, Soda Póvoa, Mague e Sores não tinham coordenadas e foram colocados na localidade da fábrica (assinalado como inferido). Emissora Nacional e Messa foram situadas a partir das notícias.</li>
   <li>Em duas linhas das folhas de transcrição o texto pertence a outra notícia («As operárias da Sogantal pedem à população…» e «Firma de construção naval em vias de cogestão»). Nesses casos mostra-se só o resumo.</li></ul>
   <h3>Como citar</h3>
   <div class="cite" id="citeTxt">${esc(cite)}</div>
   <div class="acts"><button class="btn pri" id="citeCopy">Copiar citação</button></div>
   <p>Cada notícia tem também a sua referência (jornal, data, número e página) e um botão para a copiar.</p>
   <h3>Reutilizar</h3>
   <p>Os casos georreferenciados, com coordenadas, tipo de localização, formas de luta e identificadores das notícias, podem ser copiados em CSV para abrir no QGIS ou numa folha de cálculo.</p>
   <div class="acts"><button class="btn pri" id="aCsv">Copiar casos em CSV</button><a class="btn" href="https://projetos.dhlab.fcsh.unl.pt/s/memorias-impressas-da-autogestao" target="_blank" rel="noopener">Coleção no Omeka S ↗</a></div>
   <h3>Licenças</h3>
   <p>Notícias e transcrições: projeto Memórias Impressas da Autogestão (CC BY-NC 4.0). Mapa de base: © contribuidores do OpenStreetMap (ODbL), Natural Earth e GeoNames (CC BY). Dados gerados a ${esc(D.meta.gerado)}.</p>
  </div>`;
  $('#citeCopy').onclick = () => navigator.clipboard.writeText(cite).then(() => toast('Citação copiada'), () => toast('Não foi possível copiar'));
  $('#aCsv').onclick = () => {
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const rows = [['id', 'nome', 'setor', 'lat', 'lon', 'tipo_localizacao', 'formas_de_luta', 'n_noticias', 'primeira', 'ultima', 'trabalhadores', 'ids_noticias', 'id_tabela'].join(',')]
      .concat(D.cases.map(c => [c.k, c.n, c.s, c.lat ?? '', c.lon ?? '', c.p || '', c.f.map(f => FORMS[f].l).join('; '), c.news.length, c.d0 || '', c.d1 || '', c.w || '', c.news.join(' '), c.csv.map(x => x.id).join(' ')].map(q).join(',')));
    navigator.clipboard.writeText(rows.join('\n')).then(() => toast(`${D.cases.length} casos copiados em CSV`), () => toast('Não foi possível copiar'));
  };
}

/* ================= UI binding & routing ================= */
function setHash(h) { const want = h ? '#' + h : ''; if (location.hash !== want) { routing = true; if (h) location.hash = h; else history.replaceState(null, '', location.pathname + location.search); setTimeout(() => routing = false, 0); } }
let routing = false;
function route() {
  if (routing) return;
  const h = location.hash.slice(1);
  if (!h || h === 'inicio') { markNav('home'); showView('home'); return; }
  if (h === 'metodo') { markNav('metodo'); showView('home'); requestAnimationFrame(() => $('#metodo').scrollIntoView()); return; }
  markNav('map'); showView('map');
  if (h.startsWith('caso-')) { const k = h.slice(5); if (CASE[k]) openCase(k, true, true); }
  else if (h.startsWith('noticia-')) { const id = +h.slice(8); if (NEWS[id]) { if (NEWS[id].cs[0]) openCase(NEWS[id].cs[0], true, true); openNews(id, true); } }
}
function bindUI() {
  let qt;
  $('#q').addEventListener('input', e => {
    clearTimeout(qt); const v = e.target.value; $('#sbox').classList.toggle('has', !!v);
    if (document.body.dataset.view !== 'map') return;
    qt = setTimeout(() => { setQuery(v); apply(); if (sel) openCase(sel, false, true); }, 220);
  });
  $('#q').addEventListener('keydown', e => { if (e.key === 'Enter' && document.body.dataset.view !== 'map') { setQuery(e.target.value); goMap('noticias'); } });
  $('#hform').addEventListener('submit', e => { e.preventDefault(); const v = $('#hq').value.trim(); if (!v) return; setQuery(v); goMap('noticias'); });
  $('#eForms').addEventListener('click', e => { const b = e.target.closest('[data-ef]'); if (!b) return; resetFilters(); st.forms = new Set([b.dataset.ef]); goMap('noticias'); });
  $('#eMonths').addEventListener('click', e => { const b = e.target.closest('[data-em]'); if (!b) return; resetFilters(); const [y, m] = b.dataset.em.split('-').map(Number); st.t0 = `${b.dataset.em}-01`; st.t1 = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); goMap('noticias'); });
  $('#eJournals').addEventListener('click', e => { const b = e.target.closest('[data-ej]'); if (!b) return; resetFilters(); st.j = b.dataset.ej; syncControls(); goMap('noticias'); });
  $('#qclr').onclick = () => { setQuery(''); if (document.body.dataset.view === 'map') apply(true); $('#q').focus(); };
  $('#forms').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; const f = b.dataset.f; st.forms.has(f) ? st.forms.delete(f) : st.forms.add(f); apply(true); });
  $('#forms').addEventListener('dblclick', e => { const b = e.target.closest('.chip'); if (!b) return; st.forms = new Set([b.dataset.f]); apply(true); });
  $('#fReset').onclick = () => { resetFilters(); setRange(null); };
  $$('#jseg button').forEach(b => b.onclick = () => { st.j = b.dataset.j; $$('#jseg button').forEach(x => x.setAttribute('aria-pressed', x === b)); apply(true); });
  $('#sect').onchange = e => { st.s = e.target.value; apply(); };
  $('#onlyNews').onchange = e => { st.only = e.target.checked; apply(true); };
  $('#tabC').onclick = () => setTab('casos');
  $('#tabN').onclick = () => setTab('noticias');
  $('#sort').onchange = e => { st.sort = e.target.value; renderList(); };
  $('#list').addEventListener('click', e => {
    const b = e.target.closest('.item'); if (!b) return;
    if (b.dataset.c) openCase(b.dataset.c);
    else if (b.dataset.n) { const n = NEWS[+b.dataset.n]; if (n.cs[0]) openCase(n.cs[0]); openNews(n.id); }
  });
  $('#dossier').addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) openNews(+b.dataset.n); });
  $$('.views button').forEach(b => b.onclick = () => map && map.flyToBounds(VIEWS[b.dataset.v], { duration: .7 }));
  $('#reader').addEventListener('click', e => { if (e.target === $('#reader')) closeNews(); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if ($('#reader').classList.contains('open')) closeNews(); else if ($('#dossier').classList.contains('open')) closeCase(); }
    if (e.key === '/' && document.activeElement !== $('#q') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $('#q').focus(); }
    if ($('#reader').classList.contains('open') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const b = $(e.key === 'ArrowLeft' ? '#rPrev' : '#rNext'); if (b && !b.disabled) b.click(); }
  });
  addEventListener('hashchange', route);
  bindTL();
  addEventListener('resize', () => map && map.invalidateSize());
}
}
