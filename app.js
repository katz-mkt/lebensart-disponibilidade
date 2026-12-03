/* Lebensart · Disponibilidade — fachada interativa + vista 360 do andar */
(() => {
'use strict';
const C = window.LB;
if (C.fontCss){ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = C.fontCss; document.head.appendChild(l); }
const $ = (id) => document.getElementById(id);
const SVGNS = 'http://www.w3.org/2000/svg';
const fmtArea = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtMoney = (n) => 'R$ ' + Math.round(n).toLocaleString('pt-BR');
const ord = (n) => n + 'º';

/* ------------------------------------------------------------------
   UNIDADES (87): pav. 2–15 finais 01–05; duplex 06/07 (sala no andar
   ímpar, suíte no par de baixo); cobertura 1601–1603.
------------------------------------------------------------------ */
const UNITS = [];
const BY_ID = new Map();
function addUnit(u){ UNITS.push(u); BY_ID.set(u.id, u); }
for (let f = 2; f <= 15; f++){
  ['01','02','03','04','05'].forEach(k => addUnit({ id: f + k, key: k, floor: f, lo: f, hi: f }));
  if (f % 2 === 1) ['06','07'].forEach(k => addUnit({ id: f + k, key: k, floor: f, lo: f - 1, hi: f }));
}
['C01','C02','C03'].forEach(k => addUnit({ id: '16' + k.slice(1), key: k, floor: 16, lo: 16, hi: 16 }));
UNITS.forEach(u => { u.status = 'disp'; u.price = null; u.obs = ''; u.t = Object.assign({}, C.types[u.key], (C.special || {})[u.id]); });

/* rooftop: não é unidade à venda; abre a vista do topo com o lazer no painel */
const RT = C.rooftop;
const ROOF = { id: 'R', roof: true, key: 'R', floor: 'r' };
C.face.R = { yaw: RT.yaw, label: 'Vale' };

const STATUS_TXT = { disp: 'Disponível', res: 'Reservado', vend: 'Vendido', ind: 'Indisponível' };
function normStatus(s){
  s = String(s || '').trim().toLowerCase();
  if (s.startsWith('vend')) return 'vend';
  if (s.startsWith('indisp')) return 'ind';
  if (s.startsWith('res')) return 'res';
  return 'disp';
}
function floorLabel(u){
  if (u.key === '06' || u.key === '07') return 'Duplex · ' + ord(u.lo) + ' e ' + ord(u.hi) + ' pavimentos';
  if (u.floor === 16) return 'Cobertura · 16º pavimento';
  return ord(u.floor) + ' pavimento';
}

/* ------------------------------------------------------------------
   PLANILHA (Google Sheets via gviz/JSONP — não precisa de chave)
------------------------------------------------------------------ */
let syncTimer = null;
function loadSheet(){
  const cb = '__lbSheet' + Date.now();
  let done = false;
  const s = document.createElement('script');
  const kill = () => { delete window[cb]; s.remove(); };
  window[cb] = (resp) => {
    done = true; kill();
    try { applySheet(resp); setSync('ok'); } catch (e) { console.warn(e); setSync('fail'); }
  };
  s.src = 'https://docs.google.com/spreadsheets/d/' + C.sheetId +
          '/gviz/tq?tqx=out:json;responseHandler:' + cb +
          '&headers=1&sheet=' + encodeURIComponent(C.sheetTab) + '&_=' + Date.now();
  s.onerror = () => { if (!done){ kill(); setSync('fail'); } };
  document.head.appendChild(s);
  setTimeout(() => { if (!done){ window[cb] = () => {}; s.remove(); setSync('fail'); } }, 9000);
}
function applySheet(resp){
  if (!resp || resp.status === 'error') throw new Error('planilha sem acesso');
  const cols = resp.table.cols.map(c => (c.label || '').trim().toLowerCase());
  const idx = (pre) => cols.findIndex(l => l.startsWith(pre));
  const iU = idx('unidade'), iS = idx('status'), iV = idx('valor'), iO = idx('observ');
  if (iU < 0 || iS < 0) throw new Error('colunas não encontradas');
  resp.table.rows.forEach(r => {
    const c = r.c || [];
    const cell = (i) => (i >= 0 && c[i]) ? c[i] : null;
    const idv = cell(iU); if (!idv || idv.v == null) return;
    const id = String(typeof idv.v === 'number' ? Math.round(idv.v) : idv.v).trim();
    const u = BY_ID.get(id); if (!u) return;
    u.status = normStatus(cell(iS) && cell(iS).v);
    const v = cell(iV);
    u.price = (v && typeof v.v === 'number' && v.v > 0) ? v.v : null;
    const o = cell(iO); u.obs = (o && o.v) ? String(o.v) : '';
  });
  refreshStatus();
}
function setSync(state){
  const el = $('syncState');
  if (state === 'ok'){
    const t = new Date();
    el.textContent = 'atualizada às ' + t.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    el.className = 'ok';
  } else if (state === 'fail'){
    el.textContent = 'tabela de referência';
    el.className = 'fail';
    el.title = 'Não foi possível ler a planilha. Verifique se ela está compartilhada como "Qualquer pessoa com o link".';
  }
  clearTimeout(syncTimer);
  syncTimer = setTimeout(loadSheet, C.refreshSeconds * 1000);
}

/* ------------------------------------------------------------------
   FACHADA
------------------------------------------------------------------ */
let viewIdx = 0, filter = 'all', hoverId = null, pinnedId = null;
const facade = $('facade'), keymap = $('keymap');
const isTouch = matchMedia('(hover: none)').matches;

/* geometria medida (geometry.js): linhas das lajes em pixels da imagem panorâmica */
C.views.forEach(v => {
  const G = window.LB_GEO && window.LB_GEO[v.id];
  if (!G) return;
  v.faces = G.faces; v.cols = G.cols; v.cob = G.cob; v.callouts = G.callouts;
  if (v.wide) v.wide.xf = [1, 0, 0];
});
function interp(xs, ys, x){
  const n = xs.length;
  if (x <= xs[0]) return ys[0] + (ys[1] - ys[0]) * (x - xs[0]) / (xs[1] - xs[0]);
  if (x >= xs[n - 1]) return ys[n - 1] + (ys[n - 1] - ys[n - 2]) * (x - xs[n - 1]) / (xs[n - 1] - xs[n - 2]);
  let i = 1; while (xs[i] < x) i++;
  return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
}
function slabY(face, x, f){ return interp(face.xs, face.ys[String(f)], x); }
function polyFor(view, col, lo, hi){
  const F = view.faces[col[0]], x0 = Math.min(col[1], col[2]), x1 = Math.max(col[1], col[2]);
  const xs = [x0].concat(F.xs.filter(x => x > x0 + 0.5 && x < x1 - 0.5), [x1]);
  const bot = xs.map(x => [x, slabY(F, x, lo)]);
  const top = xs.slice().reverse().map(x => [x, slabY(F, x, hi + 1)]);
  return bot.concat(top).map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
}

/* rooftop: da laje do 17º até o topo do coroamento (k = altura medida em andares) */
function roofPts(v){
  const K = RT.k[v.id] || {};
  const faces = Object.keys(v.faces).map(k => [k, v.faces[k]]).sort((a, b) => a[1].xs[0] - b[1].xs[0]);
  const bot = [], top = [];
  faces.forEach(([k, F]) => F.xs.forEach((x, i) => {
    const y17 = F.ys['17'][i], h = F.ys['16'][i] - y17;
    bot.push([x, y17]); top.push([x, y17 - (K[k] || 1) * h]);
  }));
  if (RT.top && RT.top[v.id]) return bot.concat(RT.top[v.id].slice().reverse());
  return bot.concat(top.reverse());
}
/* enquadramento: o prédio inteiro (com telhado e pódio) sempre visível; o resto da foto preenche a tela */
function buildingBox(v){
  if (v._bb) return v._bb;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  Object.values(v.faces).forEach(F => {
    x0 = Math.min(x0, ...F.xs); x1 = Math.max(x1, ...F.xs);
    y0 = Math.min(y0, ...F.ys['17']); y1 = Math.max(y1, ...F.ys['2']);
  });
  y0 = Math.min(y0, ...roofPts(v).map(p => p[1]));
  const h = y1 - y0, w = x1 - x0;
  return (v._bb = { x0: x0 - w * 0.12, x1: x1 + w * 0.12, y0: y0 - h * 0.10, y1: Math.min(v.wide.H, y1 + h * 0.16) });
}
function fitView(v){
  const wide = v.wide; if (!wide) return;
  const st = $('stage').getBoundingClientRect(); if (!st.width || !st.height) return;
  const A = st.width / st.height, W = wide.W, H = wide.H, B = buildingBox(v);
  let vw, vh;
  if (A >= W / H){ vw = W; vh = W / A; } else { vh = H; vw = H * A; }
  if (vh < B.y1 - B.y0){ vh = B.y1 - B.y0; vw = vh * A; }
  if (vw < B.x1 - B.x0){ vw = B.x1 - B.x0; vh = vw / A; }
  let vx = vw <= W ? Math.max(0, Math.min(W - vw, (B.x0 + B.x1) / 2 - vw / 2)) : (W - vw) / 2;
  let vy = H - vh;                               // prefere mostrar a base
  if (vy > B.y0) vy = B.y0;                      // mas nunca corta o topo do prédio
  if (vh <= H) vy = Math.max(0, Math.min(H - vh, vy)); else vy = H - vh;
  facade.setAttribute('viewBox', [vx, vy, vw, vh].map(n => n.toFixed(1)).join(' '));
}
addEventListener('resize', () => { const v = C.views[viewIdx]; if (v.wide){ fitView(v); placeCallouts(); } });

function buildFacade(){
  const v = C.views[viewIdx];
  const wide = v.wide;
  facade.innerHTML = '';
  $('stage').classList.toggle('is-wide', !!wide);
  const img = document.createElementNS(SVGNS, 'image');
  img.setAttribute('x', 0); img.setAttribute('y', 0); img.setAttribute('preserveAspectRatio', 'none');
  if (wide){
    // imagem panorâmica: ocupa a tela toda, sem recorte visível
    facade.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    fitView(v);
    img.setAttribute('href', wide.img); img.setAttribute('width', wide.W); img.setAttribute('height', wide.H);
    facade.appendChild(img);
  } else {
    facade.setAttribute('viewBox', v.box.join(' '));
    facade.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    img.setAttribute('href', v.img); img.setAttribute('width', v.W); img.setAttribute('height', v.H);
    const [bx, by, bw, bh] = v.box;
    facade.insertAdjacentHTML('afterbegin',
      '<defs><linearGradient id="gx" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".1" stop-color="#fff"/><stop offset=".9" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="gy" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".07" stop-color="#fff"/><stop offset=".93" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<mask id="mx" maskUnits="userSpaceOnUse" x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '"><rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" fill="url(#gx)"/></mask>' +
      '<mask id="my" maskUnits="userSpaceOnUse" x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '"><rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" fill="url(#gy)"/></mask></defs>');
    const gm = document.createElementNS(SVGNS, 'g'); gm.setAttribute('mask', 'url(#my)');
    img.setAttribute('mask', 'url(#mx)');
    gm.appendChild(img); facade.appendChild(gm);
  }
  const gAll = document.createElementNS(SVGNS, 'g'); gAll.setAttribute('class', 'units');
  if (wide) gAll.setAttribute('transform', 'matrix(' + wide.xf[0] + ' 0 0 ' + wide.xf[0] + ' ' + wide.xf[1] + ' ' + wide.xf[2] + ')');
  UNITS.forEach(u => {
    const cols = (u.floor === 16 ? v.cob : v.cols).filter(c => c[3] === u.key);
    if (!cols.length) return;
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', 'unit');
    g.dataset.id = u.id; g.dataset.floor = u.floor;
    g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
    g.setAttribute('aria-label', 'Unidade ' + u.id);
    cols.forEach(c => {
      const pg = document.createElementNS(SVGNS, 'polygon');
      pg.setAttribute('points', polyFor(v, c, u.lo, u.hi));
      g.appendChild(pg);
    });
    gAll.appendChild(g);
  });
  const gr = document.createElementNS(SVGNS, 'g');
  gr.setAttribute('class', 'roof'); gr.dataset.id = 'R';
  gr.setAttribute('tabindex', '0'); gr.setAttribute('role', 'button'); gr.setAttribute('aria-label', 'Rooftop · lazer');
  const rp = document.createElementNS(SVGNS, 'polygon');
  rp.setAttribute('points', roofPts(v).map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '));
  gr.appendChild(rp); gAll.appendChild(gr);
  facade.appendChild(gAll);
  $('backdrop').style.backgroundImage = 'url("' + (wide ? wide.img : v.img) + '")';
  $('viewLabel').textContent = v.label;
  $('turnTxt').textContent = C.views[(viewIdx + 1) % C.views.length].turnTxt;
  requestAnimationFrame(placeCallouts);
  refreshStatus();
  buildKeymap();
}

function matches(u){
  if (filter === 'all') return true;
  if (filter === 'disp') return u.status === 'disp';
  return u.t.group === filter;
}
function refreshStatus(){
  facade.querySelectorAll('.unit').forEach(g => {
    const u = BY_ID.get(g.dataset.id);
    g.classList.remove('st-disp', 'st-res', 'st-vend', 'st-ind');
    g.classList.add('st-' + u.status);
    g.classList.toggle('is-match', filter !== 'all' && matches(u));
    g.classList.toggle('is-dim', filter !== 'all' && !matches(u));
  });
  $('nDisp').textContent = UNITS.filter(u => u.status === 'disp').length;
  if (drawerOpen) buildDrawer();
  if (current) fillPanel(current);
  if (hoverId) showCardFor(hoverId);
}

/* mapa-chave: quais finais aparecem nesta face */
function buildKeymap(){
  const v = C.views[viewIdx];
  const visible = new Set(v.cols.map(c => c[3]));
  keymap.innerHTML = '';
  const core = document.createElementNS(SVGNS, 'polygon');
  core.setAttribute('points', C.keymap.core); core.setAttribute('class', 'km-core');
  keymap.appendChild(core);
  Object.keys(C.keymap).filter(k => k !== 'core').forEach(k => {
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', 'km-unit' + (visible.has(k) ? ' is-vis' : ''));
    g.dataset.key = k;
    const pg = document.createElementNS(SVGNS, 'polygon'); pg.setAttribute('points', C.keymap[k]);
    const pts = C.keymap[k].split(' ').map(p => p.split(',').map(Number));
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const t = document.createElementNS(SVGNS, 'text'); t.setAttribute('x', cx); t.setAttribute('y', cy + 8); t.textContent = k;
    g.appendChild(pg); g.appendChild(t);
    g.addEventListener('click', () => {
      if (!visible.has(k)){
        const i = C.views.findIndex(vv => vv.cols.some(c => c[3] === k));
        if (i >= 0) turnTo(i);
      }
      filterKey = (filterKey === k) ? null : k; markKey();
    });
    keymap.appendChild(g);
  });
  // seta indicando de onde se olha
  const eye = document.createElementNS(SVGNS, 'path');
  eye.setAttribute('class', 'km-eye');
  const EYE = { frente: 'M905 290 l-18 -18 M905 290 l-4 -24 M905 290 l-24 -4',
                leste:  'M1455 300 l18 -18 M1455 300 l-2 -24 M1455 300 l24 2',
                fundos: 'M1035 665 l-16 14 M1035 665 l-22 2 M1035 665 l2 22' };
  eye.setAttribute('d', EYE[v.id] || EYE.frente);
  keymap.appendChild(eye);
  markKey();
}
let filterKey = null;
function markKey(){
  keymap.querySelectorAll('.km-unit').forEach(g => {
    g.classList.toggle('is-key', g.dataset.key === filterKey);
    const hu = hoverId && BY_ID.get(hoverId);
    g.classList.toggle('is-hover', !!hu && (hu.key === g.dataset.key || (hu.floor === 16 && false)));
  });
  facade.querySelectorAll('.unit').forEach(g => {
    g.classList.toggle('is-col', !!filterKey && BY_ID.get(g.dataset.id).key === filterKey);
  });
}

function turnTo(i){
  if (i === viewIdx) return;
  const stage = $('stage');
  const dir = i > viewIdx ? 1 : -1;
  stage.classList.add('turn-out'); stage.style.setProperty('--dir', dir);
  hideCard();
  setTimeout(() => {
    viewIdx = i; buildFacade();
    stage.classList.remove('turn-out'); stage.classList.add('turn-in');
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('turn-in')));
  }, 380);
}
const nextView = () => turnTo((viewIdx + 1) % C.views.length);
$('btnTurn').addEventListener('click', nextView);
$('btnTurnTop').addEventListener('click', nextView);

/* interação na fachada */
function unitFromEvent(e){ const g = e.target.closest && e.target.closest('.unit, .roof'); return g ? g.dataset.id : null; }
function setHover(id, quiet){
  if (id === hoverId) return;
  hoverId = id;
  facade.querySelectorAll('.unit').forEach(g => {
    g.classList.toggle('is-hover', g.dataset.id === id);
    const u = id && BY_ID.get(id);
    g.classList.toggle('is-floor', !!u && g.dataset.id !== id && +g.dataset.floor === u.floor);
  });
  const r = facade.querySelector('.roof'); if (r) r.classList.toggle('is-hover', id === 'R');
  markKey();
  if (id && !quiet) showCardFor(id); else hideCard();
}
facade.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const id = unitFromEvent(e);
  setHover(id);
  if (id) placeCard(e.clientX, e.clientY);
});
facade.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !pinnedId) setHover(null); });
facade.addEventListener('click', (e) => {
  const id = unitFromEvent(e);
  if (!id){ pinnedId = null; setHover(null); return; }
  if (isTouch && pinnedId !== id){
    pinnedId = id; setHover(id); placeCard(e.clientX, e.clientY); return;
  }
  openUnit(id);
});
facade.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' '){ const id = unitFromEvent(e); if (id){ e.preventDefault(); openUnit(id); } }
});
facade.addEventListener('focusin', (e) => {
  const id = unitFromEvent(e); if (!id) return;
  setHover(id); const r = e.target.getBoundingClientRect(); placeCard(r.right, r.top + r.height / 2);
});

