'use strict';
// node --test arch/test/alertmatch.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { linesOf, concerns } = require('../../app/alertmatch');

const PID = { provider: 'PID', lines: ['450'] }, DUK = { provider: 'DUK', lines: ['450', 'U1'] };
const usti = [{ provider: 'DUK', type: 'bus', line: '450' }, { provider: 'JDF', type: 'bus', line: '452' }, { provider: 'ČD', type: 'train', line: 'U1' }];

test('the closure of PID 450 is not shown for DÚK 450', () => {
  assert.equal(linesOf(PID, usti).size, 0);
  assert.equal(concerns(PID, usti[0], usti), false);
  assert.equal(concerns(DUK, usti[0], usti), true);
});
test('also at a stop both systems serve', () => {
  const both = [...usti, { provider: 'PID', type: 'bus', line: '450' }, { provider: 'JDF', type: 'bus', line: '450' }];
  assert.equal(concerns(PID, both[0], both), false);
  assert.equal(concerns(PID, both[3], both), true);
});
test('timetable rows and trains under DÚK names keep their alerts', () => {
  assert.equal(concerns({ provider: 'DUK' }, usti[1], usti), true);
  assert.equal(concerns(DUK, usti[2], usti), true);
  assert.equal(concerns({ provider: 'DUK' }, { provider: 'ČD', type: 'train', line: 'R15' }, [...usti, { provider: 'ČD', type: 'train', line: 'R15' }]), false);
});
