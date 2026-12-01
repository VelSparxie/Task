CREATE OR REPLACE VIEW vw_posts_full AS
SELECT p.id, p.title, p.content, p.created_at,
       u.nickname AS author,
       pt.code    AS type_code,
       pt.name    AS type_name
FROM op_posts p
JOIN op_users u        ON u.id  = p.author_id
JOIN ref_post_types pt ON pt.id = p.post_type_id
WHERE p.is_published;