import { sampleTables, createTableSql } from './sample-data.js';
import { challenges, compareAnswer } from './challenges.js';
import * as duckdb from 'https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.29.0/+esm';
const query=document.querySelector('#query'), output=document.querySelector('#result'), status=document.querySelector('#status');
const run=document.querySelector('#run'), check=document.querySelector('#check-answer'), feedback=document.querySelector('#answer-feedback');
const initial=query.value, lessonId=check.dataset.lesson; let conn;
async function newDatabase() {
  const bundle=await duckdb.selectBundle(duckdb.getJsDelivrBundles());
  const workerUrl=URL.createObjectURL(new Blob([`importScripts("${bundle.mainWorker}");`],{type:'text/javascript'}));
  const worker=new Worker(workerUrl); URL.revokeObjectURL(workerUrl);
  const db=new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(),worker);
  try { await db.instantiate(bundle.mainModule,bundle.pthreadWorker); const connection=await db.connect(); for (const table of sampleTables) await connection.query(createTableSql(table)); return {db,worker,connection}; }
  catch(error) { worker.terminate(); throw error; }
}
async function init(){status.textContent='Starting the SQL engine…';const instance=await newDatabase();conn=instance.connection;status.textContent='Engine ready';}
const ready=init().catch(e=>{status.textContent='Engine unavailable';output.textContent='Could not load the SQL engine. Check your connection and refresh the page.';run.disabled=true;check.disabled=true;console.error(e)});
function showResult(result){
  output.textContent='';const rows=result.toArray(), table=document.createElement('table'),head=document.createElement('tr');
  for(const f of result.schema.fields){const th=document.createElement('th');th.textContent=f.name;head.append(th)}table.append(head);
  for(const row of rows.slice(0,100)){const tr=document.createElement('tr');for(const f of result.schema.fields){const td=document.createElement('td'),v=row[f.name];td.textContent=v==null?'NULL':String(v);tr.append(td)}table.append(tr)}
  output.append(table);status.textContent=`${rows.length} row${rows.length===1?'':'s'}${rows.length>100?' · showing first 100':''}`;
}
function setFeedback(message,kind){feedback.textContent=message;feedback.className=`answer-feedback ${kind}`;feedback.hidden=false;}
async function execute(checking=false){
  await ready;if(!conn)return;const sql=query.value.trim();if(!sql){setFeedback('Write a query before running it.','error');return;}
  run.disabled=true;check.disabled=true;status.textContent=checking?'Checking…':'Running…';feedback.hidden=true;let isolated;
  try{
    if(checking){
      // A fresh database prevents changes in the practice editor from affecting the expected answer.
      isolated=await newDatabase();
      const result=await isolated.connection.query(sql);showResult(result);
      const fields=result.schema.fields.map(f=>f.name),rows=result.toArray().map(row=>fields.map(name=>row[name]));
      const verdict=compareAnswer(challenges[lessonId],fields,rows);setFeedback(verdict.message,verdict.correct?'success':'retry');
    }else{showResult(await conn.query(sql));}
  }catch(e){output.textContent=e.message;status.textContent='Check your query';setFeedback('Your query could not run. Check the error below, then try again.','error');}
  finally{if(isolated){try{await isolated.connection.close();await isolated.db.terminate()}catch{} isolated.worker.terminate()}run.disabled=false;check.disabled=false;}
}
run.addEventListener('click',()=>execute(false));check.addEventListener('click',()=>execute(true));query.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter')execute(false)});document.querySelector('#reset').onclick=()=>{query.value=initial;feedback.hidden=true};
