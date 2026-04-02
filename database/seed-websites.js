// Seed the 8 services/websites into the database
// Usage: node database/seed-websites.js

const { Pool } = require('pg');

require('dotenv').config({ path: '.env.local' });
require('dotenv').config({ path: '.env' });

const WEBSITES = [
  { name: 'Go.ly', slug: 'go-ly', url: '' },
  { name: 'To.ly', slug: 'to-ly', url: '' },
  { name: 'OffplanProperties Global', slug: 'offplanproperties-global', url: '' },
  { name: 'OffplanProperties', slug: 'offplanproperties', url: '' },
  { name: 'Restudio', slug: 'restudio', url: '' },
  { name: 'Bayyn.ai', slug: 'bayyn-ai', url: '' },
  { name: 'TheExecos', slug: 'theexecos', url: '' },
  { name: 'Proptracks', slug: 'proptracks', url: '' },
];

async function seedWebsites() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: false,
  });

  try {
    console.log('Connecting to database...');
    const testResult = await pool.query('SELECT NOW()');
    console.log('Connected! Server time:', testResult.rows[0].now);

    for (const site of WEBSITES) {
      const existing = await pool.query('SELECT id FROM websites WHERE slug = $1', [site.slug]);
      if (existing.rows.length > 0) {
        console.log(`  Already exists: ${site.name}`);
        continue;
      }

      await pool.query(
        'INSERT INTO websites (name, slug, url) VALUES ($1, $2, $3)',
        [site.name, site.slug, site.url || null]
      );
      console.log(`  Added: ${site.name}`);
    }

    console.log('Done! All websites seeded.');
  } catch (error) {
    console.error('Seed failed:', error);
  } finally {
    await pool.end();
  }
}

seedWebsites();
