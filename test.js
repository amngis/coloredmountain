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
  '(0)(1*)(2*)(3)(4*,1*)(5,2*)(6,1*)(7,2)');
