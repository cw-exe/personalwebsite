import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import ts from 'typescript';
const source = fs.readFileSync(new URL('../app/lib/party-guests.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
const sandbox = {exports: {}, require: (m) => m === 'node:crypto' ? crypto : {}};
vm.runInNewContext(compiled, sandbox);
const {toGuests} = sandbox.exports;
test('one guest per email, stable id, and no private fields', () => {
  const first = {id: 'row-1', name: 'Ali', email: 'Ali@x.com'};
  const guests = [...toGuests([first, {id: 'row-2', name: ' Mei  Ling ', email: 'mei@x.com'}, {id: 'row-3', name: 'Ali Baba', email: 'ali@x.com '}]).values()];
  assert.deepEqual(guests.map((g) => g.name), ['Ali Baba', 'Mei Ling']);
  assert.equal(guests[0].id, [...toGuests([first]).values()][0].id);
  for (const g of guests) assert.deepEqual(Object.keys(g).sort(), ['id', 'name']);
  assert.ok(!JSON.stringify(guests).includes('@') && !JSON.stringify(guests).includes('row-'));
});
