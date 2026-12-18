import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, evaluate, fixture, match, parseDataset, searchKey } from '../src/bench.ts'

const raw = evaluate(fixture)
const normalized = evaluate(fixture, defaults)
for (const [index, item] of fixture.cases.entries()) {
  test('fixture ' + (index + 1) + ': ' + item.query + ' (' + item.topic + ')', () => {
    assert.deepEqual(normalized[index].missing, [])
    const extra = index === 14 ? ['BZ-14'] : index === 15 ? ['BH-13'] : []
    assert.deepEqual(normalized[index].extra, extra)
    assert.equal(normalized[index].pass, extra.length === 0)
  })
}
test('baseline and candidate totals expose gains and regressions', () => {
  assert.equal(raw.filter(row => row.pass).length, 6)
  assert.equal(normalized.filter(row => row.pass).length, 18)
  assert.equal(normalized.reduce((n, row) => n + row.extra.length, 0), 2)
})
test('disabling joiner removal changes the two collisions back to exact passes', () => {
  const values = evaluate(fixture, {...defaults, joiners: false})
  assert.deepEqual(values[14].actual, ['BH-13'])
  assert.deepEqual(values[15].actual, ['BZ-14'])
  assert.equal(values[14].pass && values[15].pass, true)
})
test('normalization does not modify display strings', () => {
  const snapshot = JSON.stringify(fixture)
  evaluate(fixture, defaults)
  assert.equal(JSON.stringify(fixture), snapshot)
  assert.equal(searchKey('كِتاب‌هاي ۲۰۲۴', defaults), 'کتابهای2024')
})
test('empty or separator-only queries never match every record', () => {
  assert.deepEqual(match(fixture.records, ' '), [])
  assert.deepEqual(match(fixture.records, '\u200c', defaults), [])
})
test('can import the documented fixture', () => {
  assert.deepEqual(parseDataset(JSON.stringify(fixture)), fixture)
})
test('import rejects unknown IDs, duplicate records, and repeated expectations', () => {
  const records = [{ id: 'one', label: 'کتاب' }]
  for (const candidate of [
    {records, cases: [{query: 'کتاب', expected: ['missing']}]},
    {records: [...records, ...records], cases: [{query: 'کتاب', expected: ['one']}]},
    {records, cases: [{query: 'کتاب', expected: ['one', 'one']}]},
    {records, cases: []},
  ]) assert.throws(() => parseDataset(JSON.stringify(candidate)))
})
