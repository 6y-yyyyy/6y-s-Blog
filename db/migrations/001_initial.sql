CREATE TABLE posts (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug text NOT NULL UNIQUE CHECK (slug <> '' AND slug !~ '[/?#[:space:]]'),
    title text NOT NULL CHECK (btrim(title) <> ''),
    content text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'private')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    published_at timestamptz,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE INDEX posts_public_chronology ON posts (published_at DESC, id DESC)
    WHERE status = 'published';
