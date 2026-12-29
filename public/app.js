import * as L from './logic.js';
import * as db from './store.js';
const { fa, num } = L, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), dlg = $('#sheet'), toastEl = $('#toast');
const h = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- words ---------- */
const DAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
const MEALS = ['صبحانه', 'ناهار', 'شام', 'میان‌وعده'];
/* Each muscle sits on the side of the body where it can really be seen: f front, b back, then its place in percent. */
const BODY = {
  بالاتنه: { سینه: ['f', 39, 25.5], سرشونه: ['f', 24, 18.8], 'پشت شونه': ['b', 29, 20], کول: ['b', 51, 15], زیربغل: ['b', 38, 31.5], 'جلو بازو': ['f', 20, 29], 'پشت بازو': ['b', 23, 26], ساعد: ['f', 14, 42.5] },
  تنه: { شکم: ['f', 49, 31.5], پهلو: ['f', 33, 37], کمر: ['b', 50, 38.5] },
  پایین‌تنه: { باسن: ['b', 39, 48], 'جلو ران': ['f', 28, 55], 'داخل ران': ['f', 42, 61], 'پشت ران': ['b', 37, 60], ساق: ['b', 28, 76] }
};
const MUSCLE = Object.assign({}, ...Object.values(BODY)), SIDE = { f: 'جلو', b: 'پشت' };
const PARTS = { train: 'تمرین', sleep: 'خواب', food: 'غذا', vit: 'ویتامین دی' };
const HOME = [['شنا', 'سینه,پشت بازو,سرشونه'], ['شنا شیب معکوس', 'سینه,سرشونه'], ['شنا الماسی', 'پشت بازو,سینه'], ['پایک پوش‌آپ', 'سرشونه,پشت بازو'], ['دیپ با صندلی', 'پشت بازو,سینه'], ['پرس سینه دمبل روی زمین', 'سینه,پشت بازو'], ['بارفیکس', 'زیربغل,جلو بازو'], ['زیربغل دمبل خم', 'زیربغل,پشت شونه'], ['شراگ دمبل', 'کول'], ['پرس سرشونه دمبل', 'سرشونه,پشت بازو'], ['نشر جانب', 'سرشونه'], ['نشر خم', 'پشت شونه'], ['جلو بازو دمبل', 'جلو بازو'], ['پشت بازو دمبل', 'پشت بازو'], ['مچ دمبل', 'ساعد'], ['اسکات', 'جلو ران,باسن'], ['اسکات بلغاری', 'جلو ران,باسن'], ['اسکات سومو', 'داخل ران,باسن'], ['لانج', 'جلو ران,باسن'], ['ددلیفت رومانیایی دمبل', 'پشت ران,باسن,کمر'], ['پل باسن', 'باسن,پشت ران'], ['ساق پا ایستاده', 'ساق'], ['سوپرمن', 'کمر,باسن'], ['کرانچ', 'شکم'], ['زیرشکم خلبانی', 'شکم'], ['پلانک', 'شکم', 1], ['پلانک پهلو', 'پهلو', 1]];
const cal = o => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'UTC', ...o });
const F = { day: cal({ day: 'numeric', month: 'long' }), month: cal({ month: 'short' }), num: cal({ day: 'numeric' }), year: cal({ year: 'numeric', month: 'long', day: 'numeric' }) };
const at = d => new Date(d + 'T00:00Z'), dayText = d => F.day.format(at(d)), today = () => L.iso();
const ago = d => { const n = L.gap(d, today()); return n === 0 ? 'امروز' : n === 1 ? 'دیروز' : n > 0 && n < 7 ? `${fa(n)} روز پیش` : n === 7 ? 'هفته‌ی پیش' : dayText(d); };
const unit = ex => ex?.timed ? 'ثانیه' : 'تکرار';
const kgText = kg => kg ? `${fa(kg)} کیلو` : 'بدون وزنه';
const lift = (s, ex) => s.kg ? `${fa(s.kg)} کیلو، ${fa(s.n)} ${unit(ex)}` : `${fa(s.n)} ${unit(ex)}`;
const target = (it, ex) => `${fa(it.sets)} ست، ${fa(it.n)} ${unit(ex)}${it.kg ? `، ${fa(it.kg)} کیلو` : ''}`;
const hours = m => `${fa(Math.floor(m / 60))} ساعت${m % 60 ? ` و ${fa(m % 60)} دقیقه` : ''}`;

const P = { day: 'M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 3v4M16 3v4M9 14l2.2 2L15 12', week: 'M4 6h16M4 12h16M4 18h10', ex: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12', chain: 'M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4z',
  prev: 'M9 5l7 7-7 7', next: 'M15 5l-7 7 7 7', ok: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', cloud: 'M7 18a4.5 4.5 0 0 1-.4-9 6 6 0 0 1 11.5 1.6A3.8 3.8 0 0 1 17.5 18z', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.7v4.6M9 14.7v4.6', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', bin: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', turn: 'M4 12c0-2.2 3.6-4 8-4s8 1.8 8 4-3.6 4-8 4M12 13l-3 3 3 3' };
const i = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

/* ---------- data ---------- */
const exs = () => db.all('ex').filter(e => !e.off).sort((a, b) => a.name.localeCompare(b.name, 'fa'));
const exOf = id => db.get('ex', id) || { name: 'تمرین پاک‌شده', muscles: [], step: 2.5 };
const day = wd => db.get('day', String(wd)) || { name: '', items: [] };
const sched = () => db.get('pref', 'sched')?.list || [];
const setsOf = ex => db.all('set').filter(s => s.ex === ex);
const setsOn = (d, ex) => db.all('set').filter(s => s.d === d && (!ex || s.ex === ex)).sort((a, b) => a.t - b.t);
const daily = (what, d) => db.get('daily', what + ':' + d);
const foods = d => db.all('food').filter(f => f.d === d).sort((a, b) => MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal) || a.t - b.t);
const wdOf = d => daily('plan', d)?.wd ?? L.weekday(d);
const itemsOn = d => d >= today() || daily('plan', d) || L.planned(sched(), d) ? day(wdOf(d)).items : [];
const goal = (it, d) => L.suggest(it, L.lastSession(setsOf(it.ex), d), exOf(it.ex));

async function saveDay(wd, v) {
  await db.put('day', String(wd), v);
  const list = sched(), mask = DAYS.map((_, k) => day(k).items.length ? 1 : 0), next = L.changeSched(list, mask, today());
  if (next !== list) await db.put('pref', 'sched', { list: next });
}
function log() {
  const o = { sets: new Set(), sleep: new Set(), food: new Set(), vit: new Set(), sched: sched(), vitPref: db.get('pref', 'vit'), start: today() };
  for (const s of db.all('set')) o.sets.add(s.d); for (const f of db.all('food')) o.food.add(f.d);
  for (const r of db.all('daily')) { const [k, d] = r.id.split(':'); if (k === 'sleep' || k === 'vit') o[k].add(d); }
  for (const k of ['sets', 'sleep', 'food', 'vit']) for (const d of o[k]) if (d < o.start) o.start = d;
  if (o.sched[0]?.from < o.start) o.start = o.sched[0].from;
  return o;
}

