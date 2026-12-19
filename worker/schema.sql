CREATE TABLE IF NOT EXISTS feedback (
  client  TEXT NOT NULL,
  product TEXT NOT NULL,
  card    TEXT NOT NULL,
  mark    TEXT NOT NULL CHECK (mark IN ('not', 'yes')),
  model   TEXT,
  ts      TEXT NOT NULL,
  PRIMARY KEY (client, product, card)
);
