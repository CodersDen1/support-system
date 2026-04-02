// Run this ONCE after npm install to seed the admin user with a proper password hash
// Usage: node database/seed.js

const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

// Try loading from .env.local first, then .env
require('dotenv').config({ path: '.env.local' });
require('dotenv').config({ path: '.env' });

console.log('📋 DATABASE_URL:', process.env.DATABASE_URL ? process.env.DATABASE_URL.replace(/:[^@]+@/, ':****@') : 'NOT SET');

async function seed() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: false,
  });

  try {
    console.log('🔗 Connecting to database...');

    // Test connection first
    const testResult = await pool.query('SELECT NOW()');
    console.log('✅ Connected! Server time:', testResult.rows[0].now);

    // Hash the admin password properly
    const adminPassword = 'supportSys123';
    const hash = await bcrypt.hash(adminPassword, 10);
    console.log('🔐 Generated password hash');

    // Update the admin agent's password hash
    const result = await pool.query(
      `UPDATE agents SET password_hash = $1 WHERE email = 'admin@support.com'`,
      [hash]
    );

    if (result.rowCount === 0) {
      // Insert if doesn't exist
      await pool.query(
        `INSERT INTO agents (name, email, password_hash, role) 
         VALUES ('Admin', 'admin@support.com', $1, 'admin')
         ON CONFLICT (email) DO UPDATE SET password_hash = $1`,
        [hash]
      );
      console.log('✅ Admin user created!');
    } else {
      console.log('✅ Admin password updated!');
    }

    console.log('   Email:    admin@support.com');
    console.log('   Password: supportSys123');
    console.log('');
    console.log('⚠️  Change this password in production!');
  } catch (error) {
    console.error('❌ Seed failed:', error);
  } finally {
    await pool.end();
  }
}

seed();
