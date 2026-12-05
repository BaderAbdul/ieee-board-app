import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, filename);
const { calculateEventEvaluation, emptyEventEvaluation, isEventsDepartment } = require('../src/lib/event-evaluation.ts');
const draft = (taskSize, scores) => ({ taskSize, ratings: Object.fromEntries(['deadline', 'requirements', 'quality', 'communication'].map((key, i) => [key, scores[i]])), notes: '  ملاحظة  ' });

test('matches all 24 completed source workbook rows without importing member data', () => {
  const fixtures = JSON.parse(fs.readFileSync(new URL('./fixtures/event-evaluation-cached.json', import.meta.url)));
  const sizes = { بسيطة: 'simple', متوسطة: 'medium', رئيسية: 'major' };
  assert.equal(fixtures.length, 24);
  for (const row of fixtures) {
    const result = calculateEventEvaluation(draft(sizes[row.size], row.ratings));
    assert.equal(result.points, row.points, JSON.stringify(row));
    assert.equal(result.evaluation.label, row.label, JSON.stringify(row));
  }
});

test('matches the source table and cap for every combination of four ratings and three sizes', () => {
  // Independent table lookup using the spreadsheet's ascending lower bounds.
  const lowerBounds = [1, 5, 8, 12, 14, 18];
  const expectedPoints = { simple: [-4, -2, 0, 3, 4, 5], medium: [-6, -3, 0, 4, 6, 8], major: [-8, -4, 0, 6, 8, 10] };
  let checked = 0;
  for (let a = 1; a <= 5; a++) for (let b = 1; b <= 5; b++) for (let c = 1; c <= 5; c++) for (let d = 1; d <= 5; d++) {
    const total = a + b + c + d;
    let band = lowerBounds.filter(bound => total >= bound).length - 1;
    const capped = total >= 12 && [a,b,c,d].some(score => score < 3);
    if (capped) band = 2;
    for (const size of Object.keys(expectedPoints)) {
      const result = calculateEventEvaluation(draft(size, [a,b,c,d]));
      assert.equal(result.points, expectedPoints[size][band]);
      assert.equal(result.evaluation.total, total);
      assert.equal(result.evaluation.capped, capped);
      assert.deepEqual(Object.values(result.evaluation.ratings), [a,b,c,d]);
      assert.equal(result.evaluation.notes, 'ملاحظة');
      checked++;
    }
  }
  assert.equal(checked, 1875);
});

test('missing, fractional and out-of-range ratings never become a zero-point evaluation', () => {
  assert.equal(calculateEventEvaluation(emptyEventEvaluation()), null);
  assert.equal(calculateEventEvaluation(draft('', [3,3,3,3])), null);
  assert.equal(calculateEventEvaluation(draft('unrecognized', [3,3,3,3])), null);
  for (const score of [null, undefined, 0, -1, 6, 2.5, NaN, Infinity, '3']) {
    assert.equal(calculateEventEvaluation(draft('simple', [score,3,3,3])), null);
  }
  assert.equal(calculateEventEvaluation(draft('major', [2,5,5,5])).points, 0);
  assert.equal(calculateEventEvaluation(draft('major', [1,1,1,1])).points, -8);
  assert.equal(calculateEventEvaluation(draft('major', [3,3,3,3])).points, 6);
});

test('calculator applies to activities departments without changing other departments', () => {
  for (const name of ['الفعاليات والأنشطة', 'قسم الفعاليات و الأنشطه', 'قسم الأنشطة', 'Events & Activities', 'Events']) assert.equal(isEventsDepartment(name), true, name);
  for (const name of ['', 'Engineering', 'التصاميم', 'الإدارة العليا']) assert.equal(isEventsDepartment(name), false, name);
});
