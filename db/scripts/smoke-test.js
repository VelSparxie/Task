const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const pool = require('../pool');

async function main() {
  try {
    console.log('— Справочники —');
    const types     = await pool.query('SELECT * FROM ref_post_types ORDER BY id');
    const reactions = await pool.query('SELECT * FROM ref_reactions ORDER BY id');
    console.log('Типы постов:', types.rows);
    console.log('Реакции:',     reactions.rows);

    console.log('\n— Создание пользователя —');
    const email = `test_${Date.now()}@mail.ru`;
    const nick  = `user_${Date.now()}`;
    const { rows: [user] } = await pool.query(
      'SELECT * FROM fn_create_user($1,$2,$3,$4,$5,$6,$7,$8)',
      ['Илья', 'Аксарин', email, 'fake_hash', nick,
       'Николаевич', '2004-12-22', 'male']
    );
    console.log('Пользователь:', user);

    console.log('\n— Создание поста —');
    const { rows: [post] } = await pool.query(
      'SELECT * FROM fn_create_post($1,$2,$3,$4)',
      [user.id, types.rows[0].id, 'Привет, форум!', 'Первый пост']
    );
    console.log('Пост:', post);

    console.log('\n— Лента —');
    const feed = await pool.query('SELECT * FROM fn_get_posts_feed($1,$2)', [10, 0]);
    console.log(feed.rows);

    console.log('\n— Реакция на пост —');
    const r1 = await pool.query(
      'SELECT * FROM fn_toggle_reaction($1,$2,$3,$4)',
      [user.id, reactions.rows[0].id, post.id, null]
    );
    console.log('Поставил:', r1.rows[0]);

    console.log('\n— Повторно та же реакция (должна сняться) —');
    const r2 = await pool.query(
      'SELECT * FROM fn_toggle_reaction($1,$2,$3,$4)',
      [user.id, reactions.rows[0].id, post.id, null]
    );
    console.log('Снял:', r2.rows[0]);

    console.log('\n— Комментарий —');
    await pool.query(
      'INSERT INTO op_comments (post_id, author_id, content) VALUES ($1,$2,$3)',
      [post.id, user.id, 'Первый комментарий']
    );
    const comments = await pool.query(
      'SELECT * FROM fn_get_post_comments($1)', [post.id]
    );
    console.log(comments.rows);

    console.log('\n✅ SMOKE TEST PASSED');
  } catch (e) {
    console.error('❌ SMOKE TEST FAILED:', e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();