const card = $('ucard');
function showCardFor(id){ if (id === 'R') showRoofCard(); else showCard(BY_ID.get(id)); }
function showRoofCard(){
  $('cFloor').textContent = '17º pavimento';
  $('cNum').textContent = 'Rooftop';
  $('cMeta').textContent = 'Lazer com spa, sauna, lounge, gourmet e varanda para o Vale';
  $('cPrice').textContent = '';
  const b = $('cBadge'); b.textContent = 'Lazer'; b.className = 'badge b-lazer';
  card.classList.add('is-roof');
  card.classList.toggle('is-touch', isTouch);
  card.hidden = false;
}
function showCard(u){
  card.classList.remove('is-roof');
  $('cFloor').textContent = floorLabel(u);
  $('cNum').textContent = u.id;
  $('cMeta').textContent = u.t.tipo + ' ' + u.t.sub + ' · ' + fmtArea(u.t.area) + ' m²';
  $('cPrice').textContent = u.price ? fmtMoney(u.price) : '';
  const b = $('cBadge'); b.textContent = STATUS_TXT[u.status]; b.className = 'badge b-' + u.status;
  card.classList.toggle('is-touch', isTouch);
  card.hidden = false;
}
function hideCard(){ card.hidden = true; cline.hidden = true; }
/* o cartão fica sempre AO LADO do prédio (nunca na frente), com uma linha-guia até a unidade */
const cline = document.createElement('div'); cline.className = 'card-line'; cline.hidden = true;
document.getElementById('building').appendChild(cline);
function placeCard(){
  const g = hoverId && facade.querySelector('[data-id="' + hoverId + '"]');
  const all = facade.querySelector('.units');
  if (!g || !all) return;
  const ub = g.getBoundingClientRect(), bb = all.getBoundingClientRect();
  const pad = 12, cy = ub.top + ub.height / 2;
  // tenta: cartão inteiro afastado; depois cartão estreito colado ao lado; por último, faixa compacta acima/abaixo
  const tries = [{ w: 270, gap: 56, cls: '' }, { w: 210, gap: 14, cls: 'is-slim' }];
  let side = 'b', left = 0, pick = null;
  for (const t of tries){
    if (bb.right + t.gap + t.w <= innerWidth - pad){ side = 'r'; left = bb.right + t.gap; pick = t; break; }
    if (bb.left - t.gap - t.w >= pad){ side = 'l'; left = bb.left - t.gap - t.w; pick = t; break; }
  }
  card.classList.toggle('is-slim', !!pick && pick.cls === 'is-slim');
  card.classList.toggle('is-compact', side === 'b');
  const w = card.offsetWidth, h = card.offsetHeight;
  let top;
  if (side === 'b'){
    left = Math.max(pad, (innerWidth - w) / 2);
    if (bb.top - 8 - h >= 60) top = bb.top - 8 - h;
    else top = Math.max(bb.bottom + 6, innerHeight - h - 6);
  } else top = Math.max(76, Math.min(innerHeight - h - 80, cy - h / 2));
  card.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
  if (side === 'b'){ cline.hidden = true; return; }
  const y = Math.max(top + 14, Math.min(top + h - 14, cy));
  const x0 = side === 'r' ? bb.right : left + w, x1 = side === 'r' ? left : bb.left;
  cline.style.transform = 'translate(' + Math.round(Math.min(x0, x1)) + 'px,' + Math.round(y) + 'px)';
  cline.style.width = Math.max(0, Math.round(Math.abs(x1 - x0))) + 'px';
  cline.hidden = false;
}
$('cGo').addEventListener('click', () => { if (hoverId) openUnit(hoverId); });

