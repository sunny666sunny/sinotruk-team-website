import { createClient } from '@libsql/client';

const db = createClient({ url: 'file:admin.db' });
const tables = db.execute(
  "select name from sqlite_master where type='table' and name not like 'sqlite_%' order by name"
);
const rows = tables.rows;
console.log('TABLES:', rows.length);
for (const row of rows) {
  const t = row.name;
  const cnt = db.execute(`select count(*) as c from "${t}"`);
  console.log(String(t).padEnd(20), cnt.rows[0].c);
}
