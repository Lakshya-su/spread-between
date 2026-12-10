const assert = require('node:assert/strict');
const test = require('node:test');
const { compare, remaining } = require('../assets/air-model.js');

test('the default room matches the three reference calculations', () => {
  const outcomes = compare(39, 230, 80).map(scenario => Math.round(remaining(scenario.rate, 15) * 100));
  assert.deepEqual(outcomes, [23, 14, 60]);
});

test('window-only and filtration-only tie at equal airflow and exchange order across it', () => {
  const remainingAt = flow => compare(39, 230, flow).map(scenario => remaining(scenario.rate, 15));
  assert.ok(remainingAt(80)[0] < remainingAt(80)[2]);
  assert.equal(remainingAt(230)[0], remainingAt(230)[2]);
  assert.ok(remainingAt(250)[0] > remainingAt(250)[2]);
  assert.ok(remainingAt(250)[1] < remainingAt(250)[0]);
});

test('the instant starting value is one and zero airflow leaves it unchanged', () => {
  assert.equal(remaining(5, 0), 1);
  assert.equal(remaining(0, 60), 1);
  assert.equal(compare(39, 230, 0)[1].rate, compare(39, 230, 0)[0].rate);
  assert.throws(() => compare(0, 230, 80), RangeError);
  assert.throws(() => compare(39, 230, -80), RangeError);
});
