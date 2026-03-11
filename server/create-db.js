const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function run() {
  const env = {
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
  };

  try {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    // Connect without database to be able to create it
    const conn = await mysql.createConnection({ host: env.host, user: env.user, password: env.password, multipleStatements: true });
    console.log('Connected to MySQL, running schema...');
    await conn.query(sql);
    console.log('Schema executed successfully.');
    await conn.end();
    process.exit(0);
  } catch (err) {
    console.error('Failed to run schema:', err);
    process.exit(2);
  }
}

run();
