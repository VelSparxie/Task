const fs   = require('fs/promises');
const path = require('path');
const pool = require('../pool');

async function runSqlFile(fileName) {
  const filePath = path.join(__dirname, '..', 'sql', fileName);
  console.log(`▶ Выполняю ${fileName}...`);

  let sql;
  try {
    sql = await fs.readFile(filePath, 'utf8');
  } catch (e) {
    throw new Error(`Не могу прочитать ${filePath}: ${e.message}`);
  }

  if (sql.charCodeAt(0) === 0xFEFF) {
    sql = sql.slice(1);
  }

  await pool.query(sql);
  console.log(`✅ ${fileName} — OK`);
}

module.exports = runSqlFile;