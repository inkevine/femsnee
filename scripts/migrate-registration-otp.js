/**
 * Add registration_otps table to an existing fems_db
 * Usage: node scripts/migrate-registration-otp.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mysql = require('mysql2/promise');

async function migrate() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'fems_db',
  });

  await connection.query(`
    CREATE TABLE IF NOT EXISTS registration_otps (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) NOT NULL,
      otp_hash VARCHAR(255) NOT NULL,
      payload JSON NOT NULL,
      expires_at TIMESTAMP NOT NULL,
      attempts INT UNSIGNED NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_reg_otp_email (email),
      INDEX idx_reg_otp_expires (expires_at)
    ) ENGINE=InnoDB
  `);

  await connection.end();
  console.log('registration_otps table ready.');
}

migrate().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