/* ---------- pages ---------- */
let date = today(), openedOn = date, part = '', picked = '', side = '';
const VIEWS = { today: ['امروز', 'day', viewToday], week: ['برنامه', 'week', viewWeek], moves: ['تمرین‌ها', 'ex', viewMoves], chain: ['پیوستگی', 'chain', viewChain] };
const view = () => VIEWS[location.hash.slice(2)] ? location.hash.slice(2) : 'today';
let queued = false;
const render = () => { if (!queued) { queued = true; queueMicrotask(() => { queued = false; draw(); }); } };

function draw() {
  if (!db.state.signed) { if (!$('.login')) app.innerHTML = loginPage(); return; }
  if (openedOn !== today()) { if (date === openedOn) date = today(); openedOn = today(); }
  const f = app.contains(document.activeElement) ? document.activeElement.dataset : null, x = $('.grid')?.scrollLeft, v = view();
  app.innerHTML = `<main>${VIEWS[v][2]()}</main><nav class="glass" aria-label="بخش‌ها">${Object.entries(VIEWS).map(([k, [t, ic]]) => `<button data-act="nav" data-id="${k}"${k === v ? ' aria-current="page"' : ''}>${i(ic)}${t}</button>`).join('')}</nav>`;
  const g = $('.grid'); if (g) g.scrollLeft = x ?? -g.scrollWidth;
  if (f?.act) $$(`[data-act="${f.act}"]`, app).find(e => e.dataset.id === f.id)?.focus({ preventScroll: true });
}
function cloud() {
  const n = db.waiting(), s = db.state.sync, bad = s === 'error', t = bad ? 'ذخیره روی سرور نشد' : s === 'offline' ? (n ? `آفلاین، ${fa(n)} مورد منتظر` : 'آفلاین') : '';
  return `<button class="cloud${bad ? ' bad' : ''}" data-act="settings" data-s="${n ? 'wait' : s}" aria-label="تنظیمات${t && '. ' + t}">${n || t ? i('cloud') : ''}${t && `<span>${t}</span>`}${i('gear')}</button>`;
}
const top = t => `<div class="top"><h1>${t}</h1>${cloud()}</div>`;

function man(d) {
  const m = {}; for (const it of itemsOn(d)) { const n = setsOn(d, it.ex).length; for (const k of exOf(it.ex).muscles) { m[k] ||= { done: 0, of: 0 }; m[k].done += Math.min(n, it.sets); m[k].of += it.sets; } }
  const on = { f: [], b: [] }; let w = { f: 0, b: 0 }; for (const [k, v] of Object.entries(m)) if (MUSCLE[k]) { on[MUSCLE[k][0]].push([k, v]); w[MUSCLE[k][0]] += v.of; }
  const s = side || (w.f > w.b ? 'f' : 'b'), o = s === 'f' ? 'b' : 'f';                       // opens on the side that works more that day
  return `<div class="man ${s}">${on[s].map(([k, v]) => `<div class="pin${v.done >= v.of ? ' full' : ''}" dir="ltr" style="left:${MUSCLE[k][1]}%;top:${MUSCLE[k][2]}%"><span dir="rtl">${k}</span></div>`).join('')}</div><button class="turn" data-act="turn" data-id="${o}">${i('turn')}<span>${SIDE[o]}${on[o].length ? `، ${fa(on[o].length)} عضله` : ' بدن'}</span></button>`;
}
function ring(done, of) {
  const c = 2 * Math.PI * 19, p = Math.min(1, done / of), full = done >= of;
  return `<svg class="ring" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="19" fill="${full ? 'var(--green)' : 'none'}" stroke="rgba(20,35,63,.16)" stroke-width="4"/><circle cx="23" cy="23" r="19" fill="none" stroke="var(--green)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 23 23)"${p ? '' : ' opacity="0"'}/>${full ? '<path d="M15.5 23.5l5 5 10-11" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' : `<text x="23" y="28">${fa(done)}/${fa(of)}</text>`}</svg>`;
}
function viewToday() {
  const d = date, now = d === today(), items = itemsOn(d), all = setsOn(d), D = day(wdOf(d));
  const planned = items.length > 0, of = items.reduce((a, x) => a + x.sets, 0), done = items.reduce((a, x) => a + Math.min(x.sets, setsOn(d, x.ex).length), 0);
  const extra = [...new Set(all.map(s => s.ex))].filter(e => !items.some(x => x.ex === e)), next = items.find(x => setsOn(d, x.ex).length < x.sets), any = exs().length;
  const title = planned ? D.name || DAYS[wdOf(d)] : all.length ? 'تمرین آزاد' : any ? 'روز استراحت' : 'سلام پویا';
  const say = !any ? '<p>اول تمرین‌هایی رو اضافه کن که تو خونه می‌تونی انجام بدی. بعد باهاشون هفته‌ت رو می‌چینی.</p><button class="go" data-act="nav" data-id="moves">افزودن تمرین</button>'
    : planned ? `<p>${done >= of ? 'تمرین این روز کامل شد.' : `<span class="big">${fa(done)} از ${fa(of)}</span> ست`}</p>${next ? `<button class="go" data-act="log" data-id="${next.ex}">${all.length ? 'ادامه‌ی تمرین' : now ? 'شروع تمرین' : 'ثبت تمرین'}</button>` : ''}`
      : sched().length ? '<p>برای این روز تمرینی نچیدی. استراحت زنجیره‌ت رو پاره نمی‌کنه.</p>' : '<p>هنوز برنامه‌ی هفته رو نچیدی.</p><button class="go" data-act="nav" data-id="week">چیدن برنامه</button>';
  const row = (ex, it) => {
    const e = exOf(ex), s = setsOn(d, ex), g = it && goal(it, d), b = L.best(s), won = b && L.achieved(b, setsOf(ex).filter(x => x.d < d)) === 'record';
    return `<li><button class="row" data-act="log" data-id="${ex}">${it ? ring(s.length, it.sets) : ring(s.length, Math.max(1, s.length))}<span class="grow"><b>${h(e.name)}</b><small>${it ? target({ ...it, ...g }, e) : lift(b, e)}${won ? '، <span class="rec">رکورد جدید</span>' : g?.up && !s.length ? '، <span class="up">بیشتر از دفعه‌ی قبل</span>' : ''}</small></span></button></li>`;
  };
  const sl = daily('sleep', d), vit = db.get('pref', 'vit'), took = daily('vit', d), due = L.vitDue(vit, log().vit, d), fd = foods(d), w = daily('water', d)?.n || 0;
  return `<div class="top"><div class="date"><button class="ib" data-act="shift" data-id="-1" aria-label="روز قبل">${i('prev')}</button><span>${DAYS[L.weekday(d)]} ${dayText(d)}</span><button class="ib" data-act="shift" data-id="1" aria-label="روز بعد"${now ? ' disabled' : ''}>${i('next')}</button></div>${cloud()}</div>
  <section class="hero">${man(d)}<div class="say"><h1>${h(title)}</h1>${say}${any && sched().length ? `<br><button class="txt swap" data-act="swap">تمرین یه روز دیگه${i('next')}</button>` : ''}</div></section>
  <div class="cols"><section class="glass block"><h2>تمرین‌ها</h2><ul>${items.map(x => row(x.ex, x)).join('')}${extra.map(e => row(e)).join('')}</ul>${any ? `<button class="txt" data-act="free">${items.length || extra.length ? 'یه تمرین دیگه هم زدم' : 'ثبت یه تمرین'}</button>` : '<p class="note" style="padding-bottom:12px">هنوز تمرینی نداری.</p>'}</section>
  <section class="glass block"><h2>${now ? 'امروز چطور بود؟' : 'اون روز چطور بود؟'}</h2>
    <button class="row" data-act="sleep"><span class="grow"><b>خواب</b><small>${sl ? `از ${fa(sl.from)} تا ${fa(sl.to)}` : 'کی خوابیدی، کی بیدار شدی؟'}</small></span>${sl ? `<span class="kg">${hours(sl.min)}</span>` : `<span class="txt">ثبت</span>`}</button>
    <button class="row" data-act="food"><span class="grow"><b>غذا</b><small>${fd.length ? fd.map(f => h(f.text)).join('، ') : 'چی خوردی؟'}</small></span><span class="txt">${fd.length ? 'ویرایش' : 'ثبت'}</span></button>
    <div class="row"><button class="grow" data-act="vitset" style="text-align:start"><b>ویتامین دی</b><small>${!vit ? 'هر چند وقت یه بار می‌خوری؟' : took ? `${took.dose ? fa(took.dose) + ' واحد، ' : ''}خوردی` : due ? '<span class="rec">نوبتشه</span>' : `نوبت بعدی: ${dayText(nextVit(vit, d))}`}</small></button>${vit ? `<button class="tick${took ? ' on' : ''}" data-act="vit" aria-pressed="${!!took}" aria-label="ویتامین دی خوردم">${i('ok')}</button>` : '<button class="txt" data-act="vitset">تنظیم</button>'}</div>
    <div class="row"><span class="grow"><b>آب</b><small>لیوان</small></span><span class="water"><button class="ib" data-act="water" data-id="-1" aria-label="یک لیوان کمتر"${w ? '' : ' disabled'}>${i('minus')}</button><b>${fa(w)}</b><button class="ib" data-act="water" data-id="1" aria-label="یک لیوان بیشتر">${i('plus')}</button></span></div>
  </section></div>`;
}
const nextVit = (v, d) => { const t = log().vit; for (let k = 1; k <= v.every; k++) if (L.vitDue(v, t, L.addDays(d, k))) return L.addDays(d, k); return d; };