/* filtros */
document.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => {
  filter = (filter === b.dataset.f && b.dataset.f !== 'all') ? 'all' : b.dataset.f;
  document.querySelectorAll('.chip').forEach(x => x.classList.toggle('is-on', x.dataset.f === filter));
  refreshStatus();
}));

/* gaveta "Explorar a torre" (lista de pavimentos) */
let drawerOpen = false;
function buildDrawer(){
  const list = $('drList'); list.innerHTML = '';
  const rr = document.createElement('div'); rr.className = 'dr-row';
  rr.innerHTML = '<div class="dr-num">17</div><div class="dr-info"><b>Rooftop</b><span>Lazer · spa, sauna, lounge e gourmet</span></div><div class="dr-units"><button class="du du-roof" type="button">Ver lazer</button></div>';
  rr.querySelector('button').addEventListener('click', () => { closeDrawer(); openUnit('R'); });
  list.appendChild(rr);
  for (let f = 16; f >= 2; f--){
    const us = UNITS.filter(u => u.floor === f);
    const nd = us.filter(u => u.status === 'disp').length;
    const row = document.createElement('div'); row.className = 'dr-row';
    const kind = f === 16 ? 'Cobertura linear' : (f % 2 ? 'Tipo · com sala dos duplex' : 'Tipo · com suítes dos duplex');
    row.innerHTML = '<div class="dr-num">' + f + '</div><div class="dr-info"><b>' + (f === 16 ? 'Cobertura' : ord(f) + ' pavimento') +
      '</b><span>' + kind + ' · ' + nd + (nd === 1 ? ' disponível' : ' disponíveis') + '</span></div><div class="dr-units"></div>';
    const box = row.querySelector('.dr-units');
    us.forEach(u => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'du b-' + u.status + (matches(u) ? '' : ' is-dim');
      b.innerHTML = u.id + (u.key === '06' || u.key === '07' ? '<small>duplex</small>' : '');
      b.title = u.t.tipo + ' ' + u.t.sub + ' · ' + fmtArea(u.t.area) + ' m² · ' + STATUS_TXT[u.status];
      b.addEventListener('click', () => { closeDrawer(); openUnit(u.id); });
      b.addEventListener('mouseenter', () => setHover(u.id, true));
      box.appendChild(b);
    });
    row.addEventListener('mouseenter', () => highlightFloor(f));
    list.appendChild(row);
  }
  list.onmouseleave = () => { highlightFloor(null); setHover(null); };
}
function highlightFloor(f){
  facade.querySelectorAll('.unit').forEach(g => {
    const u = BY_ID.get(g.dataset.id);
    g.classList.toggle('is-floorsel', f != null && (u.floor === f || (u.lo <= f && u.hi >= f)));
  });
}
function openDrawer(){ buildDrawer(); drawerOpen = true; $('drawer').classList.add('is-open'); $('drawer').setAttribute('aria-hidden', 'false'); $('drawerBg').hidden = false; hideCard(); }
function closeDrawer(){ drawerOpen = false; $('drawer').classList.remove('is-open'); $('drawer').setAttribute('aria-hidden', 'true'); $('drawerBg').hidden = true; highlightFloor(null); }
$('btnExplore')?.addEventListener('click', openDrawer);
$('drawerClose').addEventListener('click', closeDrawer);
$('drawerBg').addEventListener('click', closeDrawer);

