// Expected results use the published starter dataset. Answers are checked locally.
export const challenges = {
  'select': { columns: 3, rows: [[1,'Asha','Pune'],[2,'Kabir','Mumbai'],[3,'Meera','Pune'],[4,'Dev','Jaipur']], hint: 'Select all three columns from customers.' },
  'where': { columns: 1, rows: [['Kabir']], hint: 'Return only the name column for the customer whose city is Mumbai.' },
  'filter-conditions': { columns: 2, rows: [[101,1250],[103,2100]], hint: 'Return id and total for orders above 1,000.' },
  'order-by': { columns: 2, rows: [[104,600],[102,850]], ordered: true, hint: 'Sort totals from low to high and return two rows.' },
  'aggregates': { columns: 1, columnNames: ['average_total'], rows: [[1200]], hint: 'Use AVG(total) and name the column average_total.' },
  'group-by': { columns: 2, rows: [[1,3350],[2,850],[3,600]], hint: 'Group by customer_id and calculate SUM(total).' },
  'having': { columns: 1, rows: [[1]], hint: 'Use HAVING with SUM(total), and return only customer_id.' },
  'joins': { columns: 2, rows: [['Asha',101],['Asha',103],['Kabir',102],['Meera',104],['Dev',null]], hint: 'Use a LEFT JOIN from customers to orders, returning name and order ID.' },
  'subqueries': { columns: 1, rows: [['Asha'],['Kabir'],['Meera']], hint: 'Use the customer IDs in orders to return the matching customer names once each.' }
};
const value = v => v == null ? null : typeof v === 'bigint' ? Number(v) : v;
function sameValue(a,b) {
  a=value(a); b=value(b);
  if (typeof a === 'number' && typeof b === 'number') return Number.isFinite(a) && Math.abs(a-b) <= 1e-8 * Math.max(1,Math.abs(b));
  return a === b;
}
function sameRow(a,b) { return a.length===b.length && a.every((v,i)=>sameValue(v,b[i])); }
export function compareAnswer(challenge, columnNames, actualRows) {
  if (!challenge) return { correct:false, message:'Answer checking is not available for this lesson.' };
  if (columnNames.length !== challenge.columns) return {correct:false, message:`Expected ${challenge.columns} column${challenge.columns===1?'':'s'}, but your query returned ${columnNames.length}. ${challenge.hint}`};
  if (challenge.columnNames && !challenge.columnNames.every((name,i)=>columnNames[i].toLowerCase()===name.toLowerCase())) return {correct:false,message:`Check the column name. ${challenge.hint}`};
  if (actualRows.length !== challenge.rows.length) return {correct:false,message:`Expected ${challenge.rows.length} row${challenge.rows.length===1?'':'s'}, but your query returned ${actualRows.length}. ${challenge.hint}`};
  if (challenge.ordered) return challenge.rows.every((row,i)=>sameRow(actualRows[i],row)) ? {correct:true,message:'Correct! Your result matches the challenge.'} : {correct:false,message:`The values or their order do not match yet. ${challenge.hint}`};
  const unmatched = actualRows.map(row => [...row]);
  for (const row of challenge.rows) { const i=unmatched.findIndex(actual=>sameRow(actual,row)); if (i<0) return {correct:false,message:`The result does not match yet. ${challenge.hint}`}; unmatched.splice(i,1); }
  return {correct:true,message:'Correct! Your result matches the challenge.'};
}
