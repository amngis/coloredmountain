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

const seed = parseColumns('(0)(1*1**1)');
assert.equal(formatColumns(expand(seed, 0)), '(0)');
assert.equal(formatColumns(expand(seed, 1)), '(0)(1*1)');
assert.equal(formatColumns(expand(seed, 3)), '(0)(1*1)(2*2,1*1)(3*3,2*2,1*1)');
assert.equal(formatColumns(expand(expand(seed, 2), 2)), '(0)(1*1)(2*2,1)(3*3,2,1)');
assert.equal(formatColumns(seed), '(0)(1*1**1)');
assert.equal(page.countingSequence(seed), '1,4');
assert.throws(() => parseColumns('(0)(1**)'));
assert.equal(formatColumns(expand(parseColumns('(0)(1*1**1)(1)'), 1)), '(0)(1*1**1)(0)(1*1**1)');
assert.equal(page.countingSequence(expand(seed, 8)), '1,3,9,27,81,243,729,2187,6561');

// The active color takes priority even when a lower color reaches higher.
const mixed = parseColumns('(0)(1)(2*2**1,1*1)');
assert.equal(formatColumns(expand(mixed, 1)), '(0)(1)(2*2,1*1)(3,2,1)');
assert.equal(formatColumns(mixed), '(0)(1)(2*2**1,1*1)');
assert.equal(formatColumns(expand(parseColumns('(0)(1**1)'), 2)), '(0)(1)(2,1)');
for (const bad of ['1**1*1', '1**1**1', '1***0', '1*1**2', '1**1***']) {
  assert.throws(() => parseColumns(`(0)(${bad})`));
}
const blue = expand(parseColumns('(0)(1*1**1***1)'), 6);
const green = expand(parseColumns('(0)(1*1**1***1****1)'), 5);
assert.equal(page.countingSequence(blue), '1,4,16,64,256,1024,4096');
assert.equal(page.countingSequence(green), '1,5,25,125,625,3125');

// Coincident legs use the highest color; distinct left feet remain visible.
function render(input) {
  let svg;
  page.document = {createElement: () => ({
    appendChild() {}, insertAdjacentHTML(_, html) { svg = html; }
  })};
  page.drawMountain({appendChild() {}}, 'test', parseColumns(input));
  return svg;
}
const overlap = render('(0)(1*1**1***1)');
assert.match(overlap, /stroke="#00875a"/);
assert.doesNotMatch(overlap, /#191919|#d32f36|#1769cf|stroke-dasharray/);
const separate = render('(0)(1)(2*2**1)');
assert.match(separate, /stroke="#d32f36"/);
assert.match(separate, /stroke="#1769cf"/);