/* chamadas com linha-guia na fachada */
function placeCallouts(){
  const v = C.views[viewIdx], box = $('callouts'); box.innerHTML = '';
  const ctm = facade.getScreenCTM(); if (!ctm) return;
  const sr = $('stage').getBoundingClientRect();
  (v.callouts || []).forEach(c => {
    const F = v.faces[c.face];
    const y = (slabY(F, c.x, Math.floor(c.f)) + slabY(F, c.x, Math.floor(c.f) + 1)) / 2;
    const pt = facade.createSVGPoint(); const xf = v.wide ? v.wide.xf : [1, 0, 0]; pt.x = xf[0] * c.x + xf[1]; pt.y = xf[0] * y + xf[2];
    const s = pt.matrixTransform(ctm);
    const el = document.createElement('div');
    el.className = 'callout' + (c.left ? ' to-left' : '');
    el.style.left = (s.x - sr.left) + 'px'; el.style.top = (s.y - sr.top) + 'px';
    el.innerHTML = '<i></i><span>' + c.text + '</span>';
    box.appendChild(el);
    // não deixa a chamada passar por cima do texto da esquerda nem do mapa
    const lr = el.querySelector('span').getBoundingClientRect();
    for (const sel of ['.intro', '.keymap']){
      const o = document.querySelector(sel); if (!o || !o.offsetParent) continue;
      const r = o.getBoundingClientRect();
      if (!(lr.right < r.left || lr.left > r.right || lr.bottom < r.top || lr.top > r.bottom)) { el.remove(); break; }
    }
  });
}
addEventListener('resize', placeCallouts);

