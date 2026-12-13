import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { lessons } from '../src/curriculum.js';
import { sampleTables } from '../public/sample-data.js';
import { challenges, compareAnswer } from '../public/challenges.js';
const db = new DatabaseSync(':memory:');
for (const table of sampleTables) {
  db.exec(`CREATE TABLE ${table.name} (${table.columns.map(c=>`${c} ${c==='name'||c==='city'?'TEXT':'INTEGER'}`).join(', ')})`);
  const insert=db.prepare(`INSERT INTO ${table.name} VALUES (${table.columns.map(()=>'?').join(', ')})`);
  for (const row of table.rows) insert.run(...row);
}
const solutions={
 select:'SELECT * FROM customers',
 where:"SELECT name FROM customers WHERE city = 'Mumbai'",
 'filter-conditions':'SELECT id,total FROM orders WHERE total > 1000',
 'order-by':'SELECT id,total FROM orders ORDER BY total ASC LIMIT 2',
 aggregates:'SELECT AVG(total) AS average_total FROM orders',
 'group-by':'SELECT customer_id,SUM(total) AS spend FROM orders GROUP BY customer_id',
 having:'SELECT customer_id FROM orders GROUP BY customer_id HAVING SUM(total)>1000',
 joins:'SELECT c.name,o.id FROM customers c LEFT JOIN orders o ON c.id=o.customer_id',
 subqueries:'SELECT name FROM customers WHERE id IN (SELECT customer_id FROM orders)'
};
test('each challenge accepts a correct solution and rejects its starter query',()=>{
 for (const lesson of lessons){
  const challenge=challenges[lesson.id];assert.ok(challenge,lesson.id);
  for(const [query,expected] of [[solutions[lesson.id],true],[lesson.starter,false]]){
   const stmt=db.prepare(query),rows=stmt.all(),names=stmt.columns().map(c=>c.name);
   assert.equal(compareAnswer(challenge,names,rows.map(row=>names.map(name=>row[name]))).correct,expected,lesson.id);
  }
 }
});
test('unordered comparisons preserve duplicates, accept different row order, and handle NULL',()=>{
 const c=challenges.joins;
 assert.equal(compareAnswer(c,['name','id'],[...c.rows].reverse()).correct,true);
 assert.equal(compareAnswer(c,['name','id'],[...c.rows.slice(0,4),['Meera',104]]).correct,false);
 assert.equal(compareAnswer(c,['name','id'],[...c.rows.slice(0,4),['Dev','NULL']]).correct,false);
});
test('ordered results, aliases, counts and small numeric differences are checked',()=>{
 assert.equal(compareAnswer(challenges['order-by'],['id','total'],[[102,850],[104,600]]).correct,false);
 assert.equal(compareAnswer(challenges.aggregates,['avg'],[[1200]]).correct,false);
 assert.equal(compareAnswer(challenges.aggregates,['average_total'],[[1200.000000001]]).correct,true);
 assert.equal(compareAnswer(challenges.where,['name'],[]).correct,false);
 assert.equal(compareAnswer(challenges.where,['name','city'],[['Kabir','Mumbai']]).correct,false);
});
