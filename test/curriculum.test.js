import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { lessons, lessonIds } from '../src/curriculum.js';
import worker from '../src/worker.js';
import { sampleTables, createTableSql } from '../public/sample-data.js';

test('every lesson has a unique stable ID and its worked example produces the expected result', () => {
  assert.equal(lessonIds.size, lessons.length);
  assert.deepEqual(lessons.slice(0, 1).map(x => x.id), ['select']);
  for (const id of ['where', 'order-by', 'aggregates', 'group-by', 'having', 'joins', 'subqueries']) assert.ok(lessonIds.has(id));
  const db = new DatabaseSync(':memory:');
  for (const table of sampleTables) {
    db.exec(`CREATE TABLE ${table.name} (${table.columns.map(c => c + ' ' + (c === 'name' || c === 'city' ? 'TEXT' : 'INTEGER')).join(', ')})`);
    const insert = db.prepare(`INSERT INTO ${table.name} VALUES (${table.columns.map(() => '?').join(', ')})`);
    for (const row of table.rows) insert.run(...row);
    assert.match(createTableSql(table), new RegExp('CREATE TABLE ' + table.name));
  }
  const expected = {
    select: [['Asha','Pune'],['Kabir','Mumbai'],['Meera','Pune'],['Dev','Jaipur']],
    where: [['Asha','Pune'],['Meera','Pune']],
    'filter-conditions': [[101,1250],[102,850]],
    'order-by': [[103,2100],[101,1250],[102,850],[104,600]],
    aggregates: [[4,4800]],
    'group-by': [[1,2],[2,1],[3,1]],
    having: [[1,2]],
    joins: [['Asha',101,1250],['Kabir',102,850],['Asha',103,2100],['Meera',104,600]],
    subqueries: [[101,1250],[103,2100]]
  };
  for (const lesson of lessons) {
    assert.ok(lesson.body && lesson.example && lesson.explanation && lesson.challenge && lesson.starter, lesson.id);
    const rows = db.prepare(lesson.example).all().map(row => Object.values(row));
    assert.deepEqual(rows, expected[lesson.id], lesson.id);
    db.prepare(lesson.starter).all();
  }
  db.close();
});

test('progress accepts all curriculum IDs and rejects unknown IDs', async () => {
  const calls=[];
  const DB={prepare(sql){return {bind(...args){calls.push({sql,args});return this},async first(){return {id:'user-1'}},async run(){return {success:true}}}}};
  for (const id of [...lessonIds, 'not-a-lesson']) {
    const response = await worker.fetch(new Request('https://sqlraja.com/api/progress',{method:'POST',headers:{Origin:'https://sqlraja.com',Cookie:'session=test','Content-Type':'application/json'},body:JSON.stringify({lessonId:id})}),{APP_URL:'https://sqlraja.com',DB});
    assert.equal(response.status,id==='not-a-lesson'?400:200,id);
  }
});
