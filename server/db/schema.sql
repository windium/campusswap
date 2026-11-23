-- CampusSwap database schema (PostgreSQL 16)
-- Run with: npm run db:init

CREATE TABLE IF NOT EXISTS users (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  department    text NOT NULL CHECK (char_length(department) BETWEEN 2 AND 80),
  phone         text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS listings (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  seller_id   integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 100),
  description text NOT NULL CHECK (char_length(description) BETWEEN 10 AND 2000),
  price       integer NOT NULL CHECK (price BETWEEN 0 AND 100000),
  category    text NOT NULL CHECK (category IN (
                'Books & Notes', 'Electronics', 'Furniture', 'Clothing & Lab Wear',
                'Dorm & Kitchen', 'Sports & Hobby', 'Other')),
  condition   text NOT NULL CHECK (condition IN ('New', 'Like new', 'Good', 'Fair')),
  location    text NOT NULL CHECK (char_length(location) BETWEEN 2 AND 100),
  status      text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'reserved', 'sold')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Full-text search on title and description ('simple' works for Turkish and English words).
CREATE INDEX IF NOT EXISTS listings_search_idx
  ON listings USING GIN (to_tsvector('simple', title || ' ' || description));
CREATE INDEX IF NOT EXISTS listings_status_created_idx ON listings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS listings_seller_idx ON listings (seller_id);

CREATE TABLE IF NOT EXISTS listing_photos (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  listing_id  integer NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  storage_key text NOT NULL UNIQUE,
  position    integer NOT NULL CHECK (position BETWEEN 1 AND 4),
  UNIQUE (listing_id, position)
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id    integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id integer NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);

CREATE TABLE IF NOT EXISTS conversations (
  id                  integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  listing_id          integer NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_id            integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id           integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  buyer_last_read_at  timestamptz NOT NULL DEFAULT now(),
  seller_last_read_at timestamptz NOT NULL DEFAULT now(),
  last_message_at     timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (listing_id, buyer_id),
  CHECK (buyer_id <> seller_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  conversation_id integer NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body            text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS messages_conversation_idx ON messages (conversation_id, created_at);
