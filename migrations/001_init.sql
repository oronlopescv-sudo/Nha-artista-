-- NHA ARTISTA — esquema inicial
-- Dinheiro sempre em cêntimos (integer). Moeda: EUR.

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin','artist','fan')),
  name          TEXT NOT NULL,
  avatar_path   TEXT,
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),

  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_lower_uidx ON users (lower(btrim(email)));
CREATE INDEX users_role_idx ON users (role);

CREATE TABLE sessions (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

CREATE TABLE password_resets (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token      TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id    SERIAL PRIMARY KEY,
  name  TEXT NOT NULL,
  slug  TEXT NOT NULL UNIQUE
);

CREATE TABLE artists (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  artistic_name  TEXT NOT NULL,
  slug           TEXT NOT NULL UNIQUE,
  country        TEXT NOT NULL DEFAULT '',
  category_id    INTEGER REFERENCES categories(id),
  tagline        TEXT NOT NULL DEFAULT '',
  bio            TEXT NOT NULL DEFAULT '',
  photo_path     TEXT,
  cover_path     TEXT,
  social_links   JSONB NOT NULL DEFAULT '{}'::jsonb,
  featured       BOOLEAN NOT NULL DEFAULT FALSE,
  popularity     INTEGER NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','suspended')),
  rejection_note TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX artists_status_idx ON artists (status);

CREATE TABLE gallery (
  id         SERIAL PRIMARY KEY,
  artist_id  INTEGER NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
  image_path TEXT NOT NULL,
  caption    TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX gallery_artist_idx ON gallery (artist_id);

-- Músicas e vídeos. source: 'upload' (ficheiro) ou 'youtube' (link)
CREATE TABLE works (
  id           SERIAL PRIMARY KEY,
  artist_id    INTEGER NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
  kind         TEXT NOT NULL CHECK (kind IN ('music','video')),
  source       TEXT NOT NULL CHECK (source IN ('upload','youtube')),
  title        TEXT NOT NULL,
  storage_path TEXT,
  thumb_path   TEXT,
  duration_sec INTEGER,
  plays        INTEGER NOT NULL DEFAULT 0,
  status       TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','hidden')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX works_artist_idx ON works (artist_id, kind);

-- Experiências: video_call | custom_video | meeting | other
CREATE TABLE experiences (
  id        SERIAL PRIMARY KEY,
  artist_id INTEGER NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
  kind      TEXT NOT NULL CHECK (kind IN ('video_call','custom_video','meeting','other')),
  title     TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  duration_min INTEGER NOT NULL DEFAULT 15,
  price_cents  INTEGER NOT NULL CHECK (price_cents >= 0),
  booking_mode TEXT NOT NULL DEFAULT 'slot' CHECK (booking_mode IN ('slot','anytime')),
  max_km INTEGER,
  status  TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX experiences_artist_idx ON experiences (artist_id);

-- Franjas de disponibilidade (consumidas por reservas que usem slot)
CREATE TABLE availability (
  id         SERIAL PRIMARY KEY,
  artist_id  INTEGER NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
  starts_at  TIMESTAMPTZ NOT NULL,
  ends_at    TIMESTAMPTZ NOT NULL,
  booked_by  INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT availability_window_ok CHECK (ends_at > starts_at)
);
CREATE INDEX availability_artist_idx ON availability (artist_id, starts_at);

-- Estados: pending_payment → paid → confirmed → completed   | declined | cancelled | refunded
CREATE TABLE bookings (
  id             SERIAL PRIMARY KEY,
  reference      TEXT NOT NULL UNIQUE,
  experience_id  INTEGER NOT NULL REFERENCES experiences(id) ON DELETE RESTRICT,
  artist_id      INTEGER NOT NULL REFERENCES artists(id) ON DELETE RESTRICT,
  fan_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  fan_name       TEXT NOT NULL,
  fan_contact    TEXT NOT NULL DEFAULT '',
  brief          TEXT NOT NULL DEFAULT '',
  scheduled_at   TIMESTAMPTZ,
  price_cents    INTEGER NOT NULL,
  commission_cents INTEGER NOT NULL DEFAULT 0,
  payout_cents   INTEGER NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment','paid','confirmed','declined','completed','cancelled','refunded')),
  artist_note    TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX bookings_artist_idx ON bookings (artist_id, status);
CREATE INDEX bookings_fan_idx ON bookings (fan_id, status);
CREATE INDEX bookings_ref_idx ON bookings (reference);

CREATE TABLE payments (
  id          SERIAL PRIMARY KEY,
  booking_id  INTEGER NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  method      TEXT NOT NULL DEFAULT 'stripe' CHECK (method IN ('stripe','manual')),
  external_id TEXT,
  amount_cents INTEGER NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','refunded')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at     TIMESTAMPTZ
);
CREATE INDEX payments_booking_idx ON payments (booking_id);
CREATE UNIQUE INDEX payments_external_uidx ON payments (method, external_id) WHERE external_id IS NOT NULL;

-- Livro de movimentos: charge | commission | payout | refund
CREATE TABLE transactions (
  id         SERIAL PRIMARY KEY,
  booking_id INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
  artist_id  INTEGER REFERENCES artists(id) ON DELETE SET NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('charge','commission','payout','refund')),
  amount_cents INTEGER NOT NULL,
  note       TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX transactions_booking_idx ON transactions (booking_id);

-- Transferência do ganho para o artista (registada pelo admin)
CREATE TABLE payouts (
  id          SERIAL PRIMARY KEY,
  artist_id   INTEGER NOT NULL REFERENCES artists(id) ON DELETE RESTRICT,
  booking_id  INTEGER NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  amount_cents INTEGER NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid')),
  reference   TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at     TIMESTAMPTZ
);
CREATE INDEX payouts_artist_idx ON payouts (artist_id, status);

CREATE TABLE reviews (
  id         SERIAL PRIMARY KEY,
  booking_id INTEGER NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  artist_id  INTEGER NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
  fan_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT NOT NULL DEFAULT '',
  status     TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','hidden')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX reviews_artist_idx ON reviews (artist_id, status);

CREATE TABLE favorites (
  fan_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  artist_id INTEGER NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (fan_id, artist_id)
);

CREATE TABLE notifications (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL DEFAULT '',
  link       TEXT,
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE reports (
  id          SERIAL PRIMARY KEY,
  reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  kind        TEXT NOT NULL CHECK (kind IN ('artist','user','review','work')),
  target_id   INTEGER NOT NULL,
  reason      TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  resolution  TEXT,
  resolved_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Histórico de atividades (painel admin)
CREATE TABLE activity_log (
  id         SERIAL PRIMARY KEY,
  actor_id   INTEGER,
  actor_role TEXT NOT NULL DEFAULT 'system',
  action     TEXT NOT NULL,
  detail     TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX activity_log_created_idx ON activity_log (created_at DESC);

CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Categorias reais da cena lusófona/cabo-verdiana (conteúdos operacionais, não demo)
INSERT INTO categories (name, slug) VALUES
  ('Morna', 'morna'),
  ('Funaná', 'funana'),
  ('Batuke', 'batuke'),
  ('Kizomba', 'kizomba'),
  ('Kola', 'kola'),
  ('Zouk', 'zouk'),
  ('Pop', 'pop'),
  ('Hip Hop', 'hip-hop'),
  ('DJ / Eletrónica', 'dj'),
  ('Instrumentista', 'instrumentista'),
  ('Voz', 'voz'),
  ('Comédia', 'comedia');

INSERT INTO settings (key, value) VALUES
  ('commission_rate', '20'),
  ('hero_tagline', 'Descobre talentos e vive experiências exclusivas'),
  ('contact_email', ''),
  ('site_announcement', '');
