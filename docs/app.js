// Портал «Захист прав»: маршрути, каталог, картки. Дані лежать у data/*.json
{
const $ = id => document.getElementById(id);
const VER = /\?v=\w+$/.exec(document.currentScript?.src || '')?.[0] || '';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const RES = {zadovoleno: 'Суд допоміг', chastkovo: 'Допоміг частково', vidmovleno: 'Суд відмовив', novyi: 'Розглянуть знову'};
const INS = {SC: 'Верховний Суд', AP: 'Апеляція', FI: 'Перша інстанція'};
const CATS = window.CATEGORIES;
let cards = [], sums = {}, meta = {}, ppl = {}, offi = {items: []}, byId = new Map();
let st = {q: '', cat: '', res: '', ins: '', yr: '', court: ''};
const dt = d => d.split('-').reverse().join('.');
const norm = s => String(s).toLowerCase().replace(/[’`ʼ]/g, "'");
const chip = r => `<span class="r r-${esc(r)}"><i class="g g-${esc(r)}"></i>${esc(RES[r])}</span>`;
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const count = (list, r) => list.filter(c => c.result === r).length;

const ORDER = ['zatr', 'rozshuk', 'shtr', 'vidstr', 'vlk', 'bron', 'mob', 'tck'];
const DRAFT = '<span class="draft">Чернетка, на перевірку адвокатом</span>';
const mark = ok => ok ? '<i class="mk y" aria-hidden="true">✓</i>' : '<i class="mk n" aria-hidden="true">✕</i>';
const byRes = (a, b) => Object.keys(RES).indexOf(a.result) - Object.keys(RES).indexOf(b.result) || (a.date < b.date ? 1 : -1);
const vsItem = (t, ok, own) => { const c = byId.get(t.id); return c ? `<li><a href="#card-${esc(c.id)}">${mark(ok)}<span>${esc(t.text)}<small>${own ? 'Справа ' + esc(c.case_number) : esc(ppl.situations[c.category].q)} · ${dt(c.date)}</small></span></a></li>` : ''; };

// Вогники: кожен — одна справа з добірки. Історії з people.json (hope) показуємо першими, далі заголовок картки
let lamp = 0, sky = [];
function lights() {
  const f = $('field'); if (f.firstChild) return;
  const hope = ppl.hope.map(t => t.id), rest = cards.filter(c => !hope.includes(c.id));
  sky = [...hope.map(i => byId.get(i)).filter(Boolean), ...rest];
  const n = sky.length, w = f.clientWidth, h = f.clientHeight, cols = Math.ceil(Math.sqrt(n * w / h)), rows = Math.ceil(n / cols), rnd = k => { const x = Math.sin(k * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const cell = [...Array(cols * rows).keys()].sort((a, b) => rnd(a + 500) - rnd(b + 500));
  sky = sky.map((c, i) => ({c, x: (cell[i] % cols + .22 + rnd(i) * .56) / cols * 100, y: (Math.floor(cell[i] / cols) + .22 + rnd(i + 99) * .56) / rows * 100}));
  f.innerHTML = sky.map(({c, x, y}, i) => `<i class="${c.result === 'zadovoleno' ? 'y' : c.result === 'chastkovo' ? 'p' : ''}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;animation-delay:${(rnd(i + 7) * 2.2).toFixed(2)}s"></i>`).join('');
  tell(0);
}
function tell(i) {
  const {c} = sky[lamp = i], own = ppl.hope.find(t => t.id === c.id);
  $('field').querySelector('.on')?.classList.remove('on'); $('field').children[i].classList.add('on');
  $('st-a').href = '#card-' + c.id; $('st-t').textContent = own ? own.text : c.title;
  $('st-s').textContent = `${RES[c.result]} · ${INS[c.instance]} · ${dt(c.date)}`;
}
function home() {
  $('lead').innerHTML = `Кожен вогник — справжня справа, їх тут ${cards.length}. <b>Яскраві:</b> суд допоміг. Малі: допоміг частково. Порожні кружки: відмовив або повернув на новий розгляд. Натисніть на будь-який.`;
  lights();
  // Плюс відкриває позиції: спершу суд, потім держоргани. Дві незалежні колонки, щоб сусідні блоки не стрибали
  const pos = (x, ok) => { const c = byId.get(x.cards.find(i => byId.get(i)?.instance === 'SC') || x.cards[0]); return `<li><a href="#card-${esc(c.id)}">${mark(ok)}<span>${esc(x.text)}<small>${esc(INS[c.instance])} · ${dt(c.date)}</small></span></a></li>`; };
  const sit = k => { const t = ppl.situations[k], o = offi.items.filter(x => x.topics.includes(k)); return `<details class="sit" name="sit"><summary><span><b>${esc(t.q)}</b><small>${esc(t.tile)}</small></span><i class="pl" aria-hidden="true"></i></summary><div class="in"><h3>Правові позиції на користь людини</h3><ul class="vs">${t.can.map(x => pos(x, true)).join('')}</ul><h3>У чому суди відмовляли</h3><ul class="vs">${t.cannot.map(x => pos(x, false)).join('')}</ul>${o.length ? `<h3>Роз’яснення</h3>${offList(o.slice(0, 2))}` : ''}<a class="btn go" style="justify-self:start" href="#cat-${k}">Документи й усі справи</a></div></details>`; };
  if (!$('tiles').firstChild) $('tiles').innerHTML = [ORDER.slice(0, 4), ORDER.slice(4)].map(a => `<div>${a.map(sit).join('')}</div>`).join('');
  $('tk1').textContent = $('tk2').textContent = `Права не скасовано  •  Дані оновлено ${dt(meta.dataset_date)}  •  Рішень у базі: ${cards.length}  •  Верховного Суду: ${ppl.supreme.for.length + ppl.supreme.against.length}  •`;
  $('off-top').outerHTML = offList([0, 5, 8].map(i => offi.items[i])).replace('<ul', '<ul id="off-top"');
  $('off-all').textContent = `Усі роз’яснення: ${offi.items.length}`;
  const f = ppl.supreme.for, a = ppl.supreme.against;
  $('vs-top').innerHTML = [f[2], f[4], f[0], f[9]].map(t => vsItem(t, true)).join('') + [a[0]].map(t => vsItem(t, false)).join('');
  $('vs-all').textContent = `Усі ${f.length + a.length} рішень Верховного Суду`;
}
const offList = l => `<ul class="off">${l.map(x => `<li><p>${esc(x.text)}${x.note ? ' ' + esc(x.note) : ''}</p><small><strong>${esc(x.who)}.</strong> <a href="${esc(x.url)}">${esc(x.doc)}</a></small></li>`).join('')}</ul>`;
function official() {
  $('official').innerHTML = `<h1>Що кажуть держоргани</h1><p class="lead">Доповіді Омбудсмана, роз’яснення Міноборони, Мін’юсту й Резерв+. Це не рішення суду, і суд може з ними не погодитися. Але на них можна послатися у скарзі чи позові.</p>${DRAFT}
${ORDER.map(k => [k, offi.items.filter(x => x.topics[0] === k)]).filter(([, l]) => l.length).map(([k, l]) => `<div><h2><a style="color:inherit;text-decoration:none" href="#cat-${k}">${esc(ppl.situations[k].q)}</a></h2>${offList(l)}</div>`).join('')}
<p>Ми переказали документи своїми словами. Перед тим як посилатися, відкрийте джерело. Перевірено ${dt(offi.checked)}.</p>`;
}
function supreme() {
  const f = ppl.supreme.for, a = ppl.supreme.against, list = (l, ok) => `<ul class="vs">${l.map(t => vsItem(t, ok)).join('')}</ul>`;
  $('supreme').innerHTML = `<h1>Що сказав Верховний Суд</h1><p class="lead">Інші суди мають зважати на його висновки. Якщо ваша справа схожа, на таке рішення можна послатися: у картці є номер справи й цитата.</p>${DRAFT}
<div class="cans"><div><h2>Це допоможе людині</h2>${list(f, true)}</div><div><h2>Це треба знати наперед</h2>${list(a, false)}</div></div>
<p>Це рішення з нашої добірки за 2025–2026 роки, а не всі постанови Верховного Суду про мобілізацію. Частину справ він повернув на новий розгляд, тож остаточний результат там ще невідомий.</p>`;
}

function opts(id, all, list) { $(id).innerHTML = `<option value="">${all}</option>` + list.map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join(''); }
function setupFilters() {
  opts('f-cat', 'Усі теми', CATS);
  opts('f-res', 'Будь-який', Object.entries(RES));
  opts('f-ins', 'Усі інстанції', Object.entries(INS).filter(([k]) => cards.some(c => c.instance === k)));
  opts('f-yr', 'Усі роки', [...new Set(cards.map(c => c.date.slice(0, 4)))].sort().reverse().map(y => [y, y]));
  opts('f-court', 'Усі суди', [...new Set(cards.map(c => c.court))].sort((a, b) => a.localeCompare(b, 'uk')).map(y => [y, y]));
}
function pull() { for (const k in st) { const e = $('f-' + k); e.value = st[k]; if (e.value !== st[k]) { st[k] = ''; e.value = ''; } } }
function catalog() {
  pull();
  const words = norm(st.q).split(/\s+/).filter(Boolean);
  const l = cards.filter(c => (!st.cat || c.category === st.cat) && (!st.res || c.result === st.res) && (!st.ins || c.instance === st.ins) && (!st.yr || c.date.startsWith(st.yr)) && (!st.court || c.court === st.court) && words.every(w => c._s.includes(w)));
  $('cnt').textContent = `${l.length} ${plural(l.length, 'рішення', 'рішення', 'рішень')} із ${cards.length}`;
  $('list').innerHTML = l.map(c => `<div class="it"><div>${chip(c.result)}<small>${dt(c.date)}<br>${esc(INS[c.instance])}</small></div><div><h3><a href="#card-${esc(c.id)}">${esc(c.title)}</a></h3><p>${esc(c.decisive)}</p><small>${esc(CATS.find(x => x[0] === c.category)[1])} · справа ${esc(c.case_number)} · ${esc(c.court)}</small></div></div>`).join('') || '<div class="it"><p>Нічого не знайдено. Приберіть один із фільтрів або скоротіть запит.</p></div>';
}

function card(id) {
  const c = byId.get(id);
  if (!c) { $('card').innerHTML = '<h1>Такої картки немає</h1><p><a href="#catalog">Перейти до каталогу</a></p>'; return; }
  const cat = CATS.find(x => x[0] === c.category);
  $('card').innerHTML = `<p><a href="#cat-${esc(c.category)}">← ${esc(ppl.situations[c.category].q)}</a></p><h1 style="font-size:clamp(28px,4vw,42px)">${esc(c.title)}</h1><div class="row" style="justify-content:start">${chip(c.result)}<span>${esc(INS[c.instance])}, ${dt(c.date)}</span>${DRAFT}</div>
<div class="cd"><article>
<div><h2>Чого просила людина</h2><p>${esc(c.asked)}</p></div>
<div><h2>Що вирішив суд</h2><p>${esc(c.result_note)}</p></div>
<div class="key1"><h2>Чому саме так</h2><p>${esc(c.decisive)}</p>${c.evidence?.length ? `<p style="margin:14px 0 6px;font-size:16px"><strong>Які документи важили</strong></p><ul>${c.evidence.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}</div>
${c.missing ? `<div><h2>Чого не вистачило</h2><p>${esc(c.missing)}</p></div>` : ''}
<div><h2>Що було далі</h2><p>${esc(c.later)}</p></div>
<div><h2>Цитата, на яку можна послатися</h2><blockquote>${esc(c.quote)}</blockquote></div>
</article><aside><dl>
<dt>Номер справи</dt><dd>${esc(c.case_number)}</dd><dt>Суд</dt><dd>${esc(c.court)}</dd>
<dt>Повний текст</dt><dd><a href="${esc(c.registry_url)}">Відкрити в реєстрі</a>${c.source_url ? `<br><a href="${esc(c.source_url)}">Файл із відкритих даних (RTF)</a>` : ''}</dd>
<dt>Законна сила</dt><dd>${esc(c.force)}</dd><dt>Оскарження</dt><dd>${esc(c.appeal)}</dd>
${c.chain?.length ? `<dt>Інші рішення в цій справі за 2025–2026 роки</dt><dd><ul class="chain">${c.chain.map(x => `<li>${dt(x.date)}, ${esc(x.form.toLowerCase())}<br><a href="https://reyestr.court.gov.ua/Review/${esc(x.id)}">${esc(x.court)}</a></li>`).join('')}</ul></dd>` : ''}
<dt>Звірено з текстом</dt><dd>${dt(c.checked)}</dd></dl></aside></div>`;
}

function cat(k) {
  const t = CATS.find(x => x[0] === k), s = sums[k], p = ppl.situations[k], l = cards.filter(c => c.category === k).sort(byRes);
  if (!t || !p) return home();
  const refs = ids => `<span class="refs">${ids.map(i => byId.get(i)).filter(Boolean).map(c => `<a href="#card-${esc(c.id)}"><i class="g g-${esc(c.result)}"></i>${esc(c.case_number)}</a>`).join('')}</span>`;
  const links = ids => `<span class="links">${ids.map(i => byId.get(i)).filter(Boolean).map((c, n, a) => `<a href="#card-${esc(c.id)}">${c.instance === 'SC' ? 'Верховний Суд, ' + dt(c.date) : (a.length > 1 ? 'Справа ' + (n + 1) : 'Подивитися справу')}</a>`).join('')}</span>`;
  const say = (a, ok) => `<ul class="sup1">${a.map(x => `<li>${mark(ok)}<div><p>${esc(x.text)}</p>${links(x.cards)}</div></li>`).join('')}</ul>`;
  const block = (h, a) => a?.length ? `<div><h3>${h}</h3><ul class="pts">${a.map(x => `<li><p>${esc(x.text)}</p>${refs(x.cards)}</li>`).join('')}</ul></div>` : '';
  const vs = [...ppl.supreme.for.map(x => [x, true]), ...ppl.supreme.against.map(x => [x, false])].filter(([x]) => byId.get(x.id)?.category === k);
  const of = offi.items.filter(x => x.topics.includes(k));
  $('cat').innerHTML = `<p><a href="#home">← Усі ситуації</a></p><h1>${esc(p.q)}</h1><p class="lead">${esc(p.lead)}</p>${DRAFT}
<div class="cans"><div><h2>Чого домагалися інші</h2>${say(p.can, true)}</div><div><h2>У чому суд відмовляв</h2>${say(p.cannot, false)}</div></div>
<div class="key1"><h2 style="margin-bottom:10px">Що варто зібрати</h2><ul style="font-size:18px">${p.docs.map(d => `<li>${esc(d)}</li>`).join('')}</ul></div>
${vs.length ? `<h2>Що сказав Верховний Суд</h2><ul class="vs">${vs.map(([x, ok]) => vsItem(x, ok, true)).join('')}</ul>` : ''}
${of.length ? `<h2>Що кажуть держоргани</h2>${offList(of)}` : ''}
<h2>Усі справи з цієї теми: ${l.length}</h2><div class="list">${l.map(c => `<div class="it"><div>${chip(c.result)}<small>${esc(INS[c.instance])}<br>${dt(c.date)}</small></div><div><h3><a href="#card-${esc(c.id)}">${esc(c.title)}</a></h3></div></div>`).join('')}</div>
<p>Це добірка, а не статистика: за цими числами не можна судити, як вирішать вашу справу.</p>
${s ? `<details class="adv"><summary>Докладно для адвоката</summary><div class="quad">${block('Що спрацьовує', s.works)}${block('Що не спрацьовує', s.fails)}${block('Які докази вирішують', s.evidence)}${block('Де суди розходяться', s.diverge)}</div>${s.note ? `<p style="margin-top:18px"><strong>Чого бракує в добірці.</strong> ${esc(s.note)}</p>` : ''}</details>` : ''}`;
}

function route() {
  const h = location.hash.slice(1) || 'home', m = /^(card|cat)-(.+)$/.exec(h);
  const v = m ? m[1] : h.startsWith('method') ? 'method' : ['home', 'catalog', 'about', 'supreme', 'official'].includes(h) ? h : 'home';
  if (v === 'home') home(); if (v === 'supreme') supreme(); if (v === 'official') official(); if (v === 'catalog') catalog(); if (v === 'card') card(m[2]); if (v === 'cat') cat(m[2]);
  if (v === 'method') $('method').innerHTML = h === 'method-en' ? window.METHOD_EN(meta, cards) : window.METHOD_UK(meta, cards);
  if (v === 'about') $('about').innerHTML = window.ABOUT(meta, cards);
  for (const x of ['home', 'supreme', 'official', 'catalog', 'card', 'cat', 'method', 'about']) $('v-' + x).hidden = x !== v;
  document.querySelectorAll('header nav a').forEach(a => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.querySelector('.more').open = false;
}
addEventListener('hashchange', () => { route(); scrollTo(0, 0); $('main').focus({preventScroll: true}); });

$('field').addEventListener('click', e => {
  const b = $('field').getBoundingClientRect(), d = ({x, y}) => Math.hypot(x / 100 * b.width - e.clientX + b.left, y / 100 * b.height - e.clientY + b.top);
  if (sky.length) tell(sky.reduce((m, o, i) => d(o) < d(sky[m]) ? i : m, 0));
});
$('st-n').addEventListener('click', () => { if (sky.length) tell((lamp + 1) % sky.length); });
$('go').addEventListener('click', () => $('what').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}));
$('plus').addEventListener('click', () => { const o = $('pos').hidden; $('pos').hidden = !o; $('plus').setAttribute('aria-expanded', o); });
$('qf').addEventListener('submit', e => { e.preventDefault(); st = {q: $('q0').value.trim(), cat: '', res: '', ins: '', yr: '', court: ''}; location.hash = 'catalog'; });
for (const [id, k, v] of [['only-sc', 'ins', 'SC'], ['only-win', 'res', 'zadovoleno']]) $(id).addEventListener('click', () => { for (const x in st) st[x] = ''; st[k] = v; catalog(); });
$('flt').addEventListener('input', () => { for (const k in st) st[k] = $('f-' + k).value; catalog(); });
$('flt').addEventListener('submit', e => e.preventDefault());
$('reset').addEventListener('click', () => { for (const k in st) st[k] = ''; catalog(); });

// Вивантаження: на claude.ai через дозвіл «downloads», на звичайному хостингу звичайним посиланням
const files = {csv: ['data/cards.csv', 'sudova-praktyka-mobilizatsiia.csv'], json: ['data/cards.json', 'sudova-praktyka-mobilizatsiia.json']};
const text = {};
for (const k in files) $(k).addEventListener('click', async () => {
  const [u, name] = files[k];
  try {
    if (window.claude?.use) {
      const d = await window.claude.use('downloads');
      if (d) { await d.save({filename: name, data: text[k]}); $('dlmsg').textContent = 'Файл готовий: ' + name; }
      else { await navigator.clipboard.writeText(text[k]); $('dlmsg').textContent = 'Дані скопійовано, вставте їх у таблицю або файл.'; }
    } else { const a = document.createElement('a'); a.href = u; a.download = name; a.click(); }
  } catch { $('dlmsg').textContent = 'Не вдалося зберегти файл. Спробуйте ще раз.'; }
});

// Донат: кнопки й одна підказка в кутку. Після «Не зараз» або переходу до донату вона мовчить 30 днів
// На телефоні кнопка одразу відкриває застосунок банку (посилання НБУ), на комп’ютері — сторінку з QR-кодом
function support(page, bank) {
  const phone = matchMedia('(pointer: coarse)').matches && /^https:\/\/bank\.gov\.ua\/qr\//.test(bank || ''), url = phone ? bank : page;
  for (const k of ['support-link', 'support-nav', 'pop-link']) $(k).href = url;
  for (const k of ['support', 'support-nav']) $(k).hidden = false;
  const pop = $('pop'), KEY = 'donat', seen = () => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } };
  let done = Date.now() - seen() < 30 * 864e5;
  const quiet = () => { done = true; pop.hidden = true; try { localStorage.setItem(KEY, Date.now()); } catch {} };
  for (const k of ['pop-x', 'pop-link', 'support-link', 'support-nav']) $(k).addEventListener('click', quiet);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) quiet(); });
  setTimeout(() => { if (!done) { done = true; pop.hidden = false; } }, 45000);
}

