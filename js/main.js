(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* =========================================================
   Routeur : #/page[/ancre][?q=recherche]
   ========================================================= */
let current = null;
function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = h.split('?');
  const [page = '', anchor] = pathPart.split('/');
  const known = $$('.page').map(p => p.dataset.page);
  const target = known.includes(page) ? page : '';
  if (target !== current) {
    $$('.page').forEach(p => p.classList.toggle('on', p.dataset.page === target));
    $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.r === target));
    current = target;
    window.scrollTo(0, 0);
    onPageShown(target);
  }
  if (anchor) { const el = document.getElementById(anchor); if (el) setTimeout(() => el.scrollIntoView({behavior: 'smooth'}), 60); }
  if (target === 'publications' && queryPart) {
    const q = new URLSearchParams(queryPart).get('q') || '';
    $('#q').value = q; state.theme = ''; renderChips(); renderPubs(true);
  }
  $('.nav').classList.remove('open');
  document.title = (target ? ($('.nav a.on')?.textContent + ' · ') : '') + 'Thomas Steinmann · Écologie physique des insectes';
}
addEventListener('hashchange', route);
$('.burger').addEventListener('click', e => { const n = $('.nav'); n.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', n.classList.contains('open')); });

function onPageShown(p) {
  water.active = (p === '');
  if (p === '') water.resize();
  if (p === 'plateforme') piv.draw();
  countUp();
}

/* =========================================================
   Compteurs
   ========================================================= */
function countUp() {
  $$('.page.on [data-n], .page.on [data-count]').forEach(b => {
    const n = b.dataset.count === 'pubs' ? PUBS.length : +b.dataset.n;
    if (reduced) { b.textContent = n; return; }
    let i = 0; const f = () => { i++; b.textContent = Math.round(n * i / 36); if (i < 36) requestAnimationFrame(f); }; f();
  });
}

/* =========================================================
   Surface libre : équation des ondes 2D + gerris autonome
   ========================================================= */
const water = (() => {
  const cv = $('#water'); const c = cv.getContext('2d');
  const GW = 200; let GH, A, B, img, off, oc;
  const o = { active: true, resize: () => resize() };
  function resize() {
    cv.width = cv.offsetWidth || innerWidth; cv.height = cv.offsetHeight || Math.round(innerHeight * .82);
    GH = Math.max(40, Math.round(GW * cv.height / cv.width));
    A = new Float32Array(GW * GH); B = new Float32Array(GW * GH);
    off = document.createElement('canvas'); off.width = GW; off.height = GH; oc = off.getContext('2d'); img = oc.createImageData(GW, GH);
  }
  resize(); addEventListener('resize', resize);
  function drop(x, y, s) {
    x |= 0; y |= 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const X = x + i, Y = y + j;
      if (X > 0 && Y > 0 && X < GW - 1 && Y < GH - 1) A[Y * GW + X] += s * Math.exp(-(i * i + j * j) / 2);
    }
  }
  let down = false;
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * GW, (e.clientY - r.top) / r.height * GH]; };
  cv.addEventListener('pointerdown', e => { down = true; const [x, y] = at(e); drop(x, y, 9); });
  addEventListener('pointerup', () => down = false);
  cv.addEventListener('pointermove', e => { const [x, y] = at(e); drop(x, y, down ? 3 : .6); });
  const g = { x: GW * .78, y: GH * .45, a: Math.PI, t: 0, v: 0 };
  function stepG() {
    g.t++;
    if (g.t % 38 === 0) { // coup de rame : les pattes médianes poussent sur l'interface
      const s = Math.sin(g.a), co = Math.cos(g.a);
      drop(g.x - co * 3 + s * 4, g.y - s * 3 - co * 4, 5); drop(g.x - co * 3 - s * 4, g.y - s * 3 + co * 4, 5); g.v = .9;
    }
    g.v *= .96; g.a += (Math.random() - .5) * .08; g.x += Math.cos(g.a) * g.v; g.y += Math.sin(g.a) * g.v;
    if (g.x < GW * .58 || g.x > GW - 8 || g.y < 8 || g.y > GH - 8) g.a += Math.PI * .6;
    g.x = Math.min(GW - 6, Math.max(GW * .55, g.x)); g.y = Math.min(GH - 6, Math.max(6, g.y));
  }
  function frame() {
    if (o.active && !document.hidden) {
      for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) {
        const i = y * GW + x; B[i] = ((A[i - 1] + A[i + 1] + A[i - GW] + A[i + GW]) / 2 - B[i]) * .985;
      }
      [A, B] = [B, A];
      const d = img.data;
      for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) {
        const i = y * GW + x, sx = A[i + 1] - A[i - 1], sy = A[i + GW] - A[i - GW]; const l = (sx - sy) * 28; const p = i * 4;
        d[p] = 13 + l * 1.1; d[p + 1] = 59 + l * 1.4 + y * .25; d[p + 2] = 69 + l * 1.5 + y * .3; d[p + 3] = 255;
        if (l > 18) { d[p] += l * 2.2; d[p + 1] += l * 1.4; d[p + 2] += l * .4; }
      }
      oc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(off, 0, 0, cv.width, cv.height);
      const sx = cv.width / GW, sy = cv.height / GH;
      c.save(); c.translate(g.x * sx, g.y * sy); c.rotate(g.a); c.strokeStyle = '#e0a33a'; c.fillStyle = '#e0a33a'; c.lineWidth = 1.6;
      c.beginPath(); c.ellipse(0, 0, 13, 3.2, 0, 0, 7); c.fill();
      [[6, 1, 22, 13], [6, -1, 22, -13], [-2, 1, -26, 16], [-2, -1, -26, -16], [2, 1, 3, 24], [2, -1, 3, -24]].forEach(([a, b, x2, y2]) => {
        c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + x2) / 2, y2 * .9, x2, y2); c.stroke();
      });
      c.restore();
      if (!reduced) stepG();
    }
    requestAnimationFrame(frame);
  }
  frame();
  return o;
})();