/* ------------------------------------------------------------------
   VISTA DO ANDAR (360 equirretangular, WebGL)
------------------------------------------------------------------ */
let current = null;
const canvas = $('gl');
let gl = null, U = {}, texCur = null, texNext = null, mix = 1, fading = false;
let yaw = 0, pitch = 0, fov = 1.15, yawTarget = null, autoRot = false, dragging = false;
const FOV_MIN = 0.55, FOV_MAX = 1.75, PITCH_MAX = 1.48;
const texCache = new Map();

function initGL(){
  gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return false;
  const VS = 'attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uRes;uniform float uFov,uYaw,uPitch,uMix;uniform sampler2D uA,uB;
const float PI=3.141592653589793;
void main(){
  vec2 ndc=(gl_FragCoord.xy/uRes)*2.0-1.0;
  float t=tan(uFov*0.5);
  vec3 d=normalize(vec3(ndc.x*t*(uRes.x/uRes.y),ndc.y*t,-1.0));
  float cp=cos(uPitch),sp=sin(uPitch);
  d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);
  float cy=cos(uYaw),sy=sin(uYaw);
  d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);
  vec2 uv=vec2(atan(-d.x,d.z)/(2.0*PI)+0.5,acos(clamp(d.y,-1.0,1.0))/PI);
  gl_FragColor=mix(texture2D(uA,uv),texture2D(uB,uv),uMix);
}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  ['uRes', 'uFov', 'uYaw', 'uPitch', 'uMix', 'uA', 'uB'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
  gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
  requestAnimationFrame(frame);
  return true;
}
function makeTex(img){
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  // WebGL1: textura que não é potência de 2 (ex.: 6144 px) só funciona com CLAMP_TO_EDGE
  const pot = (n) => (n & (n - 1)) === 0;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, pot(img.width) ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
/* versão leve (2048 px): abre rápido; fica em cache para trocar de andar sem espera */
function loadPano(floor){
  if (texCache.has(floor)) return Promise.resolve(texCache.get(floor));
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const t = makeTex(img);
      texCache.set(floor, t);
      if (texCache.size > 5){
        for (const [k, tx] of texCache){ if (k !== floor && tx !== texCur && tx !== texNext){ gl.deleteTexture(tx); texCache.delete(k); break; } }
      }
      res(t);
    };
    img.onerror = rej;
    img.src = 'pano/pano_' + floor + '.webp';
  });
}
/* alta resolução (6144 px no computador, 4096 px no celular): só do andar aberto */
let hd = { floor: null, tex: null }, hdTrash = [];
function hdDir(){
  if (/[?&]hd=0/.test(location.search)) return null;
  const m = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  return m >= 8192 ? 'hd' : (m >= 4096 ? 'md' : null);
}
function loadHD(u){
  const dir = hdDir(), f = u.floor;
  if (!dir || hd.floor === f) return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => {
      if (!current || current.floor !== f) return;
      const t = makeTex(img);
      if (hd.tex) hdTrash.push(hd.tex);
      hd = { floor: f, tex: t };
      texNext = t; mix = 0; fading = true;      // troca suave da versão leve para a nítida
    });
  };
  img.src = 'pano/' + dir + '/pano_' + f + '.webp';
}
let last = 0;
function frame(now){
  const dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
  if ($('floor').classList.contains('is-on')){
    if (yawTarget !== null && !dragging){
      let d = yawTarget - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      yaw += d * Math.min(1, dt * 3.2);
      if (Math.abs(d) < 0.002) yawTarget = null;
    } else if (autoRot && !dragging) yaw -= dt * 0.055;
    if (fading){ mix = Math.min(1, mix + dt * 1.9); if (mix >= 1){ fading = false; texCur = texNext; } }
    if (!fading && hdTrash.length){ hdTrash = hdTrash.filter(t => { if (t !== texCur && t !== texNext){ gl.deleteTexture(t); return false; } return true; }); }
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h){ canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(U.uRes, w, h); gl.uniform1f(U.uFov, fov); gl.uniform1f(U.uYaw, yaw);
    gl.uniform1f(U.uPitch, pitch); gl.uniform1f(U.uMix, mix);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texCur || texNext);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texNext || texCur);
    if (texCur || texNext) gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(frame);
}
const deg = (d) => d * Math.PI / 180;
function faceUnit(){ if (current) yawTarget = deg(C.face[current.key].yaw); }

