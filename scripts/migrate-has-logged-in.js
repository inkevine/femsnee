/**
 * Add users.has_logged_in — invited inspectors show as "Invited" until first login.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mysql = require('mysql2/promise');

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'fems_db',
  });

  const [cols] = await conn.execute(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'has_logged_in'`,
    [process.env.DB_NAME || 'fems_db']
  );

  if (cols.length === 0) {
    await conn.execute(
      `ALTER TABLE users ADD COLUMN has_logged_in TINYINT(1) NOT NULL DEFAULT 0 AFTER is_active`
    );
    await conn.execute('UPDATE users SET has_logged_in = 1');
    console.log('Added users.has_logged_in and marked existing users as logged in.');
  } else {
    console.log('Column has_logged_in already exists — skipped.');
  }

  await conn.end();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