// Публічна версія: data-home на <html> вмикає посилання на «Орієнтир» і блок підтримки (посилання з data/support.json)
const HOME = document.documentElement.dataset.home;
if (HOME) {
  $('more').innerHTML = `<li><a style="color:var(--link)" href="#method">Звідки рішення</a></li><li><a style="color:var(--link)" href="#about">Про проєкт</a></li><li><a style="color:var(--link)" href="${esc(HOME)}">«Орієнтир»: мир і безпека міст</a></li>`;
  fetch('data/support.json' + VER).then(r => r.json()).then(({url, bank}) => { if (/^(https:\/\/|donat\/)/.test(url || '')) support(url, bank); }).catch(() => {});
}

// Мітка версії з адреси app.js: після оновлення браузер бере нові дані, а не старі з кешу. Її ставить build.py
const get = u => fetch(u + VER).then(r => { if (!r.ok) throw new Error(u); return r.text(); });
Promise.all([get('data/cards.json'), get('data/summaries.json'), get('data/meta.json'), get('data/cards.csv'), get('data/people.json'), get('data/official.json')]).then(([a, b, c, d, e, g]) => {
  text.json = a; text.csv = d;
  cards = JSON.parse(a); sums = JSON.parse(b); meta = JSON.parse(c); ppl = JSON.parse(e); offi = JSON.parse(g);
  cards.sort((x, y) => x.date < y.date ? 1 : -1);
  for (const x of cards) { byId.set(x.id, x); x._s = norm([x.title, x.asked, x.decisive, x.result_note, x.missing, x.later, x.topic, (x.evidence || []).join(' '), x.case_number, x.court, x.quote].join(' ')); }
  setupFilters();
  const boot = s => { if (s) st = {...st, ...s}; route(); };
  window.claude?.hot?.snapshot?.(() => st);
  window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}).catch(() => { $('lead').textContent = 'Не вдалося завантажити дані. Оновіть сторінку.'; });
}
