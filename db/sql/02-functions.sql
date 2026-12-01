CREATE OR REPLACE FUNCTION fn_create_user(
    p_first_name    VARCHAR,
    p_last_name     VARCHAR,
    p_email         VARCHAR,
    p_password_hash VARCHAR,
    p_nickname      VARCHAR,
    p_middle_name   VARCHAR DEFAULT NULL,
    p_birthdate     DATE    DEFAULT NULL,
    p_gender        VARCHAR DEFAULT NULL
) RETURNS op_users AS $$
DECLARE v_user op_users;
BEGIN
    INSERT INTO op_users
        (first_name, middle_name, last_name, birthdate, gender,
         email, password_hash, nickname)
    VALUES
        (p_first_name, p_middle_name, p_last_name, p_birthdate, p_gender,
         p_email, p_password_hash, p_nickname)
    RETURNING * INTO v_user;
    RETURN v_user;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_create_post(
    p_author_id    INT,
    p_post_type_id INT,
    p_title        VARCHAR,
    p_content      TEXT
) RETURNS op_posts AS $$
DECLARE v_post op_posts;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM op_users WHERE id = p_author_id AND is_active) THEN
        RAISE EXCEPTION 'User % not found or inactive', p_author_id;
    END IF;
    INSERT INTO op_posts (author_id, post_type_id, title, content)
    VALUES (p_author_id, p_post_type_id, p_title, p_content)
    RETURNING * INTO v_post;
    RETURN v_post;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_get_posts_feed(
    p_limit  INT DEFAULT 20,
    p_offset INT DEFAULT 0
) RETURNS TABLE (
    post_id         INT,
    title           VARCHAR,
    content         TEXT,
    post_type       VARCHAR,
    author_id       INT,
    author_nickname VARCHAR,
    created_at      TIMESTAMP,
    comments_count  BIGINT,
    reactions_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT p.id, p.title, p.content, pt.name, u.id, u.nickname, p.created_at,
           (SELECT COUNT(*) FROM op_comments  c WHERE c.post_id = p.id),
           (SELECT COUNT(*) FROM op_reactions r WHERE r.post_id = p.id)
    FROM op_posts p
    JOIN ref_post_types pt ON pt.id = p.post_type_id
    JOIN op_users u        ON u.id  = p.author_id
    WHERE p.is_published
    ORDER BY p.created_at DESC
    LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_get_post_comments(p_post_id INT)
RETURNS TABLE (
    comment_id        INT,
    content           TEXT,
    author_id         INT,
    author_nickname   VARCHAR,
    parent_comment_id INT,
    created_at        TIMESTAMP,
    reactions_count   BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT c.id, c.content, u.id, u.nickname, c.parent_comment_id, c.created_at,
           (SELECT COUNT(*) FROM op_reactions r WHERE r.comment_id = c.id)
    FROM op_comments c
    JOIN op_users u ON u.id = c.author_id
    WHERE c.post_id = p_post_id
    ORDER BY c.created_at;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_toggle_reaction(
    p_user_id     INT,
    p_reaction_id INT,
    p_post_id     INT DEFAULT NULL,
    p_comment_id  INT DEFAULT NULL
) RETURNS op_reactions AS $$
DECLARE
    v_existing op_reactions;
    v_new      op_reactions;
BEGIN
    IF (p_post_id IS NULL) = (p_comment_id IS NULL) THEN
        RAISE EXCEPTION 'Exactly one of post_id/comment_id must be set';
    END IF;

    SELECT * INTO v_existing FROM op_reactions
    WHERE user_id = p_user_id
      AND ((post_id = p_post_id) OR (comment_id = p_comment_id));

    IF FOUND THEN
        IF v_existing.reaction_id = p_reaction_id THEN
            DELETE FROM op_reactions WHERE id = v_existing.id;
            RETURN NULL;
        ELSE
            UPDATE op_reactions
               SET reaction_id = p_reaction_id, created_at = NOW()
             WHERE id = v_existing.id
             RETURNING * INTO v_new;
            RETURN v_new;
        END IF;
    END IF;

    INSERT INTO op_reactions (user_id, reaction_id, post_id, comment_id)
    VALUES (p_user_id, p_reaction_id, p_post_id, p_comment_id)
    RETURNING * INTO v_new;
    RETURN v_new;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_delete_post(p_post_id INT, p_user_id INT)
RETURNS BOOLEAN AS $$
DECLARE v_author INT;
BEGIN
    SELECT author_id INTO v_author FROM op_posts WHERE id = p_post_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Post % not found', p_post_id; END IF;
    IF v_author <> p_user_id THEN RAISE EXCEPTION 'Only author can delete'; END IF;
    DELETE FROM op_posts WHERE id = p_post_id;
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;