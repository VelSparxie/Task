const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();

const signToken = (user) =>
  jwt.sign(
    { id: user.id, nickname: user.nickname, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

router.post('/register', async (req, res) => {
  const { first_name, last_name, email, password, nickname, middle_name, birthdate, gender } = req.body;

  if (!first_name || !last_name || !email || !password || !nickname) {
    return res.status(400).json({ error: 'Заполните обязательные поля: first_name, last_name, email, password, nickname' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Пароль должен быть не короче 6 символов' });
  }

  try {
    const password_hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'SELECT * FROM fn_create_user($1, $2, $3, $4, $5, $6, $7, $8)',
      [first_name, last_name, email, password_hash, nickname, middle_name || null, birthdate || null, gender || null]
    );
    const user = result.rows[0];
    delete user.password_hash;

    const token = signToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Пользователь с таким email или nickname уже существует' });
    }
    res.status(400).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Укажите email и password' });
  }

  try {
    const result = await pool.query('SELECT * FROM op_users WHERE email = $1 AND is_active = TRUE', [email]);
    const user = result.rows[0];
    if (!user) return res.status(401).json({ error: 'Неверный email или пароль' });

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) return res.status(401).json({ error: 'Неверный email или пароль' });

    delete user.password_hash;
    const token = signToken(user);
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', auth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, first_name, middle_name, last_name, birthdate, gender, email, nickname, created_at FROM op_users WHERE id = $1',
      [req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