function showFloorPano(u, firstOpen){
  const f = u.floor;
  $('spin').classList.add('on');
  loadPano(f).then(t => {
    if (current !== u) return;
    $('spin').classList.remove('on');
    if (!texCur || firstOpen){ texCur = t; texNext = t; mix = 1; }
    else if (t !== texCur){ texNext = t; mix = 0; fading = true; }
    if (firstOpen){ yaw = deg(C.face[u.key].yaw) + 0.9; pitch = -0.08; fov = 1.15; }
    faceUnit();
    loadHD(u);
    [f + 1, f - 1].forEach(n => { if (n >= 2 && n <= 16) loadPano(n).catch(() => {}); });
  }).catch(() => $('spin').classList.remove('on'));
}

function fillRoof(){
  const b = $('pBadge'); b.textContent = 'Lazer · 17º pavimento'; b.className = 'badge b-lazer';
  $('pPre').textContent = 'Lazer'; $('pNum').textContent = 'Rooftop';
  $('rFacts').innerHTML = RT.facts.map(f => '<div><b>' + f[0] + '</b><span>' + f[1] + '</span></div>').join('');
  const list = $('rList');
  if (!list.children.length){
    RT.items.forEach((it, i) => {
      const li = document.createElement('li');
      li.innerHTML = '<button type="button"><i></i><span>' + it.nome + '</span></button>';
      li.querySelector('button').addEventListener('click', () => pickRoof(i));
      list.appendChild(li);
    });
    pickRoof(0);
  }
  const box = $('rCob'); box.innerHTML = '';
  UNITS.filter(x => x.floor === 16).forEach(x => {
    const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'du b-' + x.status;
    bt.innerHTML = x.id + '<small>' + fmtArea(x.t.area) + ' m²</small>';
    bt.title = 'Cobertura linear · ' + STATUS_TXT[x.status];
    bt.addEventListener('click', () => openUnit(x.id));
    box.appendChild(bt);
  });
  const cta = $('pCta');
  cta.firstChild.textContent = 'Quero conhecer o Lebensart ';
  cta.href = waLink('Olá! Vi o rooftop do Lebensart e quero saber mais sobre o empreendimento.');
  $('fEyebrow').textContent = 'Vista real a ~' + RT.alt + ' m · topo do edifício';
  $('fTitle').textContent = 'Rooftop';
  $('fBrandSub').textContent = 'Vista real do rooftop';
  $('stUp').onclick = $('stDown').onclick = null;
}
function pickRoof(i){
  const it = RT.items[i];
  $('rMain').src = it.img; $('rMain').alt = it.nome; $('rCap').textContent = it.nome;
  [...$('rList').children].forEach((li, j) => li.classList.toggle('is-on', j === i));
}
function fillPanel(u){
  $('panel').classList.toggle('is-roof', !!u.roof);
  if (u.roof) return fillRoof();
  $('pPre').textContent = 'Unidade';
  $('fBrandSub').textContent = 'Vista real do andar';
  $('stRoof').hidden = u.floor !== 16;
  $('stRoof').onclick = () => openUnit('R');
  $('pNum').textContent = u.id;
  $('pArea').textContent = fmtArea(u.t.area);
  $('pTipo').textContent = u.t.tipo; $('pTipoSub').textContent = u.t.sub;
  const up = C.unitPlans[u.key];
  const ex = u.t.extra || (up && up.extra);
  if (ex){ $('pExtra').textContent = ex[0]; $('pExtraSub').textContent = ex[1]; }
  else { $('pExtra').textContent = C.face[u.key].label; $('pExtraSub').textContent = 'orientação'; }
  const b = $('pBadge'); b.textContent = STATUS_TXT[u.status]; b.className = 'badge b-' + u.status;
  $('pPrice').textContent = u.price ? fmtMoney(u.price) : '';
  $('pObs').textContent = u.obs || (u.key === '06' || u.key === '07' ? 'Sala e cozinha no ' + ord(u.hi) + ' andar, suíte no ' + ord(u.lo) + '. A vista mostrada é a do ' + ord(u.hi) + '.' : '');
  // planta: humanizada da unidade (tipos 01–07) ou pavimento da cobertura com marcador
  const pin = $('pPin');
  let img, cap;
  if (up){ img = up.img; cap = u.t.cap || up.cap || ''; pin.hidden = true; }
  else {
    const plan = C.plans.cobertura; img = plan.img; cap = plan.cap;
    const p = C.pins[u.key]; pin.hidden = false; pin.style.left = p[0] + '%'; pin.style.top = p[1] + '%';
  }
  if (!$('pPlan').src.endsWith(img)) $('pPlan').src = img;
  $('pPlanCap').textContent = cap;
  $('pPlanFig').classList.toggle('is-cob', !up);
  const sold = u.status === 'vend' || u.status === 'ind';
  const cta = $('pCta');
  cta.firstChild.textContent = (sold ? 'Ver unidades parecidas' : 'Quero esta unidade') + ' ';
  cta.href = waLink(sold ? 'Olá! Vi que a unidade ' + u.id + ' do Lebensart não está disponível. Quais opções parecidas estão disponíveis?' :
                          'Olá! Tenho interesse na unidade ' + u.id + ' do Lebensart (' + u.t.tipo + ', ' + fmtArea(u.t.area) + ' m²).');
  const alt = 4 + (u.floor - 1) * 3; // altura aproximada do drone (tour: 2º andar ≈ 7 m)
  $('fEyebrow').textContent = 'Vista real a ~' + alt + ' m · ' + C.face[u.key].label;
  $('fTitle').textContent = ord(u.floor) + ' andar';
  // mesmo final, outro andar
  const sib = (d) => {
    const same = UNITS.filter(x => x.key === u.key && (d > 0 ? x.floor > u.floor : x.floor < u.floor))
                      .sort((a, b) => d > 0 ? a.floor - b.floor : b.floor - a.floor)[0];
    if (same) return same;
    // 15º ↔ 16º: a cobertura que fica sobre este final (e vice-versa), pela sobreposição nas fachadas
    if (d > 0 && u.floor === 15) return BY_ID.get('16' + stackKey(u.key, false).slice(1));
    if (d < 0 && u.floor === 16) return BY_ID.get('15' + stackKey(u.key, true));
  };
  [['stUp', 1], ['stDown', -1]].forEach(([id, d]) => {
    const s = sib(d), el = $(id);
    el.hidden = !s;
    if (s) $(id + 'Txt').textContent = ord(s.floor) + ' andar' + (s.floor === 16 && u.floor !== 16 ? ' · cobertura ' + s.id : '');
    el.onclick = () => { if (s) location.hash = '#u/' + s.id; };
  });
}
/* final do 15º que mais se sobrepõe à cobertura (ou o contrário), medido nas três fachadas */
function stackKey(key, fromCob){
  const score = {};
  C.views.forEach(v => {
    const A = (fromCob ? v.cob : v.cols).filter(c => c[3] === key), B = fromCob ? v.cols : v.cob;
    A.forEach(a => B.forEach(b => {
      if (a[0] !== b[0]) return;
      const o = Math.min(Math.max(a[1], a[2]), Math.max(b[1], b[2])) - Math.max(Math.min(a[1], a[2]), Math.min(b[1], b[2]));
      if (o > 0) score[b[3]] = (score[b[3]] || 0) + o;
    }));
  });
  return Object.keys(score).sort((x, y) => score[y] - score[x])[0] || (fromCob ? '02' : 'C02');
}
function waLink(msg){ return 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(msg); }