/* =========================================================
   Démonstration PIV
   ========================================================= */
const piv = (() => {
  const cv = $('#piv'); const c = cv.getContext('2d');
  let mode = 'a', P = [];
  const N = 1600;
  function field(x, y, W, H) {
    const G = +$('#gamma').value / 100 * 9000; // circulation (px²/Δt)
    const cx = W * .55, cy = H * .5, rc = H * .16;
    const dx = x - cx, dy = y - cy, r2 = dx * dx + dy * dy + 1e-6;
    const k = G / (2 * Math.PI * r2) * (1 - Math.exp(-r2 / (rc * rc)));
    return [2.2 - k * dy, k * dx]; // uniforme + Lamb-Oseen
  }
  function seed() { P = Array.from({length: N}, () => [Math.random(), Math.random(), .6 + Math.random() * 1.4]); }
  seed();
  function arrow(x, y, u, v, col) {
    const L = Math.hypot(u, v); if (L < .3) return;
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + u, y + v); c.stroke();
    const a = Math.atan2(v, u), h = Math.min(6, L * .45);
    c.beginPath(); c.moveTo(x + u, y + v); c.lineTo(x + u - h * Math.cos(a - .45), y + v - h * Math.sin(a - .45)); c.lineTo(x + u - h * Math.cos(a + .45), y + v - h * Math.sin(a + .45)); c.fill();
  }
  function draw() {
    const d = devicePixelRatio || 1;
    cv.width = cv.offsetWidth * d; cv.height = cv.offsetHeight * d; c.setTransform(d, 0, 0, d, 0, 0);
    const W = cv.offsetWidth, H = cv.offsetHeight; if (!W) return;
    c.fillStyle = '#041418'; c.fillRect(0, 0, W, H);
    // nappe laser
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0a2a1f00'); gr.addColorStop(.5, '#1d4a2a55'); gr.addColorStop(1, '#0a2a1f00'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    const pts = P.map(([x, y, s]) => { const X = x * W, Y = y * H; const [u, v] = field(X, Y, W, H); return [X, Y, X + u, Y + v, s, u, v]; });
    const dot = (x, y, s, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); };
    if (mode === 'a') pts.forEach(p => dot(p[0], p[1], p[4], '#b6ffb0'));
    if (mode === 'b') pts.forEach(p => dot(p[2], p[3], p[4], '#b6ffb0'));
    if (mode === 'ab') { pts.forEach(p => dot(p[0], p[1], p[4], '#4fd6ffcc')); pts.forEach(p => dot(p[2], p[3], p[4], '#e0a33acc')); }
    if (mode === 'v') {
      const w = +$('#win').value; const nx = Math.floor(W / w), ny = Math.floor(H / w);
      const acc = Array.from({length: nx * ny}, () => [0, 0, 0]);
      pts.forEach(p => { const i = Math.floor(p[0] / w), j = Math.floor(p[1] / w); if (i < nx && j < ny) { const a = acc[j * nx + i]; a[0] += p[5]; a[1] += p[6]; a[2]++; } });
      pts.forEach(p => dot(p[0], p[1], .7, '#ffffff22'));
      c.strokeStyle = '#ffffff14'; c.lineWidth = 1;
      for (let i = 0; i <= nx; i++) { c.beginPath(); c.moveTo(i * w, 0); c.lineTo(i * w, ny * w); c.stroke(); }
      for (let j = 0; j <= ny; j++) { c.beginPath(); c.moveTo(0, j * w); c.lineTo(nx * w, j * w); c.stroke(); }
      let mx = 0; acc.forEach(a => { if (a[2]) mx = Math.max(mx, Math.hypot(a[0] / a[2], a[1] / a[2])); });
      const sc = w * .8 / (mx || 1);
      acc.forEach((a, k) => {
        if (a[2] < 2) return;
        const u = a[0] / a[2], v = a[1] / a[2], m = Math.hypot(u, v) / (mx || 1);
        const col = `hsl(${190 - m * 150},85%,${55 + m * 10}%)`;
        arrow((k % nx + .5) * w - u * sc / 2, (Math.floor(k / nx) + .5) * w - v * sc / 2, u * sc, v * sc, col);
      });
    }
    // légende
    c.fillStyle = '#cfe3e6'; c.font = '12px "IBM Plex Mono", monospace';
    const lab = {a: 'Image 1 · t', b: 'Image 2 · t + Δt', ab: 'Superposition · bleu = t, ambre = t + Δt', v: 'Corrélation par fenêtres ' + $('#win').value + ' px → vecteurs vitesse'}[mode];
    c.fillText(window.siteLanguage?.()==='en' ? ({a:'Image 1 · t',b:'Image 2 · t + Δt',ab:'Overlay · blue = t, amber = t + Δt',v:'Window correlation '+$('#win').value+' px → velocity vectors'}[mode]) : lab, 12, H - 12);
  }
  $$('#pivmode button').forEach(b => b.addEventListener('click', () => { $$('#pivmode button').forEach(x => x.classList.remove('on')); b.classList.add('on'); mode = b.dataset.m; draw(); }));
  $('#gamma').addEventListener('input', draw); $('#win').addEventListener('input', () => { if (mode !== 'v') { mode = 'v'; $$('#pivmode button').forEach(x => x.classList.toggle('on', x.dataset.m === 'v')); } draw(); });
  addEventListener('resize', () => { if (current === 'plateforme') draw(); });
  return { draw };
})();

