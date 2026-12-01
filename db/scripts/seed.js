const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const pool = require('../pool');
const runSqlFile = require('../utils/runSqlFile');

async function seed() {
  try {
    await runSqlFile('04-seed.sql');
    console.log('🎉 Справочники заполнены');
  } catch (e) {
    console.error('❌ Ошибка сидинга:', e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seed();