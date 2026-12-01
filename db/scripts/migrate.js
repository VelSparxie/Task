const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const pool = require('../pool');
const runSqlFile = require('../utils/runSqlFile');

async function migrate() {
  try {
    await runSqlFile('01-schema.sql');
    await runSqlFile('02-functions.sql');
    await runSqlFile('03-views.sql');
    console.log('🎉 Миграции применены');
  } catch (e) {
    console.error('❌ Ошибка миграции:', e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

migrate();