/* =========================================================
   Publications
   ========================================================= */
const state = { theme: '', type: '', sort: 'desc', first: false };
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => s.replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[ch]));
function highlight(text, q) {
  let h = esc(text);
  if (!q) return h;
  q.split(/\s+/).filter(w => w.length > 1).forEach(w => {
    const re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    h = h.replace(re, '<mark>$1</mark>');
  });
  return h;
}
function filtered() {
  const q = norm($('#q').value.trim());
  const words = q.split(/\s+/).filter(Boolean);
  return PUBS.filter(p => {
    if (state.theme && p.theme !== state.theme) return false;
    if (state.type && p.type !== state.type) return false;
    if (state.first && !p.authors.startsWith('Steinmann')) return false;
    const hay = norm([p.title, p.authors, p.venue, p.y, THEMES[p.theme], THEME_KW[p.theme], TYPES[p.type]].join(' '));
    return words.every(w => hay.includes(w));
  }).sort((a, b) => state.sort === 'desc' ? b.y - a.y : a.y - b.y);
}
function cite(p) {
  const vol = p.vol ? `, ${p.vol}${p.num ? '(' + p.num + ')' : ''}` : '';
  return `${p.authors} (${p.y}). ${p.title}. ${p.venue}${vol}${p.pages ? ', ' + p.pages : ''}.${p.doi ? ' https://doi.org/' + p.doi : ''}`;
}
function bibtex(p) {
  const first = norm(p.authors.split(/[,;]/)[0]).replace(/[^a-z]/g, '');
  const word = norm(p.title.split(' ').find(w => w.length > 3) || 'x').replace(/[^a-z]/g, '');
  const kind = {article: 'article', chapitre: 'incollection', these: 'phdthesis', communication: 'inproceedings'}[p.type];
  const venueKey = {article: 'journal', chapitre: 'booktitle', these: 'school', communication: 'booktitle'}[p.type];
  const f = [['author', p.authors.replace(/;/g, ' and').replace(/ et al\./, ' and others')], ['title', '{' + p.title + '}'], [venueKey, p.venue], ['year', p.y], ['volume', p.vol], ['number', p.num], ['pages', p.pages.replace('–', '--')], ['doi', p.doi]].filter(x => x[1]);
  return `@${kind}{${first}${p.y}${word},\n` + f.map(([k, v]) => `  ${k} = {${v}}`).join(',\n') + '\n}';
}
function renderChips() {
  const counts = {}; PUBS.forEach(p => counts[p.theme] = (counts[p.theme] || 0) + 1);
  $('#fTheme').innerHTML = `<button class="chip${state.theme ? '' : ' on'}" data-t="">Tous les thèmes<i>${PUBS.length}</i></button>` +
    Object.entries(THEMES).map(([k, v]) => `<button class="chip${state.theme === k ? ' on' : ''}" data-t="${k}">${v}<i>${counts[k] || 0}</i></button>`).join('');
  $$('#fTheme .chip').forEach(b => b.onclick = () => { state.theme = b.dataset.t; renderChips(); renderPubs(); });
}
function renderHist(list) {
  const years = []; for (let y = 2006; y <= 2026; y++) years.push(y);
  const all = {}, sel = {}; PUBS.forEach(p => all[p.y] = (all[p.y] || 0) + 1); list.forEach(p => sel[p.y] = (sel[p.y] || 0) + 1);
  const mx = Math.max(...Object.values(all));
  $('#hist').innerHTML = years.map(y => `<div class="${sel[y] ? 'has' : ''}" style="height:${((sel[y] || 0) / mx * 100) || 2}%" data-t="${y} : ${sel[y] || 0}">${y % 2 === 0 ? `<span>${y}</span>` : ''}</div>`).join('');
}
function pubThumb(p) {
  const fallback = {air:'grillon-soies.webp', eau:'gerris.webp', odeur:'antennes-papillon.webp', predation:'araignée.png', methode:'tomo-piv.webp'};
  const src = ['air','eau','odeur','predation'].includes(p.theme) ? `icone-${p.theme}.webp` : (p.image || fallback[p.theme] || 'tomo-piv.webp');
  return `<img class="pub-thumb${src.startsWith('icone-') ? ' thematic-icon' : ''}" src="img/${encodeURIComponent(src)}" alt="" loading="lazy" decoding="async" width="112" height="84">`;
}
function renderPubs(flash) {
  const list = filtered(); const q = $('#q').value.trim();
  $('#count').textContent = `${list.length} référence${list.length > 1 ? 's' : ''} sur ${PUBS.length}`;
  renderHist(list);
  $('#list').innerHTML = list.map(p => {
    const i = PUBS.indexOf(p);
    const authors = highlight(p.authors, q).replace(/(Steinmann, T\.)/, '<b>$1</b>');
    const vol = p.vol ? ` · ${p.vol}${p.num ? '(' + p.num + ')' : ''}` : '';
    const link = p.doi ? `<a href="https://doi.org/${p.doi}" target="_blank" rel="noopener">DOI ↗</a>` : `<a href="https://scholar.google.com/scholar?q=${encodeURIComponent(p.title)}" target="_blank" rel="noopener">Scholar ↗</a>`;
    return `<div class="pub${flash && q ? ' flash' : ''}"><div class="pub-side">${pubThumb(p)}<span class="y">${p.y}</span></div><div class="pub-body"><p class="t">${highlight(p.title, q)}</p><div class="a">${authors}</div><div class="v">${highlight(p.venue, q)}${vol}${p.pages ? ' · ' + p.pages : ''}</div>
      <div class="meta"><span class="tag">${TYPES[p.type]}</span><span class="tag">${THEMES[p.theme]}</span>${link}<button data-cite="${i}">Citer</button><button data-bib="${i}">BibTeX</button></div></div></div>`;
  }).join('') || '<p>Aucune référence ne correspond à ces critères.</p>';
  $$('#list [data-cite]').forEach(b => b.onclick = () => copy(cite(PUBS[b.dataset.cite]), 'Citation copiée'));
  $$('#list [data-bib]').forEach(b => b.onclick = () => copy(bibtex(PUBS[b.dataset.bib]), 'Entrée BibTeX copiée'));
}
function copy(t, msg) {
  const done = () => toast(msg);
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, () => fallback());
  else fallback();
  function fallback() { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Copie impossible'); } ta.remove(); }
}
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1800); }
$('#fType').innerHTML += Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
$('#fType').onchange = e => { state.type = e.target.value; renderPubs(); };
$('#fSort').onchange = e => { state.sort = e.target.value; renderPubs(); };
$('#fFirst').onchange = e => { state.first = e.target.checked; renderPubs(); };
$('#q').addEventListener('input', () => renderPubs());
$('#bib').onclick = () => {
  const blob = new Blob([filtered().map(bibtex).join('\n\n')], {type: 'application/x-bibtex'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'steinmann-publications.bib'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
renderChips(); renderPubs();

// Dernières publications (accueil)
$('#latest').innerHTML = [...PUBS].sort((a, b) => b.y - a.y).slice(0, 3).map(p =>
  `<div class="pub"><div class="pub-side">${pubThumb(p)}<span class="y">${p.y}</span></div><div class="pub-body"><p class="t">${esc(p.title)}</p><div class="a">${esc(p.authors).replace(/(Steinmann, T\.)/, '<b>$1</b>')}</div><div class="v">${esc(p.venue)}</div></div></div>`).join('');

/* =========================================================
   Galerie + visionneuse
   ========================================================= */
$('#gallery').innerHTML = GALLERY.map(([t, d], i) => {
  const n = String(i + 1).padStart(2, '0');
  return `<figure data-i="${i}"><img src="img/macro-${n}-min.webp" alt="${esc(t)} : ${esc(d)}" loading="lazy"><figcaption>${esc(t)}</figcaption></figure>`;
}).join('');
const lb = $('#lb'); let lbItems = [], lbIdx = 0;
function openLb(items, i) { lbItems = items; lbIdx = i; showLb(); lb.hidden = false; document.body.style.overflow = 'hidden'; }
function showLb() { const it = lbItems[lbIdx]; $('img', lb).src = it.src; $('img', lb).alt = it.cap; $('figcaption', lb).innerHTML = it.cap; $('.lb-prev', lb).style.display = $('.lb-next', lb).style.display = lbItems.length > 1 ? '' : 'none'; }
function closeLb() { lb.hidden = true; document.body.style.overflow = ''; }
$('.lb-close', lb).onclick = closeLb;
lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
$('.lb-prev', lb).onclick = () => { lbIdx = (lbIdx - 1 + lbItems.length) % lbItems.length; showLb(); };
$('.lb-next', lb).onclick = () => { lbIdx = (lbIdx + 1) % lbItems.length; showLb(); };
addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowLeft') $('.lb-prev', lb).click(); if (e.key === 'ArrowRight') $('.lb-next', lb).click(); });
const galItems = GALLERY.map(([t, d], i) => ({src: `img/macro-${String(i + 1).padStart(2, '0')}.webp`, cap: `<b>${esc(t)}</b> · ${esc(d)} · © Thomas Steinmann`}));
$('#gallery figure').forEach(f => f.onclick = () => openLb(galItems, +f.dataset.i));
const collectionItems = [
  {src:'img/COLLECTION%20copie.jpg',cap:'Collection de coléoptères · Planche 1 · © Thomas Steinmann'},
  {src:'img/collection%20copie2.jpg',cap:'Collection de coléoptères · Planche 2 · © Thomas Steinmann'},
  {src:'img/collection%20copie3.jpg',cap:'Collection de coléoptères · Planche 3 · © Thomas Steinmann'}
];
$('#collection-gallery figure').forEach(f => f.onclick = () => openLb(collectionItems,+f.dataset.i));
$$('.zoom').forEach(f => f.addEventListener('click', () => openLb([{src: $('img', f).src, cap: $('figcaption', f).textContent.replace(' Cliquer pour agrandir.', '')}], 0)));

/* =========================================================
   Vidéos : lecture automatique quand visibles
   ========================================================= */
const vio = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && !reduced) v.play().catch(() => {}); else v.pause(); }), {threshold: .4});
$$('video').forEach(v => vio.observe(v));

route();
})();

// Dessins originaux : agrandissement sans légende.
const sketchFigures = Array.from(document.querySelectorAll('#sketch-gallery figure'));
const sketchItems = sketchFigures.map(f => ({src:f.querySelector('img').getAttribute('src'),cap:''}));
sketchFigures.forEach((f,i)=>f.addEventListener('click',()=>openLb(sketchItems,i)));
