CREATE TABLE "user" (
    id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE,
    "emailVerified" boolean NOT NULL DEFAULT false, image text,
    "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX one_blog_owner ON "user" ((true));
CREATE TABLE account (
    id text PRIMARY KEY, "accountId" text NOT NULL, "providerId" text NOT NULL,
    "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE, password text,
    "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz,
    "refreshTokenExpiresAt" timestamptz, scope text, "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now(), UNIQUE ("providerId", "accountId")
);
CREATE TABLE session (
    id text PRIMARY KEY, token text NOT NULL UNIQUE, "expiresAt" timestamptz NOT NULL,
    "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(),
    "ipAddress" text, "userAgent" text, "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);
CREATE INDEX session_owner ON session ("userId");
CREATE TABLE verification (
    id text PRIMARY KEY, identifier text NOT NULL, value text NOT NULL, "expiresAt" timestamptz NOT NULL,
    "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE login_window (
    singleton boolean PRIMARY KEY CHECK (singleton), since timestamptz NOT NULL, attempts integer NOT NULL
);
CREATE TABLE post_writes (
    operation uuid PRIMARY KEY, signature text NOT NULL, result jsonb NOT NULL
);
CREATE TABLE post_media (
    id uuid PRIMARY KEY, object_key oid NOT NULL UNIQUE, mime text NOT NULL,
    byte_size integer NOT NULL CHECK (byte_size BETWEEN 1 AND 5242880),
    post_id bigint REFERENCES posts(id) ON DELETE CASCADE, draft_key uuid,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK ((post_id IS NULL) <> (draft_key IS NULL))
);
CREATE INDEX media_owner ON post_media(post_id);
CREATE INDEX media_draft ON post_media(draft_key) WHERE draft_key IS NOT NULL;
CREATE FUNCTION discard_post_object() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM lo_unlink(OLD.object_key);
    RETURN OLD;
END $$;
CREATE TRIGGER remove_post_object AFTER DELETE ON post_media
FOR EACH ROW EXECUTE FUNCTION discard_post_object();
