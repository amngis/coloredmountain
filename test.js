// Run with: node nyexpander/test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const page = {window: {}};
vm.runInNewContext(fs.readFileSync(`${__dirname}/script.js`, 'utf8'), page);
const {parseColumns, formatColumns, expand} = page;

function check(input, steps, expected) {
  let rows = parseColumns(input);
  for (const n of steps) {
    const before = formatColumns(rows);
    const next = expand(rows, n);
    assert.equal(formatColumns(rows), before);
    rows = next;
    if (rows.length) assert.deepEqual(rows, parseColumns(formatColumns(rows)));
  }
  assert.equal(formatColumns(rows), expected);
}

check('(0)(1*)(2*,1*)', [0], '(0)(1*)');
check('(0)(1*)(2*,1*)', [3], '(0)(1*)(2,1*)(3,2,1*)(4,3,2,1*)');
check('(0)(1*)(2*,1*)(3*,2*,1*)', [3],
  '(0)(1*)(2*,1*)(3,2*,1*)(4,3,2*,1*)(5,4,3,2*,1*)');
check('(0)(1*)(2*,1*)(3*,2*,1)', [2], '(0)(1*)(2*,1*)(3,2*,1)(4,3,2*,1)');
check('(0)(1)(2,1*)(3,2*,1*)', [2], '(0)(1)(2,1*)(3,2*,1)(4,3*,2,1)');
check('(0)(1*)(2*,1)(3*,1*)', [3],
  '(0)(1*)(2*,1)(3,1*)(4*,2,1)(5,2,1*)(6*,3,2,1)(7,3,2,1*)');
check('(0)(1)(2,1)(3,2,1)(4*,3*)', [3],
  '(0)(1)(2,1)(3,2,1)(4*,3)(5*,4,1)(6*,5,2,1)');
check('(0)(1*)(2*)', [3], '(0)(1*)(2)(3*,1*)(4,2)(5*,3*,1*)(6,4,2)');
check('(0)(1*)(1*)', [3], '(0)(1*)(1)(2*,1*)(2,1)(3*,2*,1*)(3,2,1)');
check('(0)(1)(2*)(3*)', [2,1], '(0)(1)(2*)(3)(4*,1*)(5,1*)');
check('(0)(1)(2,1)(3,1)', [2], '(0)(1)(2,1)(3)(4,1)(5)(6,1)');

// A red parent endpoint can itself lack support even when the cut is all red.
check('(0)(1)(2*,1*)(3*,2*,1*)', [2], '(0)(1)(2*,1*)(3*,2*,1)(4*,3*,2,1)');
check('(0)(1*)(2,1)(3*,1*)', [2], '(0)(1*)(2,1)(3,1*)(4,2,1)(5,2,1*)');
check('(0)(1*)(1)(2*,1*)', [1], '(0)(1*)(1)(2*,1)');
check('(0)(1*)(1)(2*,1*)', [3], '(0)(1*)(1)(2*,1)(3*,2,1)(4*,3,2,1)');
check('(0)(1*)(1)(2*,1)', [3], '(0)(1*)(1)(2,1)(3,2,1)(4,3,2,1)');
// Previously self-reproducing paths.
check('(0)(1*)(1*)', [2,0,2,1,1,1], '(0)(1*)(1)(2*,1)(3,1)');
const round = [2,0,2,0,1,1,1];
check('(0)(1*)(2*)(3*)', [...round, ...round],
  '(0)(1*)(2*)(3)(4*,1*)(5,2*)(6,3)(7*,4*,1*)(8,5*,2)(9*,6*,3)');

const {countingSequence} = page;
assert.equal(countingSequence([]), '');
assert.equal(countingSequence(parseColumns('(0)(1*)(1)(2*,1*)')), '1,3,2,6');
assert.equal(countingSequence(parseColumns('(0)(1*)(1)(2*,1)')), '1,3,2,5');
// A full triangle doubles at each column, past both the old step budget
// and the exact integer range of Number. A final root still counts as one.
let triangle = '(0)';
const counts = [1n];
for (let i=1;i<=64;i++) {
  triangle += `(${Array.from({length:i}, (_,k)=>i-k).join(',')})`;
  counts.push(2n ** BigInt(i));
}
assert.equal(countingSequence(parseColumns(triangle+'(0)')), counts.join(',')+',1');

