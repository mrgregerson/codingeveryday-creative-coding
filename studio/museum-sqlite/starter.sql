-- Run once in a new SQLite database.
PRAGMA foreign_keys = ON;
CREATE TABLE exhibits (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);
CREATE TABLE votes (
  id INTEGER PRIMARY KEY,
  exhibit_id INTEGER NOT NULL REFERENCES exhibits(id)
);
INSERT INTO exhibits (id, name) VALUES
  (1, 'Fossils'), (2, 'Space'), (3, 'Robotics');
INSERT INTO votes (exhibit_id) VALUES (1), (2), (1);
