DROP TABLE IF EXISTS op_reactions   CASCADE;
DROP TABLE IF EXISTS op_comments    CASCADE;
DROP TABLE IF EXISTS op_posts       CASCADE;
DROP TABLE IF EXISTS op_users       CASCADE;
DROP TABLE IF EXISTS ref_reactions  CASCADE;
DROP TABLE IF EXISTS ref_post_types CASCADE;

CREATE TABLE ref_post_types (
    id          SERIAL PRIMARY KEY,
    code        VARCHAR(30)  NOT NULL UNIQUE,
    name        VARCHAR(100) NOT NULL,
    description TEXT
);

CREATE TABLE ref_reactions (
    id   SERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(50) NOT NULL,
    icon VARCHAR(10)
);

CREATE TABLE op_users (
    id            SERIAL PRIMARY KEY,
    first_name    VARCHAR(100) NOT NULL,
    middle_name   VARCHAR(100),
    last_name     VARCHAR(100) NOT NULL,
    birthdate     DATE,
    gender        VARCHAR(10) CHECK (gender IN ('male','female','other')),
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nickname      VARCHAR(50)  NOT NULL UNIQUE,
    created_at    TIMESTAMP DEFAULT NOW(),
    is_active     BOOLEAN DEFAULT TRUE
);

CREATE TABLE op_posts (
    id           SERIAL PRIMARY KEY,
    author_id    INT NOT NULL REFERENCES op_users(id) ON DELETE CASCADE,
    post_type_id INT NOT NULL REFERENCES ref_post_types(id),
    title        VARCHAR(255) NOT NULL,
    content      TEXT NOT NULL,
    created_at   TIMESTAMP DEFAULT NOW(),
    updated_at   TIMESTAMP DEFAULT NOW(),
    is_published BOOLEAN DEFAULT TRUE
);

CREATE TABLE op_comments (
    id                SERIAL PRIMARY KEY,
    post_id           INT NOT NULL REFERENCES op_posts(id) ON DELETE CASCADE,
    author_id         INT NOT NULL REFERENCES op_users(id) ON DELETE CASCADE,
    parent_comment_id INT REFERENCES op_comments(id) ON DELETE CASCADE,
    content           TEXT NOT NULL,
    created_at        TIMESTAMP DEFAULT NOW(),
    updated_at        TIMESTAMP DEFAULT NOW()
);

CREATE TABLE op_reactions (
    id          SERIAL PRIMARY KEY,
    user_id     INT NOT NULL REFERENCES op_users(id) ON DELETE CASCADE,
    reaction_id INT NOT NULL REFERENCES ref_reactions(id),
    post_id     INT REFERENCES op_posts(id) ON DELETE CASCADE,
    comment_id  INT REFERENCES op_comments(id) ON DELETE CASCADE,
    created_at  TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_one_target CHECK (
        (post_id IS NOT NULL AND comment_id IS NULL) OR
        (post_id IS NULL     AND comment_id IS NOT NULL)
    )
);

CREATE UNIQUE INDEX uq_user_post_reaction
    ON op_reactions(user_id, post_id) WHERE post_id IS NOT NULL;
CREATE UNIQUE INDEX uq_user_comment_reaction
    ON op_reactions(user_id, comment_id) WHERE comment_id IS NOT NULL;

CREATE INDEX idx_posts_author   ON op_posts(author_id);
CREATE INDEX idx_comments_post  ON op_comments(post_id);
CREATE INDEX idx_reactions_post ON op_reactions(post_id);