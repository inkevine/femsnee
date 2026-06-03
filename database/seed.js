/**
 * Database seed script — creates default users with hashed passwords
 * Run: npm run seed (requires MySQL running)
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

const USERS = [
  { firstName: 'System', lastName: 'Admin', email: 'admin@tzw.ltd', password: 'Admin@123', role: 'admin' },
  { firstName: 'John', lastName: 'Inspector', email: 'inspector@tzw.ltd', password: 'Inspector@123', role: 'inspector' },
  { firstName: 'Jane', lastName: 'User', email: 'user@tzw.ltd', password: 'User@1234', role: 'user' },
];

async function seed() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'fems_user',
    password: process.env.DB_PASSWORD || 'fems_pass',
    database: process.env.DB_NAME || 'fems_db',
  });

  console.log('Seeding users...');
  for (const u of USERS) {
    const hash = await bcrypt.hash(u.password, 12);
    await connection.execute(
      `INSERT INTO users (first_name, last_name, email, password_hash, role)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
      [u.firstName, u.lastName, u.email, hash, u.role]
    );
    console.log(`  ✓ ${u.email} (${u.role})`);
  }

  await connection.end();
  console.log('Seed completed.');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
