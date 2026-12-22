// Run with: node coloredmountain/test.js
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

// A zero step removes the last column, including the final root.
check('(0)(1*1)(2*2,1*1)', [0], '(0)(1*1)');
check('(0)', [0], '');
check('(0)(1*1)(0)', [3], '(0)(1*1)');

// Black BMS copies, then mixed red/black multi-step expansions.
check('(0)(1)(2,1)(3,1)', [2], '(0)(1)(2,1)(3)(4,1)(5)(6,1)');
check('(0)(1)(2,1)(3)(3,2,1)', [2], '(0)(1)(2,1)(3)(3,2)(4)(4,3)(5)');
check('(0)(1*1)', [3,1], '(0)(1)(2,1)(3,2)');
check('(0)(1*1)(2*2,1*1)', [1,2], '(0)(1*1)(2*1,1)(3*1,2,1)');
check('(0)(1*1)(2*1,1)', [2], '(0)(1*1)(2,1)(3*3,2*2,1*1)(4,3,2,1)(5*5,4*4,3*3,2*2,1*1)');

// External feet stay on their original row, even when 1*1 would parse.
check('(0)(1)(2*2)(3*3)', [3], '(0)(1)(2*2)(3*2)(4*2,1)(5*2,2,1)');
// A foot on the root moves with the block, including into the gap.
check('(0)(1)(2*2)(3*2)', [2], '(0)(1)(2*2)(3)(4*4,1*1)(5,2)(6*6,3*3,1*1)');

// Shorthand normalizes to explicit marks. Repeated stars are no longer grades.
assert.equal(formatColumns(parseColumns('(0)(1*)(2*,1*)')), '(0)(1*1)(2*2,1*1)');
for (const input of ['(0)(1**)', '(0)(1*0)', '(0)(1*2)', '(0)(1)(2,1)(3,1*2)', '(0)(2*2)', '(0*1)']) {
  assert.throws(() => parseColumns(input), input);
}
assert.equal(page.countingSequence([]), '');
assert.equal(page.countingSequence(parseColumns('(0)(1*1)(1)(2*2,1*1)')), '1,3,2,6');

// A smaller bottom parent is insufficient if the intermediate step is missing.
for (const input of ['(0)(2)', '(0)(1)(3)', '(0)(2)(1,1*1)(3*3,1)']) {
  assert.throws(() => parseColumns(input), input);
}
// Skip the adjacent sibling: its upper 1 is not on this column's foot chain.
const siblings = '(0)(1,1)(2,1)(2,2*2)(2*2)';
assert.equal(parseColumns(siblings)[3][1].red, 1);
check(siblings, [1], '(0)(1,1)(2,1)(2,2*2)(2)(3,1)(3,1*1)');
// No matching foot: never substitute the black parent with the wrong value.
assert.throws(() => parseColumns('(0)(1)(2,2*2)'));
