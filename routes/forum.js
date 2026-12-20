const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/refs', async (req, res) => {
  try {
    const [postTypes, reactions] = await Promise.all([
      pool.query('SELECT * FROM ref_post_types ORDER BY id'),
      pool.query('SELECT * FROM ref_reactions ORDER BY id'),
    ]);
    res.json({ postTypes: postTypes.rows, reactions: reactions.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/posts', async (req, res) => {
  const limit = Number(req.query.limit) || 20;
  const offset = Number(req.query.offset) || 0;
  try {
    const result = await pool.query('SELECT * FROM fn_get_posts_feed($1, $2)', [limit, offset]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/posts/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM vw_posts_full WHERE id = $1', [req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Пост не найден' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/posts', auth, async (req, res) => {
  const { post_type_id, title, content } = req.body;
  try {
    const result = await pool.query(
      'SELECT * FROM fn_create_post($1, $2, $3, $4)',
      [req.user.id, post_type_id, title, content]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/posts/:id', auth, async (req, res) => {
  try {
    await pool.query('SELECT fn_delete_post($1, $2)', [req.params.id, req.user.id]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/posts/:id/comments', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM fn_get_post_comments($1)', [req.params.id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/posts/:id/comments', auth, async (req, res) => {
  const { content, parent_comment_id } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO op_comments (post_id, author_id, parent_comment_id, content)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [req.params.id, req.user.id, parent_comment_id || null, content]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/reactions', auth, async (req, res) => {
  const { reaction_id, post_id, comment_id } = req.body;
  try {
    const result = await pool.query(
      'SELECT * FROM fn_toggle_reaction($1, $2, $3, $4)',
      [req.user.id, reaction_id, post_id || null, comment_id || null]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// TODO для 2-го бэкендера:
// 1. PATCH /api/posts/:id (редактирование своего поста)
// 2. DELETE /api/comments/:id (удаление своего комментария)
// 3. Фильтрация по post_type и поиск по title/content в GET /api/posts

module.exports = router;
