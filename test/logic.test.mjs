import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../public/logic.js';
const S = (d, kg, n, t = 0) => ({ d, kg, n, t, ex: 'a' });

test('dates', () => {
  assert.equal(L.weekday('2026-12-26'), 0); assert.equal(L.weekday('2027-01-01'), 6);
  assert.equal(L.weekStart('2026-12-29'), '2026-12-26'); assert.equal(L.addDays('2026-12-31', 1), '2027-01-01'); assert.equal(L.gap('2026-12-26', '2027-01-02'), 7);
});
test('numbers from any keyboard', () => {
  assert.equal(L.num('۲۲٫۵'), 22.5); assert.equal(L.num('٢٠'), 20); assert.equal(L.num(' 7.5 '), 7.5); assert.equal(L.num('۲۲/۵'), 22.5);
  for (const v of ['', 'abc', '-3', '1.2.3']) assert.ok(Number.isNaN(L.num(v)), v); assert.equal(L.fa(22.5), '۲۲٫۵');
});
test('records: heavier wins, then more reps', () => {
  const s = [S('2026-12-01', 20, 8, 1), S('2026-12-01', 20, 10, 2), S('2026-12-08', 15, 20, 3), S('2026-12-08', 22.5, 5, 4)];
  assert.deepEqual(L.best(s), s[3]); assert.deepEqual(L.records(s).map(x => [x.kg, x.n]), [[20, 8], [20, 10], [22.5, 5]]);
  assert.equal(L.achieved(S('x', 20, 10), []), 'first'); assert.equal(L.achieved(S('x', 25, 1), s), 'record');
  assert.equal(L.achieved(S('x', 20, 12), s), 'reps'); assert.equal(L.achieved(S('x', 20, 10), s), ''); assert.equal(L.achieved(S('x', 10, 5), s), '');
  assert.equal(L.achieved(S('x', 15, 9), [S('y', 15, 8), S('y', 20, 10)]), '', 'ten at a heavier weight already beats it');
  assert.deepEqual(L.repTable(s).map(x => [x.kg, x.n]), [[22.5, 5], [20, 10], [15, 20]]);
});
test('next target', () => {
  const it = { sets: 3, n: 10, kg: 20 }, full = [S('d', 20, 10), S('d', 20, 11), S('d', 20, 10)];
  assert.deepEqual(L.suggest(it, full, { step: 2.5 }), { kg: 22.5, n: 10, up: true });
  assert.deepEqual(L.suggest(it, full.slice(1), { step: 2.5 }), { kg: 20, n: 10, up: false });
  assert.deepEqual(L.suggest({ sets: 1, n: 12, kg: 0 }, [S('d', 0, 12)], { step: 2.5 }), { kg: 0, n: 13, up: true });
  assert.deepEqual(L.suggest({ sets: 1, n: 30, kg: 0 }, [S('d', 0, 40)], { step: 0, timed: true }), { kg: 0, n: 45, up: true });
  const it2 = { sets: 2, n: 10, kg: 20 }, heavy = [S('2026-12-08', 22.5, 8), S('2026-12-08', 22.5, 8)];
  assert.deepEqual(L.suggest(it2, heavy, { step: 2.5 }), { kg: 22.5, n: 10, up: false }, 'keeps the weight already reached');
  assert.deepEqual(L.suggest(it2, heavy.map(s => ({ ...s, n: 10 })), { step: 2.5 }), { kg: 25, n: 10, up: true });
  assert.deepEqual(L.suggest({ ...it2, kg: 15, at: '2026-12-09' }, heavy, { step: 2.5 }), { kg: 15, n: 10, up: false }, 'a newer target is respected');
  assert.deepEqual(L.suggest(it2, [], { step: 2.5 }), { kg: 20, n: 10, up: false });
  assert.deepEqual(L.lastSession([S('2026-12-01', 1, 1), S('2026-12-08', 2, 2), S('2026-12-15', 3, 3)], '2026-12-15').map(s => s.kg), [2]);
});
test('plates add up', () => { assert.deepEqual(L.plates(42.5), [25, 15, 2.5]); assert.deepEqual(L.plates(0), []); assert.equal(L.plates(63.75).reduce((a, b) => a + b), 63.75); });
test('sleep over midnight', () => { assert.equal(L.sleepMinutes('23:30', '07:15'), 465); assert.equal(L.sleepMinutes('01:00', '08:00'), 420); });

const log = o => ({ sets: new Set(), sleep: new Set(), food: new Set(), vit: new Set(), sched: [], vitPref: null, start: '2026-12-01', ...o });
test('streak: rest days pass, missed days break, today waits', () => {
  // training Sat, Mon, Wed
  const sched = [{ from: '2026-12-12', mask: [1, 0, 1, 0, 1, 0, 0] }], sets = new Set(['2026-12-12', '2026-12-14', '2026-12-16', '2026-12-19']);
  assert.deepEqual(L.streak(log({ sched, sets }), '2026-12-21'), { now: 4, top: 4 });
  assert.deepEqual(L.streak(log({ sched, sets }), '2026-12-22'), { now: 0, top: 4 });
  assert.deepEqual(L.streak(log({ sched, sets: new Set([...sets, '2026-12-21']) }), '2026-12-21'), { now: 5, top: 5 });
  assert.deepEqual(L.streak(log({}), '2026-12-21'), { now: 0, top: 0 });
});
test('changing the plan keeps the past', () => {
  let s = L.changeSched([], [1, 0, 0, 0, 0, 0, 0], '2026-12-01'); s = L.changeSched(s, [0, 1, 0, 0, 0, 0, 0], '2026-12-20');
  assert.ok(L.planned(s, '2026-12-05')); assert.ok(L.planned(s, '2026-12-19')); assert.ok(!L.planned(s, '2026-12-26')); assert.ok(L.planned(s, '2026-12-27')); assert.ok(!L.planned(s, '2026-11-28'));
  assert.equal(L.changeSched(s, [0, 1, 0, 0, 0, 0, 0], '2026-12-25'), s);
  assert.equal(L.changeSched(s, [1, 1, 0, 0, 0, 0, 0], '2026-12-20').length, 2, 'two edits in one day leave one entry');
});
test('vitamin D', () => {
  const v = { every: 7, from: '2026-12-01' }, t = new Set(['2026-12-05']);
  assert.ok(L.vitDue(v, t, '2026-12-03')); assert.ok(!L.vitDue(v, t, '2026-12-11')); assert.ok(L.vitDue(v, t, '2026-12-12')); assert.ok(!L.vitDue(null, t, '2026-12-12')); assert.ok(!L.vitDue(v, t, '2026-11-30'));
  assert.ok(L.vitDue({ every: 1, from: '2026-12-01' }, t, '2026-12-06'));
});
test('grid level', () => {
  const d = '2026-12-12', l = log({ sched: [{ from: d, mask: [1, 0, 0, 0, 0, 0, 0] }], sleep: new Set([d]), food: new Set([d]) });
  assert.equal(L.level(l, d), 3); assert.equal(L.level(l, d, 'train'), 0); assert.equal(L.level(l, d, 'sleep'), 4);
  assert.equal(L.level(log({}), d), 0); l.sets.add(d); assert.equal(L.level(l, d), 4);
});
test('score skips an unfinished today and days before the start', () => {
  const l = log({ start: '2026-12-10', sleep: new Set(['2026-12-10', '2026-12-12']) });
  assert.deepEqual(L.score(l, '2026-12-13', 'sleep'), { done: 2, of: 3 });
});