function viewWeek() {
  const wd = L.weekday(today()), any = DAYS.some((_, k) => day(k).items.length);
  if (!exs().length) return `${top('برنامه‌ی هفته')}${man(date)}<section class="glass block"><div class="empty"><h2>اول چند تا تمرین اضافه کن</h2>برنامه‌ی هفته از تمرین‌های خودت ساخته می‌شه.<br><button class="go" data-act="nav" data-id="moves">افزودن تمرین</button></div></section>`;
  return `${top('برنامه‌ی هفته')}${man(date)}<section class="glass block week"><ul>${DAYS.map((n, k) => { const D = day(k), e = D.items.map(x => h(exOf(x.ex).name)).join('، ');
    return `<li><button class="row${k === wd ? ' now' : ''}${D.items.length ? '' : ' off'}" data-act="day" data-id="${k}"><span class="wd">${n}</span><span class="grow"><b>${h(D.name || (D.items.length ? 'بدون اسم' : 'استراحت'))}</b>${e ? `<small>${e}</small>` : ''}</span>${i('next')}</button></li>`; }).join('')}</ul></section>
  ${any ? `<section class="glass block"><h2>هفته‌ی بعد</h2><p class="note">ببین این هفته چی زدی و وزنه یا تکرار هفته‌ی بعد رو ببر بالا.</p><button class="line wide" data-act="review" style="margin:12px 0">چیدن هدف هفته‌ی بعد</button></section>` : ''}`;
}
function viewMoves() {
  const l = exs();
  return `${top('تمرین‌های من')}${man(date)}<section class="glass block">${l.length ? `<ul>${l.map(e => { const b = L.best(setsOf(e.id));
    return `<li><button class="row" data-act="ex" data-id="${e.id}"><span class="grow"><b>${h(e.name)}</b><small>${h(e.muscles.join('، ')) || 'بدون عضله'}</small></span>${b ? `<span style="text-align:end"><span class="kg">${b.kg ? kgText(b.kg) : `${fa(b.n)} ${unit(e)}`}</span><small>${b.kg ? `${fa(b.n)} ${unit(e)}` : 'رکورد'}</small></span>` : '<small>بدون رکورد</small>'}</button></li>`; }).join('')}</ul>` : '<div class="empty"><h2>چه تمرین‌هایی تو خونه می‌تونی بزنی؟</h2>از لیست آماده انتخاب کن یا تمرین خودت رو بنویس.</div>'}
    <div class="two" style="margin:12px 0"><button class="go" data-act="exform">تمرین جدید</button><button class="line" data-act="ready">لیست آماده</button></div></section>`;
}
function viewChain() {
  const lg = log(), t = today(), s = L.streak(lg, t), weeks = 53, first = L.addDays(L.weekStart(t), -7 * (weeks - 1)); let cells = '', last = F.month.format(at(first));
  for (let w = 0; w < weeks; w++) {
    const d0 = L.addDays(first, w * 7), m = F.month.format(at(d0)); cells += `<i style="grid-column:${w + 1}">${m !== last && w < weeks - 2 ? m : ''}</i>`; last = m;
    for (let k = 0; k < 7; k++) { const d = L.addDays(d0, k); if (d > t) continue; const l = L.level(lg, d, part), rest = !l && d >= lg.start && (part === 'train' || !part) && !L.planned(lg.sched, d) && part;
      cells += `<button style="grid-column:${w + 1};grid-row:${k + 2}" class="l${l}${rest ? ' rest' : ''}${d === picked ? ' sel' : ''}" data-act="cell" data-id="${d}" tabindex="${d === (picked || t) ? 0 : -1}" aria-label="${dayText(d)}، ${part ? (l ? 'انجام شد' : 'انجام نشد') : `${fa(l)} از ۴`}"></button>`; }
  }
  const nights = db.all('daily').filter(r => r.id.startsWith('sleep:') && r.id.slice(6) > L.addDays(t, -7) && r.id.slice(6) <= t), avg = nights.length && Math.round(nights.reduce((a, r) => a + r.min, 0) / nights.length);
  return `${top('پیوستگی')}${man(date)}<section class="glass block"><div class="chain"><strong>${fa(s.now)}</strong><p>روز تمرین پشت هم<small>بهترین زنجیره: ${fa(s.top)}. روز استراحت پاره‌ش نمی‌کنه.</small></p></div>
    <div class="chips" role="group" aria-label="چی رو نشون بده">${[['', 'همه'], ...Object.entries(PARTS)].map(([k, v]) => `<button class="chip" data-act="part" data-id="${k}" aria-pressed="${k === part}">${v}</button>`).join('')}</div>
    <div class="grid"><div class="cells">${cells}</div></div>
    <div class="key">${part ? '<span class="l4" style="background:var(--g4)"></span>انجام شد <span></span>نشد' : 'کمتر <span></span><span style="background:var(--g1)"></span><span style="background:var(--g2)"></span><span style="background:var(--g3)"></span><span style="background:var(--g4)"></span> بیشتر'}</div>
    ${picked ? dayCard(picked) : '<p class="note" style="padding:8px 0 10px">روی هر خونه بزن تا ببینی اون روز چی ثبت کردی.</p>'}</section>
  <section class="glass block"><h2>چهار هفته‌ی گذشته</h2><div class="streaky">${Object.entries(PARTS).map(([k, v]) => { const x = L.score(lg, t, k); return x.of ? `<div class="row" style="border:0"><span class="grow"><b>${v}</b><div class="meter"><div style="width:${100 * x.done / x.of}%"></div></div></span><span class="kg">${fa(x.done)} از ${fa(x.of)}</span></div>` : ''; }).join('') || '<p class="note" style="padding:4px 0 12px">از فردا اینجا پر می‌شه.</p>'}</div>
    ${avg ? `<p class="note" style="padding:8px 0 12px">میانگین خواب ${nights.length > 1 ? fa(nights.length) + ' شبِ ثبت‌شده‌ی این هفته' : 'این هفته'}: <b>${hours(avg)}</b></p>` : ''}</section>`;
}
function dayCard(d) {
  const s = setsOn(d), by = [...new Set(s.map(x => x.ex))], sl = daily('sleep', d), f = foods(d), v = daily('vit', d);
  const lines = [...by.map(e => `<b>${h(exOf(e).name)}:</b> ${s.filter(x => x.ex === e).map(x => x.kg ? `${fa(x.kg)}×${fa(x.n)}` : fa(x.n)).map(x => `<bdi dir="ltr">${x}</bdi>`).join('، ')}`), sl && `<b>خواب:</b> ${hours(sl.min)}`, f.length && `<b>غذا:</b> ${f.map(x => h(x.text)).join('، ')}`, v && '<b>ویتامین دی:</b> خوردی'].filter(Boolean);
  return `<div style="border-top:1px solid var(--line);margin-top:10px;padding:10px 0"><b>${DAYS[L.weekday(d)]} ${dayText(d)}</b>${lines.length ? lines.map(l => `<div>${l}</div>`).join('') : '<div class="note">چیزی ثبت نشده.</div>'}<button class="txt" data-act="goto" data-id="${d}">باز کردن این روز</button></div>`;
}
const loginPage = () => `<div class="login"><div class="man b"></div><form class="glass" data-form="login"><h1>تمرین پویا</h1><label class="f">رمز<input type="password" name="password" autocomplete="current-password" required></label><p class="err" role="alert" hidden></p><button class="go wide">ورود</button></form></div>`;

