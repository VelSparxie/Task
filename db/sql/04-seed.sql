INSERT INTO ref_post_types (code, name, description) VALUES
  ('discussion',   'Обсуждение', 'Обычная тема на форуме'),
  ('question',     'Вопрос',     'Вопрос к сообществу'),
  ('announcement', 'Объявление', 'Важное объявление')
ON CONFLICT (code) DO NOTHING;

INSERT INTO ref_reactions (code, name, icon) VALUES
  ('like',    'Нравится',    '👍'),
  ('dislike', 'Не нравится', '👎'),
  ('love',    'Любовь',      '❤️'),
  ('fire',    'Огонь',       '🔥')
ON CONFLICT (code) DO NOTHING;