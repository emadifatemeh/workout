/* Dates, records, targets and streaks. No DOM and no storage here, so it can be tested on its own.
   A set is { d: 'YYYY-MM-DD', ex, kg, n, t }. n is reps, or seconds for timed exercises. */
const DAY = 864e5, pad = n => String(n).padStart(2, '0');

export const iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const utc = s => Date.parse(s + 'T00:00Z');
export const addDays = (s, n) => new Date(utc(s) + n * DAY).toISOString().slice(0, 10);
export const gap = (a, b) => Math.round((utc(b) - utc(a)) / DAY);
export const weekday = s => (new Date(utc(s)).getUTCDay() + 1) % 7;          // Saturday is 0
export const weekStart = s => addDays(s, -weekday(s));

export const fa = v => String(v).replace(/\d/g, c => '۰۱۲۳۴۵۶۷۸۹'[c]).replace('.', '٫');
/* Reads digits typed on any keyboard. Gives NaN when it is not a number. */
export function num(v) {
  const s = String(v).trim().replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/[٫,،/]/g, '.');
  return /^\d+(\.\d+)?$|^\.\d+$/.test(s) ? +s : NaN;
}

export const beats = (a, b) => !b || a.kg > b.kg || (a.kg === b.kg && a.n > b.n);
const byTime = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t;
export const best = sets => sets.reduce((b, s) => beats(s, b) ? s : b, null);
/* Every set that raised the record, oldest first. */
export function records(sets) {
  const out = []; for (const s of [...sets].sort(byTime)) if (beats(s, out.at(-1))) out.push(s); return out;
}
/* What a new set achieved compared with the ones before it: 'first', 'record', 'reps' (most at a weight done before) or ''. */
export function achieved(set, before) {
  if (!before.length) return 'first';
  if (beats(set, best(before))) return 'record';
  if (before.some(s => s.kg === set.kg) && before.every(s => s.kg < set.kg || s.n < set.n)) return 'reps';
  return '';
}
export function repTable(sets) {
  const m = new Map(); for (const s of sets) if (!m.has(s.kg) || m.get(s.kg).n < s.n) m.set(s.kg, s);
  return [...m.values()].sort((a, b) => b.kg - a.kg);
}
export const lastSession = (sets, before) => {
  const d = sets.reduce((m, s) => s.d < before && s.d > m ? s.d : m, ''); return d ? sets.filter(s => s.d === d).sort(byTime) : [];
};
/* Next target. It starts from the weight really used for all the planned sets last time; when each of them reached
   the planned reps it goes up one step. A target set after that session is a decision, so it is left alone. */
export function suggest(item, last, ex) {
  const same = { kg: item.kg, n: item.n, up: false };
  if (!last.length || (item.at && item.at > last[0].d)) return same;
  const nth = v => v.sort((a, b) => b - a)[item.sets - 1];
  const kg = Math.max(item.kg, nth(last.map(s => s.kg)) ?? 0), n = nth(last.filter(s => s.kg >= kg).map(s => s.n)) ?? 0;
  if (n < item.n) return { ...same, kg };
  return kg > 0 && ex.step > 0 ? { kg: +(kg + ex.step).toFixed(2), n: item.n, up: true } : { kg, n: n + (ex.timed ? 5 : 1), up: true };
}
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25, 1, .5, .25];
export function plates(kg) {
  const out = []; let left = Math.round(kg * 100);
  for (const p of PLATES) while (left >= p * 100 && out.length < 12) { out.push(p); left -= p * 100; }
  return out;
}

export const sleepMinutes = (from, to) => { const m = s => { const [h, x] = s.split(':'); return h * 60 + +x; }; return (m(to) - m(from) + 1440) % 1440; };

/* Which weekdays were training days on a date. sched: [{ from, mask: [7 × 0/1] }] oldest first,
   so changing the plan today never rewrites the past. */
export function planned(sched, d) {
  let on = 0; for (const s of sched) if (s.from <= d) on = s.mask[weekday(d)]; return !!on;
}
export function changeSched(sched, mask, today) {
  const last = sched.at(-1); if (last && last.mask.join() === mask.join()) return sched;
  return [...sched.filter(s => s.from < today), { from: today, mask }];
}
/* Vitamin D is due when the last one is at least `every` days back. taken: Set of dates. */
export function vitDue(vit, taken, d) {
  if (!vit || d < vit.from) return false;
  for (let i = 1; i < vit.every; i++) if (taken.has(addDays(d, -i))) return false;
  return true;
}

/* log: { sets, sleep, food, vit } as Sets of dates, plus sched and vitPref. */
export function dayParts(log, d) {
  const p = { sleep: log.sleep.has(d), food: log.food.has(d) };
  if (planned(log.sched, d) || log.sets.has(d)) p.train = log.sets.has(d);
  if (vitDue(log.vitPref, log.vit, d) || log.vit.has(d)) p.vit = log.vit.has(d);
  return p;
}
export function level(log, d, only) {
  const p = dayParts(log, d); if (only) return p[only] ? 4 : 0;
  const v = Object.values(p); return Math.ceil(4 * v.filter(Boolean).length / v.length);
}
/* Training days in a row. A rest day neither adds nor breaks; today only counts once it is done. */
export function streak(log, today) {
  let first = today; for (const d of log.sets) if (d < first) first = d;
  let now = 0, top = 0;
  for (let d = first; d <= today; d = addDays(d, 1)) {
    if (log.sets.has(d)) now++; else if (planned(log.sched, d) && d < today) now = 0;
    if (now > top) top = now;
  }
  return { now, top };
}
/* Done and expected over the last n days; an unfinished today is left out. */
export function score(log, today, part, n = 28) {
  let done = 0, of = 0;
  for (let i = 0; i < n; i++) {
    const d = addDays(today, -i); if (d < log.start) break;
    const v = dayParts(log, d)[part]; if (v === undefined || (!i && !v)) continue; of++; if (v) done++;
  }
  return { done, of };
}
