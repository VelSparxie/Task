const { Client } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

async function main() {
  const client = new Client({
    host:     process.env.DB_HOST     || 'localhost',
    port:     Number(process.env.DB_PORT) || 5432,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: 'postgres',
  });

  console.log('▶ Подключаюсь к postgres...');
  await client.connect();
  console.log('✅ Подключился');

  const dbName = process.env.DB_NAME;
  const { rows } = await client.query(
    'SELECT 1 FROM pg_database WHERE datname = $1', [dbName]
  );

  if (rows.length > 0) {
    console.log(`ℹ️ База "${dbName}" уже существует`);
  } else {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(dbName)) {
      throw new Error(`Недопустимое имя БД: ${dbName}`);
    }
    await client.query(`CREATE DATABASE "${dbName}"`);
    console.log(`✅ База "${dbName}" создана`);
  }

  await client.end();
}

main().catch((e) => {
  console.error('❌ Ошибка:', e.message);
  process.exit(1);
});