/* ---------- sheets ---------- */
function sheet(title, body) {
  const y = dlg.open ? $('.sb', dlg)?.scrollTop : 0, same = dlg.dataset.t === title; dlg.dataset.t = title;
  dlg.innerHTML = `<div class="sh"><h2 id="st">${h(title)}</h2><button class="ib" data-act="close" aria-label="بستن">${i('x')}</button></div><div class="sb">${body}</div>`; dlg.setAttribute('aria-labelledby', 'st');
  if (!dlg.open) dlg.showModal(); if (same) $('.sb', dlg).scrollTop = y;
}
const close = () => dlg.open && dlg.close();
let tt; function toast(t) { toastEl.textContent = t; (dlg.open ? dlg : document.body).append(toastEl); toastEl.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('on'), 2600); }
dlg.addEventListener('close', () => { document.body.append(toastEl); render(); });
dlg.addEventListener('cancel', () => document.activeElement?.blur());          // so a half-typed box is saved
dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
const stepper = (name, label, v, by, cls = '', min = 0) => `<div class="f">${label}<div class="step ${cls}"><button type="button" data-act="inc" data-id="-${by}" aria-label="${label} کمتر">−</button><input name="${name}" inputmode="decimal" autocomplete="off" value="${fa(v)}" data-min="${min}" aria-label="${label}"><button type="button" data-act="inc" data-id="${by}" aria-label="${label} بیشتر">+</button></div></div>`;
/* Reads the number boxes inside a container; marks and names the first one that is not a number. */
function read(root, names) {
  const o = {}; for (const n of names) { const el = $(`[name=${n}]`, root), v = num(el.value); if (!(v >= +el.dataset.min) || v > 2000 || (n !== 'kg' && n !== 'step' && v % 1)) { el.focus(); el.select(); toast('این عدد درست نیست'); return null; } o[n] = v; }
  return o;
}
function barbell(kg) {
  const p = L.plates(kg), c = { 25: ['#1F3C8E', 100, 25], 20: ['#2B50AE', 94, 23], 15: ['#3A6CB0', 84, 21], 10: ['#3F86A0', 74, 20], 5: ['#3C937F', 62, 20], 2.5: ['#2F7F67', 52, 26], 1.25: ['#246B55', 44, 30], 1: ['#246B55', 42, 16], .5: ['#1B5A47', 38, 20], .25: ['#1B5A47', 34, 26] };
  return `<div class="barbell" role="img" aria-label="${kgText(kg)}">${p.map((x, k) => `<div style="background:${c[x][0]};height:${c[x][1]}px;width:${c[x][2]}px;animation-delay:${k * 45}ms">${x >= 1 ? fa(x) : ''}</div>`).join('')}</div>`;
}
let L1 = null;                                              // the exercise being logged
function logger(ex, d, keep) {
  const e = exOf(ex), it = itemsOn(d).find(x => x.ex === ex), mine = setsOf(ex), now = setsOn(d, ex), last = L.lastSession(mine, d), g = it && goal(it, d), prev = now.at(-1) || last.at(-1);
  const start = keep || (now.length ? now.at(-1) : it ? g : prev) || { kg: 0, n: e.timed ? 30 : 10 }, b = L.best(mine), left = it ? it.sets - now.length : 0, nx = left <= 0 && itemsOn(d).find(x => setsOn(d, x.ex).length < x.sets);
  L1 = { ex, d, won: L1?.ex === ex && L1.d === d ? L1.won : '' };
  sheet(e.name, `${L1.won ? `<div class="won">${L1.won}</div>` : ''}
  <div class="facts"><div>رکورد<b>${b ? lift(b, e) : 'هنوز نداری'}</b></div><div>${last.length ? `دفعه‌ی قبل، ${ago(last[0].d)}` : 'دفعه‌ی قبل'}<b>${last.length ? (last.every(s => s.kg === last[0].kg) ? `${last[0].kg ? `<bdi>${fa(last[0].kg)} کیلو</bdi>، ` : ''}${last.map(s => fa(s.n)).join('، ')}` : last.map(s => `<bdi dir="ltr">${fa(s.kg)}×${fa(s.n)}</bdi>`).join('، ')) : 'بار اوله'}</b></div></div>
  ${g ? `<p class="note">هدف: ${target({ ...it, ...g }, e)}${g.up ? '. <span class="up">دفعه‌ی قبل کامل زدی، یه پله بالاتر.</span>' : ''}</p>` : ''}
  <div id="bar">${barbell(start.kg)}</div>
  <div class="two">${stepper('kg', 'وزنه (کیلو)', start.kg, e.step || 1)}${stepper('n', unit(e), start.n, e.timed ? 5 : 1, '', 1)}</div>
  <button class="go wide" data-act="addset">${it && left > 0 ? `ثبت ست ${fa(now.length + 1)} از ${fa(it.sets)}` : 'ثبت ست'}</button>
  ${now.length ? `<div><div class="f">ست‌های ${d === today() ? 'امروز' : dayText(d)}</div><div class="sets" style="margin-top:6px">${now.map((s, k) => `<button class="setchip${b && s.id === b.id ? ' r' : ''}" data-act="delset" data-id="${s.id}" aria-label="پاک کردن ست ${fa(k + 1)}">${s.kg ? `<bdi dir="ltr">${fa(s.kg)}×${fa(s.n)}</bdi>` : fa(s.n)} ${i('x').replace('class="i"', 'class="i" width="16" height="16"')}</button>`).join('')}</div></div>` : ''}
  ${left <= 0 && it ? (nx ? `<button class="line wide" data-act="log" data-id="${nx.ex}">بعدی: ${h(exOf(nx.ex).name)}</button>` : '<button class="line wide" data-act="close">تمرین تموم شد</button>') : ''}`);
}
function exSheet(id) {
  const e = exOf(id), s = setsOf(id), b = L.best(s), r = L.records(s).reverse(), t = L.repTable(s);
  sheet(e.name, `${e.muscles.length ? `<p class="note">${h(e.muscles.join('، '))}${e.note ? '. ' + h(e.note) : ''}</p>` : ''}
  ${b ? `<div><div class="f">رکورد</div><div style="font:400 40px/1.25 var(--big)" class="rec">${lift(b, e)}</div><p class="note">${F.year.format(at(b.d))}</p></div>${chart(s, e)}` : '<p>هنوز رکوردی نداری. اولین ست رو که بزنی اینجا می‌شینه.</p>'}
  <button class="go wide" data-act="prform" data-id="${id}">ثبت رکورد</button>
  ${r.length > 1 ? `<div><h3 class="h">رکوردهای قبلی</h3>${r.slice(1, 9).map(x => `<div class="row" style="min-height:48px;padding:6px 0"><span class="grow">${lift(x, e)}</span><small>${dayText(x.d)}</small></div>`).join('')}</div>` : ''}
  ${t.length > 1 ? `<div><h3 class="h">بیشترین ${unit(e)} با هر وزنه</h3>${t.slice(0, 10).map(x => `<div class="row" style="min-height:48px;padding:6px 0"><span class="grow">${kgText(x.kg)}</span><b>${fa(x.n)} ${unit(e)}</b></div>`).join('')}</div>` : ''}
  <div class="two"><button class="line" data-act="exform" data-id="${id}">ویرایش</button><button class="txt danger" data-act="exoff" data-id="${id}">برداشتن از لیست</button></div>`);
}
/* Best of each session, as one line. Weight when any was used, otherwise reps. */
function chart(sets, e) {
  const by = new Map(); for (const s of sets) if (L.beats(s, by.get(s.d))) by.set(s.d, s);
  const p = [...by.values()].sort((a, b) => a.d < b.d ? -1 : 1).slice(-14); if (p.length < 2) return '';
  const k = p.some(s => s.kg) ? 'kg' : 'n', v = p.map(s => s[k]), hi = Math.max(...v), lo = Math.min(...v), span = hi - lo || 1, x = j => 300 - j * 280 / (p.length - 1), y = q => 82 - (q - lo) / span * 54;
  return `<div><h3 class="h">${k === 'kg' ? 'سنگین‌ترین وزنه‌ی هر جلسه' : `بیشترین ${unit(e)} هر جلسه`}</h3><svg class="chart" viewBox="0 0 320 116" role="img" aria-label="از ${fa(v[0])} تا ${fa(v.at(-1))}"><path d="${p.map((s, j) => (j ? 'L' : 'M') + x(j) + ' ' + y(s[k])).join('')}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${p.map((s, j) => `<circle cx="${x(j)}" cy="${y(s[k])}" r="${j === p.length - 1 ? 5 : 3}" fill="var(--blue)"/>`).join('')}<text x="${x(0)}" y="${y(v[0]) - 10}" text-anchor="middle">${fa(v[0])}</text><text x="${x(p.length - 1)}" y="${y(v.at(-1)) - 11}" text-anchor="middle" style="font-weight:800;fill:var(--ink)">${fa(v.at(-1))}</text><text x="310" y="110" text-anchor="start" direction="rtl">${dayText(p[0].d)}</text><text x="10" y="110" text-anchor="end" direction="rtl">${dayText(p.at(-1).d)}</text></svg></div>`;
}
const chips = (name, list, on, act = 'chip') => `<div class="chips">${list.map(m => `<button type="button" class="chip" data-act="${act}" data-id="${m}" data-name="${name}" aria-pressed="${on.includes(m)}">${m}</button>`).join('')}</div>`;
function exForm(id) {
  const e = id ? exOf(id) : { name: '', muscles: [], step: 2.5, note: '' };
  sheet(id ? 'ویرایش تمرین' : 'تمرین جدید', `<form data-form="ex" data-id="${id || ''}"><label class="f">اسم تمرین<input name="name" maxlength="60" required value="${h(e.name)}" autocomplete="off"></label>
  <div class="f" style="margin-top:14px">عضله‌ها${Object.entries(BODY).map(([g, l]) => `<div class="group">${g}</div>${chips('m', Object.keys(l), e.muscles)}`).join('')}</div>
  <div class="f" style="margin-top:8px">چی رو می‌شمری؟<div class="chips"><button type="button" class="chip" data-act="kind" data-id="" aria-pressed="${!e.timed}">تکرار</button><button type="button" class="chip" data-act="kind" data-id="1" aria-pressed="${!!e.timed}">زمان (ثانیه)</button></div></div>
  <div style="margin-top:8px">${stepper('step', 'هر بار چند کیلو سنگین‌تر بشه؟', e.step, .5)}</div><p class="note" style="margin-top:6px">اگه وزنه نداره، بذار صفر.</p>
  <label class="f" style="margin-top:14px">یادداشت<input name="note" maxlength="200" value="${h(e.note)}" autocomplete="off"></label>
  <div class="foot"><button class="go wide">${id ? 'ذخیره' : 'افزودن تمرین'}</button></div></form>`);
}
function ready() {
  const have = new Set(exs().map(e => e.name));
  sheet('لیست آماده', `<p class="note">هر کدوم رو می‌تونی بزنی، انتخاب کن.</p><div>${HOME.filter(x => !have.has(x[0])).map(x => `<button class="pick" data-act="pick" data-id="${x[0]}" aria-pressed="false"><span class="grow">${x[0]}<small>${x[1].replaceAll(',', '، ')}</small></span><span class="tick">${i('ok')}</span></button>`).join('') || '<p>همه‌ی این لیست رو داری.</p>'}</div><div class="foot"><button class="go wide" data-act="addready" disabled>انتخاب کن</button></div>`);
}
function daySheet(wd) {
  const D = day(wd); dlg.dataset.wd = wd;
  sheet(DAYS[wd], `<label class="f">اسم این روز<input name="dname" maxlength="40" value="${h(D.name)}" placeholder="هر اسمی دوست داری" autocomplete="off"></label>
  ${D.items.length ? '' : '<p class="note">تمرینی نداره، پس روز استراحته.</p>'}
  ${D.items.map((it, k) => { const e = exOf(it.ex); return `<div class="item" data-k="${k}"><header><b>${h(e.name)}</b>${k ? `<button class="ib" data-act="mv" data-id="${k}" aria-label="${h(e.name)} بره بالاتر">${i('up')}</button>` : ''}<button class="ib danger" data-act="rm" data-id="${k}" aria-label="برداشتن ${h(e.name)}">${i('bin')}</button></header><div class="three">${stepper('sets', 'ست', it.sets, 1, '', 1)}${stepper('n', unit(e), it.n, e.timed ? 5 : 1, '', 1)}${stepper('kg', 'کیلو', it.kg, e.step || 1)}</div></div>`; }).join('')}
  <button class="line wide" data-act="choose">افزودن تمرین به این روز</button><button class="go wide" data-act="close">تمام</button>`);
}
function choose(title, act, skip = []) {
  sheet(title, `${exs().filter(e => !skip.includes(e.id)).map(e => `<button class="pick" data-act="${act}" data-id="${e.id}"><span class="grow">${h(e.name)}<small>${h(e.muscles.join('، '))}</small></span>${i(act === 'additem' ? 'plus' : 'next')}</button>`).join('') || '<p>همه‌ی تمرین‌هات رو گذاشتی.</p>'}<button class="line wide" data-act="exform">تمرین جدید</button>`);
}
function review() {
  const t = L.addDays(today(), 1);
  const rows = DAYS.map((n, wd) => { const D = day(wd); return D.items.length ? `<div><h3 class="h">${h(D.name || n)}</h3>${D.items.map((it, k) => { const e = exOf(it.ex), last = L.lastSession(setsOf(it.ex), t), g = L.suggest(it, last, e), b = L.best(last);
    return `<div class="item" data-wd="${wd}" data-k="${k}" style="margin-top:8px"><header><b>${h(e.name)}</b></header><p class="note">${b ? `${ago(b.d)}: ${lift(b, e)}` : 'هنوز نزدی'}${g.up ? '. <span class="up">کامل زدی، یه پله بالاتر.</span>' : ''}</p><div class="three step2" style="margin-top:6px">${stepper('n', unit(e), g.n, e.timed ? 5 : 1, '', 1)}${stepper('kg', 'کیلو', g.kg, e.step || 1)}</div></div>`; }).join('')}</div>` : ''; }).join('');
  sheet('هدف هفته‌ی بعد', `<p class="note">عددها پیشنهاد هستن، هر کدوم رو خواستی عوض کن. بعد از ذخیره توی برنامه می‌شینن.</p>${rows}<div class="foot"><button class="go wide" data-act="savereview">ذخیره‌ی هدف‌ها</button></div>`);
}
const dateField = d => `<label class="f">تاریخ<select name="d">${Array.from({ length: 60 }, (_, k) => { const x = L.addDays(today(), -k); return `<option value="${x}"${x === d ? ' selected' : ''}>${k === 0 ? 'امروز' : k === 1 ? 'دیروز' : DAYS[L.weekday(x)]} ${dayText(x)}</option>`; }).join('')}</select></label>`;
function foodSheet() {
  const hour = new Date().getHours(), meal = dlg.dataset.meal || MEALS[hour < 11 ? 0 : hour < 17 ? 1 : 2], n = new Map(), f = foods(date);
  for (const x of db.all('food')) n.set(x.text, (n.get(x.text) || 0) + 1);
  const often = [...n].filter(([t]) => !f.some(x => x.text === t)).sort((a, b) => b[1] - a[1]).slice(0, 8);
  sheet('غذا', `${f.length ? `<div>${f.map(x => `<div class="row" style="min-height:52px;padding:4px 0"><span class="grow"><b>${h(x.text)}</b><small>${x.meal}</small></span><button class="ib danger" data-act="delfood" data-id="${x.id}" aria-label="پاک کردن ${h(x.text)}">${i('bin')}</button></div>`).join('')}</div>` : ''}
  <form data-form="food"><div class="chips">${MEALS.map(m => `<button type="button" class="chip" data-act="meal" data-id="${m}" aria-pressed="${m === meal}">${m}</button>`).join('')}</div><label class="f">چی خوردی؟<input name="text" maxlength="200" required autocomplete="off" placeholder="مثلا نیمرو و نون"></label><button class="go wide" style="margin-top:12px">ثبت غذا</button></form>
  ${often.length ? `<div><div class="f">معمولا می‌خوری</div><div class="chips">${often.map(([t]) => `<button class="chip" data-act="again" data-id="${h(t)}">${h(t)}</button>`).join('')}</div></div>` : ''}`);
}
function settings() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone, n = db.waiting(), s = db.state.sync;
  sheet('تنظیمات', `<div class="row" style="border:0"><span class="grow"><b>ذخیره روی سرور</b><small>${s === 'offline' ? 'الان اینترنت نداری. وقتی وصل بشی خودش می‌فرسته.' : s === 'error' ? 'سرور جواب نداد. چیزی گم نشده، دوباره امتحان کن.' : n ? 'در حال فرستادن' : 'همه‌چیز ذخیره شده.'}${n ? ` ${fa(n)} مورد منتظره.` : ''}</small></span><button class="txt" data-act="resync">الان بفرست</button></div>
  <button class="row" data-act="vitset"><span class="grow"><b>ویتامین دی</b><small>هر چند وقت و چقدر</small></span>${i('next')}</button>
  <button class="row" data-act="export"><span class="grow"><b>گرفتن نسخه‌ی پشتیبان</b><small>همه‌ی داده‌ها توی یه فایل</small></span>${i('next')}</button>
  ${standalone ? '' : `<div class="row"><span class="grow"><b>نصب روی گوشی</b><small>${installer ? 'مثل یه برنامه‌ی معمولی باز می‌شه.' : 'آیفون: توی سافاری دکمه‌ی Share و بعد Add to Home Screen. اندروید: توی کروم منوی سه‌نقطه و بعد Install app.'}</small></span>${installer ? '<button class="txt" data-act="install">نصب</button>' : ''}</div>`}
  <button class="row danger" data-act="logout"><span class="grow"><b>خروج از این دستگاه</b><small>داده‌ها روی سرور می‌مونن.</small></span></button>`);
}
let lastTap = 0, sure = '', st; const confirmTwice = (el, k, t) => { if (sure === k) { sure = ''; return true; } sure = k; (el.querySelector('b') || el).textContent = t; clearTimeout(st); st = setTimeout(() => { sure = ''; }, 5000); return false; };
let installer = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; });

