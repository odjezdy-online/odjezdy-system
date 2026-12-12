'use strict';
// node --test arch/test/filter.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const filter = require('../../app/filter');

const NOW = Date.parse('2026-12-12T12:00:00Z');
const helpers = { depTime: (d) => NOW + d.in * 60000, platformOf: (d) => d.platform || '' };
const DEPS = [
  { line: '1', destination: 'Centrum', platform: 'A', in: 0 },
  { line: '2', destination: 'Nádraží', platform: 'B', in: 4 },
  { line: '10', destination: 'Centrum', platform: '', in: 9 },
];
const lines = (p) => filter.apply(DEPS, filter.clean(p), helpers, NOW).map((d) => d.line);

test('no filter keeps everything that has not left', () => {
  assert.deepEqual(lines({}), ['1', '2', '10']);
});

test('walking time hides departures that cannot be caught', () => {
  assert.deepEqual(lines({ walk: 4 }), ['2', '10']);
  assert.deepEqual(lines({ walk: 5 }), ['10']);
});

test('hidden lines, destinations and platforms', () => {
  assert.deepEqual(lines({ lines: ['2'] }), ['1', '10']);
  assert.deepEqual(lines({ dests: ['Centrum'] }), ['2']);
  assert.deepEqual(lines({ platforms: ['A'] }), ['2', '10']); // a departure without a platform is never hidden by one
});

test('options are sorted naturally and keep hidden values that are not running now', () => {
  const o = filter.options(DEPS, filter.clean({ lines: ['99'] }), helpers);
  assert.deepEqual(o.lines.map((x) => x.value), ['1', '2', '10', '99']);
  assert.equal(o.lines[3].hidden, true);
  assert.deepEqual(o.platforms.map((x) => x.value), ['A', 'B']);
});

test('clean rejects junk and limits the walking time', () => {
  assert.deepEqual(filter.clean({ walk: 500, lines: [1, '', 'x', 'x'], dests: 'no' }), { walk: 60, lines: ['x'], dests: [], platforms: [] });
  assert.equal(filter.clean({ walk: -3 }).walk, 0);
});

test('prefs are stored per stop and an empty filter is removed', () => {
  const cfg = { stop: { ids: ['A1'] } };
  filter.store(cfg, filter.toggle(filter.prefsFor(cfg), 'lines', '2'));
  assert.deepEqual(filter.prefsFor(cfg).lines, ['2']);
  assert.deepEqual(filter.prefsFor({ ...cfg, stop: { ids: ['B1'] } }).lines, []);
  filter.store(cfg, filter.toggle(filter.prefsFor(cfg), 'lines', '2'));
  assert.deepEqual(cfg.filters, {});
});

test('status line summary', () => {
  assert.equal(filter.summary(filter.clean({})), '');
  assert.equal(filter.summary(filter.clean({ walk: 5, dests: ['x'] })), 'filtr, chůze 5 min');
});
