// The same starter data powers the visible reference tables and the practice database.
export const sampleTables = [
  { name: 'customers', columns: ['id','name','city'], rows: [[1,'Asha','Pune'],[2,'Kabir','Mumbai'],[3,'Meera','Pune'],[4,'Dev','Jaipur']] },
  { name: 'orders', columns: ['id','customer_id','total'], rows: [[101,1,1250],[102,2,850],[103,1,2100],[104,3,600]] }
];
export function createTableSql(table) {
  const literal = value => typeof value === 'number' ? String(value) : "'" + String(value).replaceAll("'", "''") + "'";
  return `CREATE TABLE ${table.name} AS SELECT * FROM (VALUES ${table.rows.map(row => `(${row.map(literal).join(', ')})`).join(', ')}) AS t(${table.columns.join(', ')})`;
}
