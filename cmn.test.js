// Run with node coloredmountain/cmn.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const page = {window: {}};
vm.runInNewContext(fs.readFileSync(`${__dirname}/script.js`, 'utf8'), page);
const {parseColumns, formatColumns, expand} = page;

// Red and black parents disagree in both directions. Check the copy boundary
// as well as the mark on the reduced pivot.
for (const [input, expected] of [
  ['(0)(1*1)(2)(3*2)', '(0)(1*1)(2)(3*1)(4,1)'],
  ['(0)(1)(2*2)(3*2)', '(0)(1)(2*2)(3)(4*4,1*1)'],
  ['(0)(1*1)(2*2,1*1)', '(0)(1*1)(2*2,1)'],
]) {
  const columns = parseColumns(input);
  assert.equal(formatColumns(expand(columns, 1)), expected);
  assert.equal(formatColumns(columns), input);
}

// A lower foot reaching left of the bad root stays anchored across copies.
assert.equal(formatColumns(expand(parseColumns('(0)(1*1)(2*1,1*1)'), 2)),
  '(0)(1*1)(2*1,1)(3*1,2,1)');

const rules = fs.readFileSync(`${__dirname}/CMN.md`, 'utf8');
for (const line of rules.split(/\r?\n/)) {
  if (!line.startsWith('(') || !line.includes('=')) continue;
  const [input, expected] = line.trim().split('=');
  const columns = parseColumns(input);
  if (expected.startsWith('(')) {
    const prefix = parseColumns(expected.replace(/\.+$/, ''));
    const result = expand(columns, prefix.length - columns.length + 1).slice(0, prefix.length);
    assert.equal(formatColumns(result), formatColumns(prefix), input);
  } else {
    assert.equal(page.countingSequence(columns), expected, input);
  }
}