/* ---------- actions ---------- */
const boxValue = (el, v) => { el.value = fa(+v.toFixed(2)); el.dispatchEvent(new Event('change', { bubbles: true })); };
async function saveItem(box) {
  const wd = +(box.dataset.wd ?? dlg.dataset.wd), D = day(wd), v = read(box, ['sets', 'n', 'kg']); if (!v) return;
  await saveDay(wd, { ...D, items: D.items.map((x, k) => k === +box.dataset.k ? { ...x, ...v, at: today() } : x) });
}
const A = {
  nav: el => { close(); if (el.dataset.id === view()) scrollTo(0, 0); else location.hash = '/' + el.dataset.id; },
  close, settings, review, ready, sleep() {
    const v = daily('sleep', date) || db.all('daily').filter(r => r.id.startsWith('sleep:')).sort((a, b) => a.id < b.id ? 1 : -1)[0] || { from: '23:30', to: '07:30' };
    sheet('خواب', `<form data-form="sleep"><p class="note">شبی که صبحش ${date === today() ? 'امروز' : dayText(date)} بیدار شدی.</p><div class="two" style="margin-top:12px"><label class="f">خوابیدم<input type="time" name="from" required value="${v.from}"></label><label class="f">بیدار شدم<input type="time" name="to" required value="${v.to}"></label></div><button class="go wide" style="margin-top:16px">ثبت خواب</button></form>${daily('sleep', date) ? '<button class="txt danger" data-act="delsleep">پاک کردن</button>' : ''}`);
  },
  delsleep: async () => { await db.del('daily', 'sleep:' + date); close(); },
  shift: el => { side = ''; date = L.addDays(date, +el.dataset.id); if (date > today()) date = today(); render(); },
  turn: el => { side = el.dataset.id; draw(); $('.turn')?.focus({ preventScroll: true }); },
  goto: el => { side = ''; date = el.dataset.id; location.hash = '/today'; },
  part: el => { part = el.dataset.id; render(); }, cell: el => { picked = el.dataset.id; render(); },
  log: el => { L1 = null; logger(el.dataset.id, date); },
  free: () => choose('کدوم تمرین؟', 'log'),
  swap: () => sheet('تمرین کدوم روز؟', DAYS.map((n, k) => { const D = day(k); return D.items.length ? `<button class="pick" data-act="useday" data-id="${k}" aria-pressed="${k === wdOf(date)}"><span class="grow">${h(D.name || n)}<small>${n}</small></span>${k === wdOf(date) ? i('ok') : ''}</button>` : ''; }).join('')),
  useday: async el => { const k = +el.dataset.id; if (k === L.weekday(date)) await db.del('daily', 'plan:' + date); else await db.put('daily', 'plan:' + date, { wd: k }); close(); },
  inc: el => { const b = $('input', el.parentNode), v = num(b.value), by = +el.dataset.id; boxValue(b, Math.min(2000, Math.max(+b.dataset.min, (Number.isNaN(v) ? 0 : v) + by))); },
  async addset() {
    const v = read(dlg, ['kg', 'n']); if (!v || Date.now() - lastTap < 700) return; lastTap = Date.now(); const { ex, d } = L1, e = exOf(ex), before = setsOf(ex), id = db.newId(), a = L.achieved(v, before);
    L1.won = a === 'record' ? `رکورد جدید: ${lift(v, e)}` : a === 'first' ? 'اولین رکوردت ثبت شد.' : a === 'reps' ? `بیشترین ${unit(e)} با ${kgText(v.kg)}` : '';
    await db.put('set', id, { d, ex, ...v, t: Date.now() }); logger(ex, d, v); $('.sb', dlg).scrollTop = 0; if (navigator.vibrate) navigator.vibrate(a === 'record' ? [40, 60, 90] : 25);
  },
  delset: async el => { if (sure !== el.dataset.id) { confirmTwice(el, el.dataset.id, 'پاک بشه؟'); return; } sure = ''; await db.del('set', el.dataset.id); L1.won = ''; logger(L1.ex, L1.d); toast('ست پاک شد'); },
  ex: el => exSheet(el.dataset.id), exform: el => exForm(el.dataset.id),
  async exoff(el) {
    const id = el.dataset.id; if (!confirmTwice(el, 'ex' + id, 'مطمئنی؟ دوباره بزن')) return;
    for (let k = 0; k < 7; k++) { const D = day(k); if (D.items.some(x => x.ex === id)) await saveDay(k, { ...D, items: D.items.filter(x => x.ex !== id) }); }
    await db.put('ex', id, { ...exOf(id), off: 1 }); close(); toast('از لیست برداشته شد. ست‌های قبلیش موند.');
  },
  prform: el => { const e = exOf(el.dataset.id), b = L.best(setsOf(el.dataset.id)) || { kg: 0, n: e.timed ? 30 : 10 }; sheet('ثبت رکورد', `<form data-form="pr" data-id="${el.dataset.id}"><p>${h(e.name)}</p><div class="two" style="margin-top:10px">${stepper('kg', 'وزنه (کیلو)', b.kg, e.step || 1)}${stepper('n', unit(e), b.n, e.timed ? 5 : 1, '', 1)}</div><div style="margin-top:14px">${dateField(today())}</div><button class="go wide" style="margin-top:16px">ثبت رکورد</button></form>`); },
  chip: el => el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'),
  kind: el => $$('[data-act=kind]', dlg).forEach(b => b.setAttribute('aria-pressed', b === el)),
  pick: el => { const on = el.getAttribute('aria-pressed') !== 'true'; el.setAttribute('aria-pressed', on); $('.tick', el).classList.toggle('on', on); const n = $$('.pick[aria-pressed=true]', dlg).length, b = $('[data-act=addready]', dlg); b.disabled = !n; b.textContent = n ? `افزودن ${fa(n)} تمرین` : 'انتخاب کن'; },
  async addready() { const l = $$('.pick[aria-pressed=true]', dlg).map(b => HOME.find(x => x[0] === b.dataset.id)); for (const [name, m, timed] of l) await db.put('ex', db.newId(), { name, muscles: m.split(','), step: timed ? 0 : 2.5, timed: timed || 0, note: '' }); close(); toast(`${fa(l.length)} تمرین اضافه شد`); },
  day: el => daySheet(+el.dataset.id),
  choose: () => choose(`افزودن به ${DAYS[dlg.dataset.wd]}`, 'additem', day(dlg.dataset.wd).items.map(x => x.ex)),
  async additem(el) { const wd = +dlg.dataset.wd, D = day(wd), e = exOf(el.dataset.id), b = L.best(L.lastSession(setsOf(el.dataset.id), L.addDays(today(), 1))); await saveDay(wd, { ...D, items: [...D.items, { ex: el.dataset.id, sets: 3, n: b?.n || (e.timed ? 30 : 10), kg: b?.kg || 0, at: today() }] }); daySheet(wd); },
  async mv(el) { const wd = +dlg.dataset.wd, D = day(wd), k = +el.dataset.id, l = [...D.items]; [l[k - 1], l[k]] = [l[k], l[k - 1]]; await saveDay(wd, { ...D, items: l }); daySheet(wd); },
  async rm(el) { const wd = +dlg.dataset.wd, D = day(wd); await saveDay(wd, { ...D, items: D.items.filter((_, k) => k !== +el.dataset.id) }); daySheet(wd); },
  async savereview() {
    const out = new Map(); for (const b of $$('.item', dlg)) { const v = read(b, ['n', 'kg']); if (!v) return; const wd = +b.dataset.wd, D = out.get(wd) || structuredClone(day(wd)); Object.assign(D.items[+b.dataset.k], v, { at: today() }); out.set(wd, D); }
    for (const [wd, D] of out) await saveDay(wd, D); close(); toast('هدف‌های هفته‌ی بعد ذخیره شد');
  },
  food: () => { delete dlg.dataset.meal; foodSheet(); },
  meal: el => { dlg.dataset.meal = el.dataset.id; $$('[data-act=meal]', dlg).forEach(b => b.setAttribute('aria-pressed', b === el)); },
  again: el => addFood(el.dataset.id), delfood: async el => { await db.del('food', el.dataset.id); foodSheet(); },
  async vit() { const k = 'vit:' + date; if (daily('vit', date)) await db.del('daily', k); else await db.put('daily', k, { dose: db.get('pref', 'vit').dose || 0 }); },
  vitset() {
    const v = db.get('pref', 'vit') || { every: 1, dose: 1000 };
    sheet('ویتامین دی', `<form data-form="vit"><div class="f">هر چند وقت یه بار؟<div class="chips">${[[1, 'هر روز'], [7, 'هفته‌ای یه بار'], [14, 'دو هفته یه بار'], [30, 'ماهی یه بار']].map(([n, t]) => `<button type="button" class="chip" data-act="every" data-id="${n}" aria-pressed="${n === v.every}">${t}</button>`).join('')}</div></div><label class="f" style="margin-top:8px">هر بار چند واحد؟<input name="dose" inputmode="numeric" autocomplete="off" value="${v.dose ? fa(v.dose) : ''}"></label><p class="note" style="margin-top:8px">همون مقداری رو بنویس که دکتر بهت گفته.</p><button class="go wide" style="margin-top:14px">ذخیره</button></form>`);
  },
  every: el => $$('[data-act=every]', dlg).forEach(b => b.setAttribute('aria-pressed', b === el)),
  water: async el => { const n = Math.max(0, (daily('water', date)?.n || 0) + +el.dataset.id); await db.put('daily', 'water:' + date, { n }); },
  resync: async () => { await db.sync(); settings(); },
  export() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'workout', on: today(), records: db.dump() }, null, 1)], { type: 'application/json' })); a.download = `workout-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); },
  install: async () => { await installer.prompt(); installer = null; close(); },
  async logout(el) {
    await db.sync(); if (db.waiting()) return toast('هنوز چیزی هست که ذخیره نشده. اول به اینترنت وصل شو.');
    if (!confirmTwice(el, 'out', 'مطمئنی؟ دوباره بزن')) return; try { await db.logout(); location.reload(); } catch { toast('الان نشد. دوباره امتحان کن.'); }
  }
};
async function addFood(text) { const meal = $('[data-act=meal][aria-pressed=true]', dlg).dataset.id; await db.put('food', db.newId(), { d: date, meal, text, t: Date.now() }); dlg.dataset.meal = meal; foodSheet(); }

const FORMS = {
  async login(f) {
    const b = $('button', f), e = $('.err', f); b.disabled = true; b.textContent = 'صبر کن'; const r = await db.login(f.password.value);
    if (!r) { navigator.storage?.persist?.(); return render(); }
    b.disabled = false; b.textContent = 'ورود'; e.hidden = false; e.textContent = { password: 'رمز درست نیست.', offline: 'به سرور وصل نشد. اینترنت رو چک کن.', wait: 'چند بار اشتباه زدی. یک ربع دیگه دوباره امتحان کن.', setup: 'رمز برنامه هنوز روی سرور گذاشته نشده.' }[r] || 'سرور جواب نداد. دوباره امتحان کن.'; f.password.select();
  },
  async ex(f) {
    const name = f.name.value.trim(), v = read(f, ['step']), id = f.dataset.id; if (!v) return; if (!name) return f.name.focus();
    if (exs().some(e => e.name === name && e.id !== id)) { f.name.focus(); return toast('این تمرین رو داری'); }
    await db.put('ex', id || db.newId(), { name, muscles: $$('[data-name=m][aria-pressed=true]', f).map(b => b.dataset.id), step: v.step, timed: $('[data-act=kind][aria-pressed=true]', f).dataset.id ? 1 : 0, note: f.note.value.trim() });
    if (id) exSheet(id); else { close(); toast(`${name} اضافه شد`); }
  },
  async pr(f) { const v = read(f, ['kg', 'n']); if (!v) return; const ex = f.dataset.id, a = L.achieved(v, setsOf(ex)); await db.put('set', db.newId(), { d: f.d.value, ex, ...v, t: Date.now() }); exSheet(ex); toast(a === 'first' || a === 'record' ? 'رکورد ثبت شد' : 'ثبت شد، ولی رکوردت از این بالاتره'); },
  async sleep(f) { const from = f.from.value, to = f.to.value, min = L.sleepMinutes(from, to); if (!min) return toast('این دو تا ساعت یکی‌ان'); await db.put('daily', 'sleep:' + date, { from, to, min }); close(); toast(`${hours(min)} خواب ثبت شد`); },
  async food(f) { const t = f.text.value.trim(); if (t) { await addFood(t); $('[name=text]', dlg).focus(); } },
  async vit(f) { const s = f.dose.value.trim(), dose = s ? num(s.replace(/[,،٬]/g, '')) : 0; if (Number.isNaN(dose)) return toast('این عدد درست نیست'); const old = db.get('pref', 'vit'); await db.put('pref', 'vit', { every: +$('[data-act=every][aria-pressed=true]', f).dataset.id, dose, from: old?.from || today() }); close(); toast('ذخیره شد'); }
};
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el && !el.disabled) A[el.dataset.act]?.(el); });
document.addEventListener('submit', e => { e.preventDefault(); FORMS[e.target.dataset.form]?.(e.target); });
document.addEventListener('focusin', e => { if (e.target.matches('.step input')) e.target.select(); });
document.addEventListener('change', async e => {
  const el = e.target; if (el.matches('.step input') && num(el.value) >= 0) el.value = fa(num(el.value));
  if (el.name === 'dname') { const wd = +dlg.dataset.wd; await saveDay(wd, { ...day(wd), name: el.value.trim() }); }
  else if (el.name === 'kg' && $('#bar', dlg)) { const v = num(el.value); if (v >= 0) $('#bar', dlg).innerHTML = barbell(v); }
  else if (el.closest('.item') && !el.closest('.item').dataset.wd) await saveItem(el.closest('.item'));
});
document.addEventListener('keydown', e => {                 // arrows move between days of the grid
  const c = e.target.closest?.('.cells button'), by = { ArrowUp: -1, ArrowDown: 1, ArrowRight: -7, ArrowLeft: 7 }[e.key]; if (!c || !by) return;
  const n = $(`.cells [data-id="${L.addDays(c.dataset.id, by)}"]`); if (n) { e.preventDefault(); n.focus(); }
});
addEventListener('hashchange', () => { close(); draw(); scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !dlg.open) render(); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
await db.open(render, () => { const c = $('.cloud'); if (db.state.signed && c) c.outerHTML = cloud(); else render(); });
draw(); db.sync();
