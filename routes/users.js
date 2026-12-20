const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.first_name, u.last_name, u.nickname, u.created_at,
              (SELECT COUNT(*) FROM op_posts p WHERE p.author_id = u.id AND p.is_published)::int AS posts_count
       FROM op_users u
       WHERE u.id = $1 AND u.is_active = TRUE`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/me', auth, async (req, res) => {
  const { first_name, middle_name, last_name, nickname, birthdate, gender } = req.body;
  try {
    const result = await pool.query(
      `UPDATE op_users
       SET first_name  = COALESCE($1, first_name),
           middle_name = COALESCE($2, middle_name),
           last_name   = COALESCE($3, last_name),
           nickname    = COALESCE($4, nickname),
           birthdate   = COALESCE($5, birthdate),
           gender      = COALESCE($6, gender)
       WHERE id = $7
       RETURNING id, first_name, middle_name, last_name, nickname, birthdate, gender, email`,
      [first_name || null, middle_name || null, last_name || null, nickname || null, birthdate || null, gender || null, req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Этот nickname уже занят' });
    }
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
