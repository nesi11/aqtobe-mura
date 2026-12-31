(() => {
'use strict';
const D = window.D, O = D.objects, E = D.eras, C = D.credits;
const byId = Object.fromEntries(O.map(o => [o.id, o]));
const app = document.getElementById('app');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad3 = n => String(n).padStart(3, '0');
const yearTxt = y => y < 0 ? `б.з.д. ${-y}` : String(y);
const eraOf = id => E.find(e => e.id === id);
const thumb = o => o.thumb || (o.photos[0] && o.photos[0].src) || '';
const noImg = (o, small) => `<div class="noimg ph"><small>${esc(o.kind)}${small ? '' : ' · фото жоқ'}</small><b>${esc(small ? o.short : o.name)}</b></div>`;
const imgOr = (o, tiny) => thumb(o) ? `<img src="${thumb(o)}" alt="${esc(o.name)}" loading="lazy">` : tiny ? `<span class="ph phx" title="Фото жоқ">${eraOf(o.era).roman}</span>` : noImg(o, true);
const norm = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[«»"“”().,:;–—-]/g, ' ').replace(/\s+/g, ' ').trim();
const IX = O.map(o => [o, norm([o.name, o.district, o.place, o.type, o.date, o.listno, o.lead, eraOf(o.era).name].join(' '))]);
const find = q => { const w = norm(q).split(' ').filter(Boolean); if (!w.length) return []; return IX.filter(([, t]) => w.every(x => t.includes(x))).map(([o]) => o); };
const ICON = { search: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' };

/* ── маршрут ── */
const routes = { home, nysandar: () => catalog(0), karta: mapPage, derekkozder: sources };
let cleanup = [];
function go() {
  cleanup.forEach(f => f()); cleanup = [];
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  let key = h, fn = routes[h];
  if (h.startsWith('era-')) { fn = () => catalog(+h.slice(4)); key = 'nysandar'; }
  if (h.startsWith('n-')) { const o = byId[h.slice(2)]; fn = o ? () => objPage(o) : home; key = 'nysandar'; }
  if (!fn) { fn = home; key = 'home'; }
  document.querySelectorAll('[data-nav]').forEach(a => a.toggleAttribute('aria-current', false));
  document.querySelectorAll(`[data-nav="${key}"]`).forEach(a => a.setAttribute('aria-current', 'page'));
  window.scrollTo(0, 0);
  fn();
  document.title = (h.startsWith('n-') && byId[h.slice(2)] ? byId[h.slice(2)].name + ' — ' : '') + 'Aqtöbe Mūra · 100 нысан';
  app.focus({ preventScroll: true });
}
addEventListener('hashchange', go);

/* ── облыс картасының SVG сұлбасы ── */
let MAPD = null;
const loadMap = async () => { if (!MAPD) { try { MAPD = await fetch('map.json').then(r => r.json()); } catch (e) { MAPD = { admin: [], rivers: [], roads: [], lakes: [], streets: [] }; } } return MAPD; };
const B = { x0: 53.2, x1: 63.4, y0: 45.3, y1: 51.75 }, KX = Math.cos(48.6 * Math.PI / 180);
const W = 1000, H = Math.round(W * (B.y1 - B.y0) / ((B.x1 - B.x0) * KX));
const px = ([lo, la]) => [((lo - B.x0) * KX / ((B.x1 - B.x0) * KX)) * W, (B.y1 - la) / (B.y1 - B.y0) * H];
const pathOf = rings => rings.map(r => 'M' + r.map(p => px(p).map(v => v.toFixed(1)).join(',')).join('L') + 'Z').join('');
const lineOf = c => 'M' + c.map(p => px(p).map(v => v.toFixed(1)).join(',')).join('L');
function regionSVG(md, mode, me) {
  const reg = md.admin.find(a => a.n.includes('облысы'));
  const dists = md.admin.filter(a => a !== reg);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ақтөбе облысының сұлбасы және нысандар">`;
  if (reg) s += `<path class="land" d="${pathOf(reg.c)}"/>`;
  dists.forEach(a => { s += `<path class="${a.n.includes('қаласы') ? 'city' : 'dist'}" d="${pathOf(a.c)}"/>`; });
  if (mode === 'hero') md.rivers.forEach(r => { s += `<path class="riv" d="${lineOf(r.c)}"/>`; });
  if (mode === 'hero') {
    // қаладағы нүктелер бір-бірін жаппауы үшін шағын шашырату
    const seen = {};
    O.forEach((o, i) => {
      let [x, y] = px([o.lon, o.lat]);
      const k = Math.round(x / 9) + ':' + Math.round(y / 9); const n = seen[k] = (seen[k] || 0) + 1;
      if (n > 1) { const a = n * 2.4, r = 3.2 * Math.sqrt(n); x += Math.cos(a) * r; y += Math.sin(a) * r; }
      s += `<circle class="dot${o.approx ? ' ax' : ''}" data-id="${o.id}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${o.district.startsWith('Ақтөбе қ') ? 3.4 : 5.5}" style="--i:${i}"/>`;
    });
  } else {
    O.forEach(o => { const [x, y] = px([o.lon, o.lat]); s += `<circle class="o" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"/>`; });
    const [x, y] = px([me.lon, me.lat]); s += `<circle class="me" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16"/>`;
  }
  return s + '</svg>';
}

/* ── іздеу (басты бет пен жоғарғы батырма) ── */
function bindSearch(input, box) {
  let sel = -1, res = [];
  const draw = () => {
    const q = input.value.trim();
    if (!q) { box.classList.remove('on'); return; }
    res = find(q).slice(0, 12); sel = -1;
    box.innerHTML = res.length ? res.map(o => `<a href="#n-${o.id}">${thumb(o) ? `<img src="${thumb(o)}" alt="">` : '<span class="ph"></span>'}<span><b>${esc(o.name)}</b><small>${esc(o.date)} · ${esc(o.district)}</small></span></a>`).join('') + (find(q).length > 12 ? `<a href="#nysandar" data-q="${esc(q)}" class="all"><span></span><span><b>Барлық нәтиже: ${find(q).length}</b><small>реестрде ашу</small></span></a>` : '')
      : `<div class="none">«${esc(q)}» бойынша нысан табылмады. Басқа сөзбен іздеп көріңіз: аудан, жыл немесе тұлға аты.</div>`;
    box.classList.add('on');
    box.querySelectorAll('a.all').forEach(a => a.onclick = () => { pendingQ = a.dataset.q; });
  };
  input.addEventListener('input', draw);
  input.addEventListener('focus', draw);
  input.addEventListener('keydown', e => {
    const as = [...box.querySelectorAll('a')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, Math.min(as.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); as.forEach((a, i) => a.classList.toggle('sel', i === sel)); }
    if (e.key === 'Enter') { const a = as[sel] || as[0]; if (a) { if (a.dataset.q) pendingQ = a.dataset.q; location.hash = a.getAttribute('href'); } }
    if (e.key === 'Escape') { box.classList.remove('on'); input.blur(); }
  });
  const off = e => { if (!box.contains(e.target) && e.target !== input) box.classList.remove('on'); };
  document.addEventListener('click', off); cleanup.push(() => document.removeEventListener('click', off));
}
let pendingQ = '';

/* ── басты бет: «Дала жолы» ── */
const SHAN_SVG = `<svg viewBox="-1.5 -1.5 3 3" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><circle r="1" stroke-width=".22"/><circle r=".72" stroke-width=".08"/><path d="M-.72 -.22Q0 -.6 .72 -.22M-.72 .22Q0 .6 .72 .22M-.22 -.72Q-.6 0 -.22 .72M.22 -.72Q.6 0 .22 .72" stroke-width=".09"/>${Array.from({ length: 24 }, (_, k) => { const a = k / 24 * Math.PI * 2; return `<path d="M${(Math.cos(a) * 1.08).toFixed(2)} ${(Math.sin(a) * 1.08).toFixed(2)}L${(Math.cos(a) * 1.45).toFixed(2)} ${(Math.sin(a) * 1.45).toFixed(2)}" stroke-width=".06"/>`; }).join('')}</g></svg>`;
let JR = null;
async function home() {
  const nd = new Set(O.map(o => o.dkey)).size;
  const counts = E.map(e => O.filter(o => o.era === e.id).length);
  const withPh = O.filter(o => o.photos.length).length;
  const first = E.map(e => O.findIndex(o => o.era === e.id));
  document.body.classList.add('on-dark');
  cleanup.push(() => document.body.classList.remove('on-dark'));
  app.innerHTML = `
  <section class="jr" id="jr" aria-label="Дала жолы: 100 нысан хронология бойынша">
    <div class="stage" id="stage">
      <canvas id="gl" aria-hidden="true"></canvas>
      <div class="grade" aria-hidden="true"></div>
      <div class="lbls" id="lbls" aria-hidden="true"></div>
      <div class="hero-ui" id="heroUi">
        <p class="kick">Ақтөбе облысының тарихи-мәдени мұрасы</p>
        <h1 class="word" aria-label="Aqtöbe Mūra">AQT<span class="oslot" id="oslot">${SHAN_SVG}</span>BE <em>MŪRA</em></h1>
        <p class="lede">Қола дәуірінің қорғандарынан бүгінгі ескерткіштерге дейін: ${O.length} нысан, ${E.length} дәуір, ${nd} аудан мен қала. Әр нысанның мерзімі, орны және дереккөзі бар.</p>
        <div class="search">${ICON.search}<input id="q" type="search" placeholder="Нысанды, ауданды не тұлғаны іздеу" aria-label="Нысандарды іздеу" autocomplete="off"><div class="sugg" id="sugg" role="listbox"></div></div>
        <div class="hero-act"><a class="btn gold" href="#jrstart" id="go">Жолға шығу ↓</a><a class="btn ghost" href="#steles" id="skip">Жолды өткізіп, дәуірлерге өту</a></div>
      </div>
      <div class="hud" id="hud">
        <div class="yr"><small id="yrEra">${E[0].roman}. ${esc(E[0].name)}</small><span id="yr">${yearTxt(O[0].year)}</span></div>
        <div class="rail" aria-hidden="true"><i id="railp"></i>${E.map((e, k) => `<b style="left:${first[k] / O.length * 100}%" data-k="${k}"><span>${e.roman}</span></b>`).join('')}</div>
      </div>
      <div class="road" id="road"><div class="track" id="track">
        ${O.map((o, i) => `<a class="tk${i === 0 || O[i - 1].era !== o.era ? ' era-start' : ''}" href="#n-${o.id}" data-i="${i}"${i === 0 || O[i - 1].era !== o.era ? ` data-era="${eraOf(o.era).roman} · ${esc(eraOf(o.era).name)}"` : ''}><div class="im">${imgOr(o)}</div><span class="y">${pad3(o.no)} · ${esc(o.date)}</span><b>${esc(o.name)}</b></a>`).join('')}
      </div></div>
      <div class="hint" id="hint">Төмен айналдырыңыз: жол 4500 жылды басып өтеді</div>
      <div class="fade" id="fade"></div>
    </div>
    <span id="jrstart" class="anchor"></span>
  </section>
  <section class="steles" id="steles" aria-labelledby="sth">
    <div class="st-in">
      <div class="st-txt">
        <p class="kick">Дәуір құлпытасы</p>
        <h2 id="sth">Бес дәуір бір таста</h2>
        <p class="st-help">Тастың белдеуін таңдаңыз: төменгісі ең көне, жоғарғысы бүгінгі күн. Белдеуді қайта бассаңыз, сол дәуірдің нысандары ашылады.</p>
        <div class="st-panel" id="stp" aria-live="polite"></div>
      </div>
      <div class="stone" id="stone">
        <svg class="carve" viewBox="0 0 300 760" aria-hidden="true"><defs><linearGradient id="stoneg" x1="0" x2="1"><stop offset="0" stop-color="#6F695D"/><stop offset=".35" stop-color="#9C9483"/><stop offset=".7" stop-color="#8A8374"/><stop offset="1" stop-color="#5B564C"/></linearGradient><filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .27  0 0 0 0 .22  0 0 0 .35 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
          <path class="body" d="M30 760V150Q30 18 150 10Q270 18 270 150V760Z"/><path class="body" d="M30 760V150Q30 18 150 10Q270 18 270 150V760Z" filter="url(#rough)"/>
          <g class="orn">${[0, 1, 2, 3, 4].map(k => { const y = 760 - (k + 1) * 130 + 10; return `<path d="M60 ${y + 100}C60 ${y + 60} 100 ${y + 40} 120 ${y + 60}C135 ${y + 75} 118 ${y + 92} 106 ${y + 82}M240 ${y + 100}C240 ${y + 60} 200 ${y + 40} 180 ${y + 60}C165 ${y + 75} 182 ${y + 92} 194 ${y + 82}M150 ${y + 110}V${y + 30}M50 ${y + 120}H250"/>`; }).join('')}<path d="M95 120Q150 40 205 120M110 128Q150 70 190 128"/></g>
        </svg>
        ${E.map((e, k) => `<button class="band" data-e="${e.id}" style="bottom:${k * 17.1}%;height:17.1%" aria-label="${e.roman} дәуір: ${esc(e.name)}, ${counts[k]} нысан"><span class="bl"><b>${e.roman}</b>${esc(e.name)}</span></button>`).join('')}
      </div>
    </div>
  </section>
  <section class="howto" aria-labelledby="hth">
    <h2 id="hth">Сайтпен қалай жұмыс істеуге болады</h2>
    <ol>
      <li><a href="#nysandar"><b>Реестр</b><span>Барлық 100 нысан бір кестеде: дәуір, аудан және түр бойынша сүзгі, фото не кесте көрінісі.</span><i>→</i></a></li>
      <li><a href="#karta"><b>Облыс картасы</b><span>Нүктені бассаңыз, фото мен қысқаша мәлімет ашылады. Үзік жиекті нүкте орны шамамен анықталғанын білдіреді.</span><i>→</i></a></li>
      <li><a href="#n-${O[0].id}"><b>Нысан паспорты</b><span>Мерзімі, мемлекеттік тізімдегі нөмірі, координаты, тарихы және дереккөздері бір бетте.</span><i>→</i></a></li>
      <li><a href="#derekkozder"><b>Дереккөздер мен әдіс</b><span>Мәтін мен фотолар қайдан алынды, ${O.length - withPh} нысанның фотосы неге жоқ, қай нүктелер шамамен анықталды.</span><i>→</i></a></li>
    </ol>
  </section>
  ${footer()}`;
  bindSearch(document.getElementById('q'), document.getElementById('sugg'));
  steles(counts);
  journey();
}
function steles(counts) {
  const stp = document.getElementById('stp'), bands = [...document.querySelectorAll('.band')];
  let cur = 0;
  const pick = id => {
    cur = id; const e = eraOf(id), os = O.filter(o => o.era === id);
    bands.forEach(b => b.classList.toggle('on', +b.dataset.e === id));
    stp.innerHTML = `<div class="sp-n">${e.roman}<small>дәуір</small></div><h3>${esc(e.name)}</h3><p class="mono sp-s">${esc(e.span)} · ${counts[id - 1]} нысан</p><p>${esc(e.text)}</p><div class="sp-ph">${os.filter(o => thumb(o)).slice(0, 4).map(o => `<a href="#n-${o.id}" title="${esc(o.name)}"><img src="${thumb(o)}" alt="${esc(o.name)}" loading="lazy"></a>`).join('')}</div><a class="btn gold" href="#era-${id}">Дәуірдің ${counts[id - 1]} нысанын ашу →</a>`;
  };
  bands.forEach(b => {
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(+b.dataset.e); });
    b.addEventListener('focus', () => pick(+b.dataset.e));
    b.addEventListener('click', () => { const id = +b.dataset.e; if (cur === id) location.hash = 'era-' + id; else pick(id); });
  });
  pick(3);
  const st = document.getElementById('stone');
  if (!RM && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { st.classList.add('in'); io.disconnect(); } }), { threshold: .3 }); io.observe(st); cleanup.push(() => io.disconnect()); } else st.classList.add('in');
}
function hasGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
async function journey() {
  const sec = document.getElementById('jr'), stage = document.getElementById('stage'), tr = document.getElementById('track'), road = document.getElementById('road');
  const yr = document.getElementById('yr'), ye = document.getElementById('yrEra'), railp = document.getElementById('railp'), heroUi = document.getElementById('heroUi'), fade = document.getElementById('fade'), hint = document.getElementById('hint'), lbls = document.getElementById('lbls'), slot = document.getElementById('oslot');
  const ticks = [...document.querySelectorAll('.rail b')], cards = [...tr.children];
  document.getElementById('go').onclick = e => { e.preventDefault(); scrollTo({ top: sec.offsetTop + innerHeight * .95, behavior: RM ? 'auto' : 'smooth' }); };
  document.getElementById('skip').onclick = e => { e.preventDefault(); document.getElementById('steles').scrollIntoView({ behavior: 'auto' }); };
  if (RM || !hasGL()) { sec.classList.add('static'); return; }
  let mod;
  try { mod = await import('./journey.js'); } catch (e) { sec.classList.add('static'); return; }
  if (!document.getElementById('gl')) return;
  const mobile = innerWidth <= 760;
  const lpool = [];
  const J = mod.mount(document.getElementById('gl'), { mobile, onLabels: L => {
    while (lpool.length < L.length) { const d = document.createElement('div'); d.className = 'lbl3'; lbls.appendChild(d); lpool.push(d); }
    lpool.forEach((d, i) => { const l = L[i]; if (!l || l.y > stage.clientHeight * (mobile ? .5 : .58)) { d.style.opacity = 0; return; } if (d._t !== l.title) { d.innerHTML = `<b>${esc(l.title)}</b><small>${esc(l.sub)}</small>`; d._t = l.title; } d.style.opacity = l.a; d.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`; });
  } });
  if (!J) { sec.classList.add('static'); return; }
  JR = J; sec.classList.add('live');
  cleanup.push(() => { J.destroy(); JR = null; });
  const HK = .95, DK = 1.4;
  let dist = 0, step = 1, padL = 0, H = innerHeight;
  const size = () => {
    H = stage.clientHeight; dist = Math.max(1, tr.scrollWidth - innerWidth);
    step = cards[1].offsetLeft - cards[0].offsetLeft; padL = cards[0].offsetLeft;
    sec.style.height = (H * (1 + HK + DK) + dist) + 'px'; J.resize(stage.clientWidth, H);
  };
  let tT = 0, tS = 0, last = -1;
  const tick = () => {
    const y = -sec.getBoundingClientRect().top;
    const ph = Math.min(1, Math.max(0, y / (H * HK)));
    const q = Math.min(1, Math.max(0, (y - H * HK) / dist));
    const pd = Math.min(1, Math.max(0, (y - H * HK - dist) / (H * DK)));
    tr.style.transform = `translate3d(${(-q * dist).toFixed(1)}px,0,0)`;
    const cx = innerWidth * .42 + q * dist; const fi = Math.max(0, Math.min(O.length - .001, (cx - padL) / step)); const i = Math.floor(fi);
    const o = O[i], e = o.era, s0 = O.findIndex(x => x.era === e), n = O.filter(x => x.era === e).length;
    tT = (e - 1) + Math.min(1, (fi - s0) / n);
    if (i !== last) { last = i; yr.textContent = yearTxt(o.year); ye.textContent = `${eraOf(e).roman}. ${eraOf(e).name}`; cards.forEach((c, k) => c.classList.toggle('cur', k === i)); ticks.forEach((t, k) => t.classList.toggle('on', k < e)); }
    railp.style.width = (q * 100) + '%';
    heroUi.style.opacity = 1 - Math.min(1, ph * 1.6); heroUi.style.pointerEvents = ph > .3 ? 'none' : '';
    heroUi.style.transform = `translateY(${(-ph * 60).toFixed(1)}px)`;
    const roadA = Math.min(1, Math.max(0, (ph - .55) / .4)) * (1 - Math.min(1, pd * 2.5));
    road.style.opacity = roadA; road.style.pointerEvents = roadA > .5 ? '' : 'none'; document.getElementById('hud').style.opacity = roadA;
    hint.style.opacity = ph < .02 ? 1 : 0;
    fade.style.opacity = Math.max(0, (pd - .72) / .28);
    const r = slot.getBoundingClientRect(), R = stage.getBoundingClientRect();
    J.set({ hero: ph, door: pd, slot: { x: r.left - R.left + r.width / 2, y: r.top - R.top + r.height / 2, s: r.height } });
    sec.classList.toggle('glon', ph > 0 || true);
  };
  const loop = () => { tS += (tT - tS) * .08; J.set({ t: tS }); raf = requestAnimationFrame(loop); };
  let raf = requestAnimationFrame(loop);
  const io = new IntersectionObserver(es => J.set({ vis: es[0].isIntersecting }), { threshold: 0 }); io.observe(sec);
  size(); tick(); tS = tT;
  const onS = () => tick(), onR = () => { size(); tick(); };
  addEventListener('scroll', onS, { passive: true }); addEventListener('resize', onR);
  cleanup.push(() => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('scroll', onS); removeEventListener('resize', onR); });
}
function axisX(y) { return 0; }
function revealAll() {
  if (RM || !('IntersectionObserver' in window)) { document.querySelectorAll('.reveal').forEach(n => n.classList.add('in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal').forEach(n => io.observe(n)); cleanup.push(() => io.disconnect());
}
function footer() {
  return `<footer class="foot"><div class="foot-in"><div><b>Aqtöbe Mūra</b><p>Ақтөбе облысының 100 тарихи-мәдени нысаны. Мәтіндер мемлекеттік тізімге, Aqtöbe mūra орталығының және Visit Aktobe порталының беттеріне сүйеніп жазылды. Фотолар сол дереккөздерден алынды.</p></div><div><p><a href="#derekkozder">Дереккөздер мен әдіс →</a></p><p><a href="#karta">Облыс картасы →</a></p></div></div></footer>`;
}

/* ── реестр ── */
const st = { era: 0, q: '', dist: '', kind: '', view: 'kes' };
function catalog(era) {
  st.era = era; if (pendingQ) { st.q = pendingQ; pendingQ = ''; }
  const e = era ? eraOf(era) : null;
  const dists = [...new Set(O.map(o => o.dkey))].sort((a, b) => a === 'Ақтөбе қаласы' ? -1 : b === 'Ақтөбе қаласы' ? 1 : a.localeCompare(b, 'kk'));
  const kinds = [...new Set(O.map(o => o.kind))];
  app.innerHTML = `<div class="page">
    <div class="pg-title"><h1>${e ? `${e.roman}. ${esc(e.name)}` : 'Нысандар реестрі'}</h1><span class="n" id="cnt"></span></div>
    ${e ? `<p class="era-intro"><span class="mono">${esc(e.span)}</span>. ${esc(e.text)}</p>` : `<p class="era-intro">Барлық 100 нысан хронология бойынша, ескіден жаңаға. Дәуірді, ауданды немесе нысан түрін таңдап сүзуге болады.</p>`}
    <div class="filters">
      <div class="fsearch">${ICON.search}<input id="fq" type="search" placeholder="Іздеу: атауы, жылы, ауданы…" value="${esc(st.q)}" aria-label="Реестрден іздеу"></div>
      <div class="seg" role="group" aria-label="Дәуір"><button data-e="0" aria-pressed="${!era}">Бәрі</button>${E.map(x => `<button data-e="${x.id}" aria-pressed="${era === x.id}" title="${esc(x.name)}">${x.roman}</button>`).join('')}</div>
      <select id="fd" aria-label="Аудан"><option value="">Барлық аудан</option>${dists.map(d => `<option ${st.dist === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>
      <select id="fk" aria-label="Түрі"><option value="">Барлық түр</option>${kinds.map(d => `<option ${st.kind === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>
      <div class="seg view" role="group" aria-label="Көрініс"><button data-v="kes" aria-pressed="${st.view === 'kes'}">Кесте</button><button data-v="foto" aria-pressed="${st.view === 'foto'}">Фото</button></div>
    </div>
    <div id="res"></div></div>${footer()}`;
  const res = document.getElementById('res'), cnt = document.getElementById('cnt');
  const draw = () => {
    let L = st.q ? find(st.q) : O.slice();
    L = L.filter(o => (!st.era || o.era === st.era) && (!st.dist || o.dkey === st.dist) && (!st.kind || o.kind === st.kind)).sort((a, b) => a.no - b.no);
    cnt.textContent = `${L.length} / ${O.length} нысан`;
    if (!L.length) { res.innerHTML = `<p class="empty">Бұл сүзгі бойынша нысан жоқ. Сүзгіні өзгертіп көріңіз.</p>`; return; }
    if (st.view === 'foto') { res.innerHTML = `<div class="gal">${L.map(o => `<a href="#n-${o.id}">${thumb(o) ? `<img src="${thumb(o)}" alt="${esc(o.name)}" loading="lazy">` : noImg(o)}<span>${esc(o.name)}</span><small>${pad3(o.no)} · ${esc(o.date)}</small></a>`).join('')}</div>`; return; }
    let prev = 0, rows = '';
    L.forEach(o => {
      if (!st.era && o.era !== prev) { const x = eraOf(o.era); rows += `<tr class="era-sep"><td colspan="7">${x.roman}. ${esc(x.name)}<span>${esc(x.span)}</span></td></tr>`; prev = o.era; }
      rows += `<tr class="row" data-id="${o.id}"><td class="no">${pad3(o.no)}</td><td class="th">${imgOr(o, 1)}</td><td class="nm"><a href="#n-${o.id}">${esc(o.name)}</a><small>${esc(o.type)}</small></td><td class="dt">${esc(o.date)}</td><td class="ds">${esc(o.district)}</td><td class="ls">${esc(o.listno || '—')}</td><td class="er"><span class="erab">${eraOf(o.era).roman}</span></td></tr>`;
    });
    res.innerHTML = `<table class="reg"><thead><tr><th>№</th><th></th><th>Атауы</th><th>Мерзімі</th><th>Орналасуы</th><th>Тізімдегі нөмірі</th><th>Дәуір</th></tr></thead><tbody>${rows}</tbody></table>`;
    res.querySelectorAll('tr.row').forEach(tr => tr.onclick = e => { if (e.target.tagName !== 'A') location.hash = 'n-' + tr.dataset.id; });
  };
  const fq = document.getElementById('fq');
  fq.addEventListener('input', () => { st.q = fq.value; draw(); });
  app.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const v = +b.dataset.e; if (location.hash !== (v ? `#era-${v}` : '#nysandar')) { location.hash = v ? `era-${v}` : 'nysandar'; } });
  document.getElementById('fd').onchange = e => { st.dist = e.target.value; draw(); };
  document.getElementById('fk').onchange = e => { st.kind = e.target.value; draw(); };
  app.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { st.view = b.dataset.v; app.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  draw();
}

/* ── нысан паспорты ── */
async function objPage(o) {
  const e = eraOf(o.era), i = O.indexOf(o), pv = O[i - 1], nx = O[i + 1];
  const p0 = o.photos[0];
  const credit = p => p ? `Фото: <a href="${esc(p.page)}" target="_blank" rel="noopener">${esc((C[p.by] || {}).name || p.by)}</a>` : '';
  const eraBars = E.map(x => { const a = O.findIndex(q => q.era === x.id), b = O.length - 1 - [...O].reverse().findIndex(q => q.era === x.id); return `<i class="${x.id === o.era ? 'e' : ''}" style="left:${a / O.length * 100}%;width:${(b - a + 1) / O.length * 100 - .6}%"></i>`; }).join('');
  app.innerHTML = `
  <section class="ob-hero${p0 ? '' : ' noph'}">
    ${p0 ? `<img src="${p0.src}" alt="${esc(p0.cap || o.name)}">` : `<p class="nphnote">Бұл нысанның сенімді фотосы табылмады. Басқа жердің суретін қоймадық.</p>`}
    <div class="stamp" aria-hidden="true">${e.roman}<small>ДӘУІР</small></div>
    <div class="ob-title"><div class="yy"><span>${pad3(o.no)} / ${O.length}</span><span>${esc(o.date)}</span><span>${e.roman}. ${esc(e.name)}</span></div><h1>${esc(o.name)}</h1></div>
    ${p0 ? `<div class="ob-cap">${esc(p0.cap || '')}${p0.cap ? '. ' : ''}${credit(p0)}</div>` : ''}
  </section>
  <nav class="pos" aria-label="Хронология бойынша">
    ${pv ? `<a href="#n-${pv.id}">← ${pad3(pv.no)} ${esc(pv.short)}</a>` : '<span></span>'}
    <div class="bar" aria-hidden="true">${eraBars}<b style="left:${i / (O.length - 1) * 100}%"></b></div>
    ${nx ? `<a class="nx" href="#n-${nx.id}">${pad3(nx.no)} ${esc(nx.short)} →</a>` : '<span></span>'}
  </nav>
  <div class="ob-body">
    <aside class="passport">
      <h2>НЫСАН ПАСПОРТЫ</h2>
      <dl>
        <div><dt>Мемл. тізім</dt><dd class="mono">${esc(o.listno || 'тізімде нөмірі көрсетілмеген')}</dd></div>
        <div><dt>Мерзімі</dt><dd>${esc(o.date)}</dd></div>
        <div><dt>Түрі</dt><dd>${esc(o.type)}</dd></div>
        <div><dt>Аудан</dt><dd>${esc(o.district)}</dd></div>
        <div><dt>Орны</dt><dd>${esc(o.place)}</dd></div>
        <div><dt>Координат</dt><dd class="mono">${o.lat.toFixed(4)}° N, ${o.lon.toFixed(4)}° E${o.approx ? `<span class="ax">≈ ${esc(o.approxNote || 'шамамен анықталған')}</span>` : ''}</dd></div>
        <div><dt>Дәуір</dt><dd><a href="#era-${e.id}">${e.roman}. ${esc(e.name)}</a></dd></div>
      </dl>
      <div class="mini" id="mini"><a href="#karta" id="tomap"><span>Картадан көру</span><span>→</span></a></div>
    </aside>
    <article class="txt">
      <p class="lead">${esc(o.lead)}</p>
      ${o.sections.map(([h, t]) => `<section><h2>${esc(h)}</h2><p>${esc(t)}</p></section>`).join('')}
      ${o.fact ? `<div class="fact"><b>БІЛЕСІЗ БЕ?</b><p>${esc(o.fact)}</p></div>` : ''}
      ${o.photos.length > 1 ? `<div class="more-ph">${o.photos.slice(1).map(p => `<figure><img src="${p.src}" alt="${esc(p.cap || o.name)}" loading="lazy"><figcaption>${esc(p.cap || o.name)}. ${credit(p)}</figcaption></figure>`).join('')}</div>` : ''}
      <div class="srcl"><h2>ДЕРЕККӨЗДЕР</h2><ol>${o.sources.map(s => `<li><a href="${esc(s)}" target="_blank" rel="noopener">${esc(srcName(s))}</a></li>`).join('')}</ol></div>
    </article>
  </div>${footer()}`;
  document.getElementById('tomap').onclick = () => { mapFocus = o.id; };
  const md = await loadMap(); const mini = document.getElementById('mini'); if (mini) mini.insertAdjacentHTML('afterbegin', regionSVG(md, 'mini', o));
}
function srcName(u) {
  if (u.includes('adilet.zan.kz/kaz/docs/V23C0008379')) return 'Ақтөбе облысының жергілікті маңызы бар тарих және мәдениет ескерткіштерінің мемлекеттік тізімі («Әділет»)';
  if (u.includes('adilet.zan.kz/kaz/docs/Z1900000288')) return '«Тарихи-мәдени мұра объектілерін қорғау және пайдалану туралы» ҚР Заңы';
  if (u.includes('aktobenasledie.kz/kk/muralar/')) return 'Aqtöbe mūra орталығы — нысан беті';
  if (u.includes('old.aktobenasledie.kz')) return 'Aqtöbe mūra орталығы — сайттың алдыңғы нұсқасы';
  if (u.includes('visitaktobe.kz')) return 'Visit Aktobe — нысан беті';
  try { return new URL(u).hostname.replace('www.', '') + new URL(u).pathname.slice(0, 50); } catch (e) { return u; }
}

/* ── карта ── */
let mapFocus = null, LMAP = null;
async function mapPage() {
  const dists = [...new Set(O.map(o => o.dkey))].sort((a, b) => a.localeCompare(b, 'kk'));
  const kinds = [...new Set(O.map(o => o.kind))];
  app.innerHTML = `<div class="mapwrap">
    <aside class="mside">
      <div class="mside-h"><h1>Облыс картасы</h1><p>Нүктені немесе тізімдегі атауды басыңыз. Жақындатқанда Ақтөбе қаласының көшелері шығады.</p>
        <div class="seg" role="group" aria-label="Дәуір"><button data-e="0" aria-pressed="true">Бәрі</button>${E.map(x => `<button data-e="${x.id}" aria-pressed="false" title="${esc(x.name)}">${x.roman}</button>`).join('')}</div>
        <div class="row"><select id="md" aria-label="Аудан"><option value="">Барлық аудан</option>${dists.map(d => `<option>${esc(d)}</option>`).join('')}</select><select id="mk" aria-label="Түрі"><option value="">Барлық түр</option>${kinds.map(d => `<option>${esc(d)}</option>`).join('')}</select></div>
      </div>
      <div class="mcount" id="mc"></div>
      <ul class="mlist" id="ml"></ul>
    </aside>
    <div id="map" role="region" aria-label="Ақтөбе облысының картасы"></div>
  </div>`;
  if (!window.L) { document.getElementById('map').innerHTML = '<p class="empty" style="padding:20px">Карта кітапханасы жүктелмеді. Бетті жаңартып көріңіз.</p>'; return; }
  const md = await loadMap(); if (!document.getElementById('map')) return;
  const map = L.map('map', { zoomSnap: .25, minZoom: 5.5, maxZoom: 16, maxBounds: [[43.5, 50], [54.5, 67]] }); LMAP = map;
  cleanup.push(() => { map.remove(); LMAP = null; });
  map.attributionControl.setPrefix('').addAttribution('© OpenStreetMap қатысушылары · Natural Earth');
  const flip = c => c.map(([x, y]) => [y, x]);
  map.createPane('base').style.zIndex = 200; map.createPane('lines').style.zIndex = 300; map.createPane('labels').style.zIndex = 450;
  const reg = md.admin.find(a => a.n.includes('облысы'));
  if (reg) L.polygon(reg.c.map(flip), { pane: 'base', color: '#111316', weight: 1.6, fillColor: '#FFFFFF', fillOpacity: 1 }).addTo(map);
  md.lakes.forEach(l => L.polygon(flip(l.c), { pane: 'base', stroke: false, fillColor: '#BFD0EA', fillOpacity: .8 }).addTo(map));
  const districts = L.layerGroup().addTo(map);
  md.admin.filter(a => a !== reg).forEach(a => {
    const city = a.n.includes('қаласы');
    const pg = L.polygon(a.c.map(flip), { pane: 'base', color: '#9AA0A6', weight: city ? 1.4 : .9, dashArray: city ? null : '3 4', fill: city, fillColor: '#EEF0F4', fillOpacity: .7 }).addTo(districts);
    if (!city) L.marker(pg.getBounds().getCenter(), { pane: 'labels', interactive: false, icon: L.divIcon({ className: '', html: `<span class="lbl d">${esc(a.n)}</span>`, iconSize: null }) }).addTo(districts);
  });
  md.rivers.forEach(r => L.polyline(flip(r.c), { pane: 'lines', color: '#8FB0DE', weight: 1.5 }).bindTooltip(r.n, { sticky: true }).addTo(map));
  md.roads.forEach(r => L.polyline(flip(r.c), { pane: 'lines', color: '#C9CCD1', weight: 1.4 }).addTo(map));
  const streets = L.layerGroup(md.streets.map(s => L.polyline(flip(s.c), { pane: 'lines', color: '#B5BAC1', weight: s.k === 'primary' || s.k === 'trunk' ? 3 : 2 }).bindTooltip(s.n, { sticky: true })));
  L.layerGroup(D.places.map(([n, la, lo, rk]) => L.marker([la, lo], { pane: 'labels', interactive: false, icon: L.divIcon({ className: '', html: `<span class="lbl c${rk}">${esc(n)}</span>`, iconSize: null, iconAnchor: [-7, 7] }) }))).addTo(map);
  const zu = () => { const z = map.getZoom(); if (z >= 11) streets.addTo(map); else streets.remove(); districts.eachLayer(l => l.setOpacity && l.setOpacity(z >= 10 ? 0 : 1)); };
  map.on('zoomend', zu);
  const lg = L.control({ position: 'bottomleft' });
  lg.onAdd = () => { const d = L.DomUtil.create('div', 'legend'); d.innerHTML = `<div><i class="mk" style="display:inline-block;width:12px;height:12px"></i>нақты орын</div><div><i class="mk ax" style="display:inline-block;width:12px;height:12px"></i>шамамен анықталған</div><div><i style="border-top:2px solid #8FB0DE"></i>өзен</div><div><i style="border-top:1px dashed #9AA0A6"></i>аудан шекарасы</div>`; return d; };
  lg.addTo(map);
  const mks = {};
  O.forEach(o => {
    const m = L.marker([o.lat, o.lon], { title: o.name, riseOnHover: true, icon: L.divIcon({ className: '', html: `<div class="mk${o.approx ? ' ax' : ''}" style="--d:${((o.era - 1) * .14 + (o.no % 9) * .03).toFixed(2)}s"></div>`, iconSize: [14, 14], iconAnchor: [7, 7], popupAnchor: [0, -8] }) });
    m.bindPopup(() => `<div class="pop">${thumb(o) ? `<img src="${thumb(o)}" alt="${esc(o.name)}">` : noImg(o, true)}<div class="in"><span class="y">${pad3(o.no)} · ${esc(o.date)}</span><h3>${esc(o.name)}</h3><p>${esc(o.lead.length > 170 ? o.lead.slice(0, 168) + '…' : o.lead)}</p><a class="go" href="#n-${o.id}">Паспортын ашу →</a></div></div>`, { maxWidth: 270, minWidth: 270, autoPanPadding: [20, 20] });
    m.on('click', () => hl(o.id)); mks[o.id] = m;
  });
  const ul = document.getElementById('ml'), mc = document.getElementById('mc');
  const f = { era: 0, dist: '', kind: '' };
  const hl = id => ul.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  const fly = o => { map.flyTo([o.lat, o.lon], o.district.startsWith('Ақтөбе қ') ? 14 : 10, { duration: RM ? 0 : .7 }); setTimeout(() => mks[o.id].openPopup(), RM ? 30 : 760); hl(o.id); };
  const draw = (fit) => {
    const L2 = O.filter(o => (!f.era || o.era === f.era) && (!f.dist || o.dkey === f.dist) && (!f.kind || o.kind === f.kind));
    O.forEach(o => L2.includes(o) ? mks[o.id].addTo(map) : mks[o.id].remove());
    mc.textContent = `${L2.length} нысан көрсетілді`;
    ul.innerHTML = L2.map(o => `<li><button data-id="${o.id}"><span class="num">${pad3(o.no)}</span><span><b>${esc(o.name)}</b><small>${esc(o.date)} · ${esc(o.district)}</small></span></button></li>`).join('');
    ul.querySelectorAll('button').forEach(b => b.onclick = () => { fly(byId[b.dataset.id]); if (innerWidth <= 760) document.getElementById('map').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); });
    if (fit && L2.length) map.flyToBounds(L.latLngBounds(L2.map(o => [o.lat, o.lon])).pad(.2), { duration: RM ? 0 : .6, maxZoom: 12 });
  };
  app.querySelectorAll('.mside [data-e]').forEach(b => b.onclick = () => { app.querySelectorAll('.mside [data-e]').forEach(x => x.setAttribute('aria-pressed', x === b)); f.era = +b.dataset.e; draw(true); });
  document.getElementById('md').onchange = e => { f.dist = e.target.value; draw(true); };
  document.getElementById('mk').onchange = e => { f.kind = e.target.value; draw(true); };
  draw(false);
  if (reg) map.fitBounds(L.polygon(reg.c.map(flip)).getBounds(), { padding: [10, 10] }); else map.setView([48.8, 58.5], 6);
  zu();
  if (mapFocus && byId[mapFocus]) { const o = byId[mapFocus]; mapFocus = null; setTimeout(() => { map.setView([o.lat, o.lon], o.district.startsWith('Ақтөбе қ') ? 14 : 10); mks[o.id].openPopup(); hl(o.id); }, 60); }
}

/* ── дереккөздер ── */
function sources() {
  const noPh = O.filter(o => !o.photos.length), ax = O.filter(o => o.approx);
  const by = {}; O.forEach(o => o.photos.forEach(p => { by[p.by] = (by[p.by] || 0) + 1; }));
  app.innerHTML = `<div class="page">
    <div class="pg-title"><h1>Дереккөздер мен әдіс</h1></div>
    <p class="era-intro">Сайттағы әр нысан ресми мемлекеттік тізіммен салыстырылды. Мәтіндер төмендегі беттердегі мәліметтерді қысқартып, қазақ тілінде қайта жазу арқылы дайындалды. Дереккөздер бір-біріне қайшы келген жерде (мысалы, аудан не жыл) екеуі де нысан бетінде көрсетілді.</p>
    <div class="src-cols">
      <div><h2>Мәтін дереккөздері</h2><ol>
        <li><a href="https://adilet.zan.kz/kaz/docs/V23C0008379" target="_blank" rel="noopener">Ақтөбе облысының жергілікті маңызы бар тарих және мәдениет ескерткіштерінің мемлекеттік тізімі («Әділет»)</a></li>
        <li><a href="https://adilet.zan.kz/kaz/docs/Z1900000288" target="_blank" rel="noopener">«Тарихи-мәдени мұра объектілерін қорғау және пайдалану туралы» ҚР Заңы</a></li>
        <li><a href="https://aktobenasledie.kz/kk/muralar" target="_blank" rel="noopener">Aqtöbe mūra — Тарихи-мәдени мұраны зерттеу, қалпына келтіру және қорғау орталығы, ескерткіштер каталогы</a></li>
        <li><a href="https://old.aktobenasledie.kz/" target="_blank" rel="noopener">Aqtöbe mūra — сайттың алдыңғы нұсқасы (орыс тіліндегі мәтіндер қазақшаға аударылды)</a></li>
        <li><a href="https://visitaktobe.kz/kz/guide/sakralnye-mesta" target="_blank" rel="noopener">Visit Aktobe — киелі орындар мен ескерткіштер</a></li>
        <li><a href="https://avestnik.kz" target="_blank" rel="noopener">«Актюбинский вестник»</a>, <a href="https://egemen.kz" target="_blank" rel="noopener">Egemen Qazaqstan</a>, <a href="https://oiyl.kz" target="_blank" rel="noopener">«Ойыл» газеті</a> — алғашқы 25 нысанның кейбір деректері</li>
      </ol></div>
      <div><h2>Карта</h2><ul>
        <li>Облыс пен аудан шекаралары, өзендер, Ақтөбе көшелері: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap қатысушылары</a> (ODbL), Nominatim арқылы.</li>
        <li>Негізгі жолдар мен көлдер: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>.</li>
        <li>Нысан нүктелері: Aqtöbe mūra мен Visit Aktobe координаттары. Олар жоқ ${ax.length} нысанның орны мемлекеттік тізімдегі «елді мекеннен бағыты мен қашықтығы» бойынша есептелді. Картада олар үзік жиекті белгімен көрсетілген.</li>
        <li>Карта кітапханасы: <a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>.</li>
      </ul></div>
      <div><h2>Фотолар</h2><p>Барлық фото нысанның дереккөз бетінен алынды, өлшемі кішірейтілді. Жасанды интеллект жасаған немесе басқа жердің суреті қолданылмады. Әр фотоның астында дереккөз беті сілтемемен берілген.</p><ul>${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<li><a href="${esc((C[k] || {}).url || '#')}" target="_blank" rel="noopener">${esc((C[k] || {}).name || k)}</a>: ${n} фото</li>`).join('')}</ul></div>
    </div>
    <h2 class="sub">Орны шамамен анықталған нысандар (${ax.length})</h2>
    <div class="tbl"><table><thead><tr><th>№</th><th>Нысан</th><th>Түсініктеме</th></tr></thead><tbody>${ax.map(o => `<tr><td class="mono">${pad3(o.no)}</td><td><a href="#n-${o.id}">${esc(o.name)}</a></td><td>${esc(o.approxNote || 'Орны сипаттама бойынша шамамен анықталды.')}</td></tr>`).join('')}</tbody></table></div>
    <h2 class="sub">Сенімді фотосы табылмаған нысандар (${noPh.length})</h2>
    <p class="era-intro">Бұл нысандарға басқа жердің суреті қойылмады. Фото табылса, сайтқа қосылады.</p>
    <div class="tbl"><table><tbody>${noPh.map(o => `<tr><td class="mono">${pad3(o.no)}</td><td><a href="#n-${o.id}">${esc(o.name)}</a></td><td>${esc(o.district)}</td></tr>`).join('')}</tbody></table></div>
  </div>${footer()}`;
}

/* мобиль іздеу батырмасы реестрге апарады */
document.getElementById('qbtn').onclick = () => { location.hash = 'nysandar'; setTimeout(() => { const f = document.getElementById('fq'); if (f) f.focus(); }, 60); };
go();
})();