function openUnit(id){ location.hash = id === 'R' ? '#rooftop' : '#u/' + id; }
function showUnit(id){
  const u = id === 'R' ? ROOF : BY_ID.get(id); if (!u) { location.hash = '#/'; return; }
  if (!gl && !initGL()){
    alert('Este navegador não tem WebGL. Abra no Chrome, Edge ou Safari atualizados.'); location.hash = '#/'; return;
  }
  const firstOpen = !$('floor').classList.contains('is-on');
  const prevFloor = current && current.floor;
  current = u;
  hideCard(); pinnedId = null;
  fillPanel(u);
  $('building').classList.remove('is-on'); $('floor').classList.add('is-on');
  document.title = (u.roof ? 'Rooftop' : 'Unidade ' + u.id) + ' · Lebensart';
  if (firstOpen || prevFloor !== u.floor) showFloorPano(u, firstOpen); else faceUnit();
}
function showBuilding(){
  current = null;
  $('floor').classList.remove('is-on'); $('building').classList.add('is-on');
  document.title = 'Lebensart · Disponibilidade';
}
function route(){
  const m = location.hash.match(/^#u\/(\d+)/);
  if (m) showUnit(m[1]); else if (/^#rooftop/.test(location.hash)) showUnit('R'); else showBuilding();
}
window.addEventListener('hashchange', route);
$('btnBack').addEventListener('click', () => { location.hash = '#/'; });
/* planta ampliada */
function planBox(open){
  const box = $('planBox');
  if (open){ $('planBoxImg').src = $('pPlan').src; box.hidden = false; requestAnimationFrame(() => box.classList.add('on')); }
  else { box.classList.remove('on'); setTimeout(() => { box.hidden = true; }, 250); }
}
$('pPlanBtn').addEventListener('click', () => planBox(true));
$('stRoofDown').addEventListener('click', () => openUnit('1602'));
$('rMainBtn').addEventListener('click', () => { $('planBoxImg').src = $('rMain').src; $('planBox').hidden = false; requestAnimationFrame(() => $('planBox').classList.add('on')); });
$('planBox').addEventListener('click', () => planBox(false));

/* controles do 360 */
let px = 0, py = 0, pinch = 0;
canvas.addEventListener('pointerdown', e => { dragging = true; yawTarget = null; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); canvas.classList.add('dragging'); });
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  const k = fov / canvas.clientHeight * 1.15;
  yaw += (e.clientX - px) * k; pitch += (e.clientY - py) * k;
  pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, pitch));
  px = e.clientX; py = e.clientY;
});
const endDrag = (e) => { dragging = false; canvas.classList.remove('dragging'); try { canvas.releasePointerCapture(e.pointerId); } catch (_) {} };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', e => { e.preventDefault(); fov = Math.max(FOV_MIN, Math.min(FOV_MAX, fov + e.deltaY * 0.0013)); }, { passive: false });
canvas.addEventListener('touchmove', e => {
  if (e.touches.length !== 2) return; e.preventDefault();
  const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  if (pinch) fov = Math.max(FOV_MIN, Math.min(FOV_MAX, fov * (pinch / d))); pinch = d;
}, { passive: false });
canvas.addEventListener('touchend', () => { pinch = 0; });
$('btnFace').addEventListener('click', faceUnit);
$('btnRot').addEventListener('click', e => { autoRot = !autoRot; e.currentTarget.setAttribute('aria-pressed', String(autoRot)); });
$('btnFs').addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); });
window.addEventListener('keydown', e => {
  if (e.key === 'Escape'){ if (!$('planBox').hidden) planBox(false); else if (drawerOpen) closeDrawer(); else if (current) location.hash = '#/'; }
  if (!current) return;
  if (e.key === 'ArrowUp'){ if (!current.roof) (!$('stRoof').hidden ? $('stRoof') : $('stUp')).click(); e.preventDefault(); }
  else if (e.key === 'ArrowDown'){ (current.roof ? $('stRoofDown') : $('stDown')).click(); e.preventDefault(); }
  else if (e.key === 'ArrowLeft'){ yawTarget = null; yaw += 0.09; }
  else if (e.key === 'ArrowRight'){ yawTarget = null; yaw -= 0.09; }
});

/* ------------------------------------------------------------------
   INÍCIO
------------------------------------------------------------------ */
$('ctaTop').href = waLink('Olá! Quero saber mais sobre o Lebensart.');
if (isTouch) $('hintText').textContent = 'Toque numa unidade da fachada';
$('bootbar').style.width = '30%';
const first = new Image();
first.onload = first.onerror = () => {
  $('bootbar').style.width = '100%';
  buildFacade(); route();
  setTimeout(() => $('boot').classList.add('gone'), 250);
  const v1 = C.views[1]; new Image().src = v1.wide ? v1.wide.img : v1.img; // pré-carrega a outra face
};
first.src = C.views[0].wide ? C.views[0].wide.img : C.views[0].img;
loadSheet();
})();