// Check red support, black replacement by a red parent, and generated blocks
// against actual fixed-width traversal, independently of the counting formula.
for (const input of ['(0)(1*)(1)(2*,1)(3*,2,1)', '(0)(1*)(1*)', '(0)(1*)(2*)', '(0)(1*)(2,1)(3,2)',
                     '(0)(1)(2*,1*)(3*,2*,1*)', '(0)(1*)(2*,1*)(3*,2*,1*)']) {
  const original = parseColumns(input);
  for (const rows of [original, expand(original, 3)]) {
    const expected = rows[0].map((_, i) => {
      const width = i + 1;
      let current = page.mountainPrefix(rows, width);
      const seen = new Set();
      while (current[0]?.length === width) {
        const key = formatColumns(current);
        assert.ok(!seen.has(key), `Repeated state: ${key}`);
        seen.add(key);
        current = page.mountainPrefix(expand(current, 1), width);
      }
      return seen.size;
    });
    assert.equal(countingSequence(rows), expected.join(','), formatColumns(rows));
  }
}

check('(0)(1**)', [3], '(0)(1*)(2*,1*)(3*,2*,1*)');
check('(0)(1**)', [1,2], '(0)(1)(2,1)');
check('(0)(1*)(2**)', [2], '(0)(1*)(2*)(3*,1*)');
check('(0)(1**)(2**)', [2], '(0)(1**)(2*)(3**,1**)(4*,2*)');
check('(0)(1*)(2**,1**)', [2], '(0)(1*)(2**,1*)(3**,2*,1*)');
check('(0)(1**)(2**,1**)', [2], '(0)(1**)(2*,1**)(3*,2*,1**)');
assert.equal(countingSequence(parseColumns('(0)(1**)(2**,1**)')), '1,4,10');
assert.throws(()=>parseColumns('(0**)'));
assert.throws(()=>parseColumns('(0)(1** * )'));
check('(0)(1***)', [3], '(0)(1**)(2**,1**)(3**,2**,1**)');
check('(0)(1****)', [1,1,1,1], '(0)(1)');
check('(0)(1***)(2****,1****)', [1], '(0)(1***)(2****,1***)');
const stars = '*'.repeat(100);
check(`(0)(1${stars})`, [1], `(0)(1${stars.slice(1)})`);
assert.equal(countingSequence(parseColumns(`(0)(1${stars})`)), '1,102');

// With only one layer of black cover, the parent must have a black incoming edge, not just grade 0.
check('(0)(1*)(1)(2*,1)(3*,2)', [3], '(0)(1*)(1)(2*,1)(3*,1)(4*,1)(5*,1)');
check('(0)(1*)(1)(2*,1)(3*,1)', [3],
  '(0)(1*)(1)(2*,1)(3,1)(4*,2,1)(5,2,1)(6*,3,2,1)(7,3,2,1)');
check('(0)(1*)(2*,1*)(3*,2)', [1], '(0)(1*)(2*,1*)(3,2)');
check('(0)(1*)(2*)', [2,0,1,2], '(0)(1*)(2)(3,1)(4,2,1)');
// A lower black edge still covers the stars when the top edge disappears.
const prefix = '(0)(1*)(1)(2*,1)';
check(prefix+'(3*,2,1)', [3], prefix+'(3*,2)(4*,3)(5*,4)');
check(prefix+'(3*,2,1)', [1,1,1], prefix+'(3,1)');
check(prefix+'(3**,2,1)', [1], prefix+'(3**,2)');
const nineteen = '(0)(1*)(1)(2*,1*)(2,1)(3*,2*,1)(3*,2,1)(4*,3*,2,1)';
assert.equal(countingSequence(expand(parseColumns(nineteen),3)), '1,3,2,6,4,10,9,18,32,52');

// Positive cover: 3 above 5 descends first; equal grades select the lower edge.
check('(0)(1*****)(2*****,1***)', [2], '(0)(1*****)(2*****,1**)(3*****,2**,1**)');
check('(0)(1*****)(2*****,1***)', [1,1,1,1], '(0)(1*****)(2****,1)');
check('(0)(1*****)(2*****,1*****)', [2], '(0)(1*****)(2****,1*****)(3****,2****,1*****)');
const mixed = '(0)(1*****)(2*****,1***)';
check(mixed+'(3*****,2***,1**)', [2], mixed+'(3*****,2***,1*)(4*****,3***,2*,1*)');
check(mixed+'(3*****,2***,1****)', [1], mixed+'(3*****,2***,1***)');
check(mixed+'(3*****,2***)', [2], mixed+'(3*****,2**)(4*****,3***,1***)(5*****,4**,2**)');
