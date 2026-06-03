/**
 * Apply database schema to local MySQL (no Docker)
 * Usage: npm run db:setup
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function setup() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  };

  console.log('Connecting to MySQL...');
  const connection = await mysql.createConnection(config);

  const schemaPath = path.join(__dirname, '../database/schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');

  console.log('Applying schema...');
  await connection.query(schema);
  await connection.end();

  console.log('Database setup complete (fems_db).');
  console.log('Run: npm run seed');
}

setup().catch((err) => {
  console.error('DB setup failed:', err.message);
  console.error('Ensure MySQL is running and credentials in .env are correct.');
  process.exit(1);
});
