require('dotenv').config({ path: '.env.local' });
require('dotenv').config();
const { Pool } = require('pg');
const p = new Pool({ connectionString: process.env.DATABASE_URL, ssl: false });

const keepSlugs = ['go-ly','to-ly','offplanproperties-global','offplanproperties','restudio','bayyn-ai','theexecos','proptracks'];

async function cleanup() {
  const result = await p.query(
    `DELETE FROM websites WHERE slug NOT IN (${keepSlugs.map((_, i) => '$' + (i + 1)).join(',')})`,
    keepSlugs
  );
  console.log('Deleted', result.rowCount, 'old websites');
  const remaining = await p.query('SELECT name, slug FROM websites ORDER BY name');
  console.log('Remaining websites:', remaining.rows.map(r => r.name));
  await p.end();
}
cleanup().catch(e => { console.error(e); p.end(); });
