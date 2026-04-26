const db = require('better-sqlite3')('sports.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS sports (
    id     INTEGER PRIMARY KEY AUTOINCREMENT,
    name   TEXT NOT NULL UNIQUE,
    emoji  TEXT,
    status TEXT DEFAULT 'upcoming'
  );

  CREATE TABLE IF NOT EXISTS departments (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS teams (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    team_name     TEXT NOT NULL,
    captain       TEXT NOT NULL,
    roll_number   TEXT NOT NULL,
    dept_id       INTEGER REFERENCES departments(id),
    sport_id      INTEGER REFERENCES sports(id),
    team_size     INTEGER DEFAULT 1,
    email         TEXT NOT NULL,
    registered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(team_name, sport_id)
  );

  CREATE TABLE IF NOT EXISTS matches (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    sport_id   INTEGER REFERENCES sports(id),
    team_a_id  INTEGER REFERENCES teams(id),
    team_b_id  INTEGER REFERENCES teams(id),
    match_date DATE NOT NULL,
    match_time TIME NOT NULL,
    venue      TEXT NOT NULL,
    round      TEXT DEFAULT 'Group Stage',
    score_a    TEXT DEFAULT '',
    score_b    TEXT DEFAULT '',
    winner_id  INTEGER REFERENCES teams(id),
    status     TEXT DEFAULT 'scheduled',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS admins (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL
  );

  INSERT OR IGNORE INTO sports (name, emoji, status) VALUES
    ('Cricket',    '🏏', 'live'),
    ('Football',   '⚽', 'live'),
    ('Basketball', '🏀', 'upcoming'),
    ('Volleyball', '🏐', 'live'),
    ('Badminton',  '🏸', 'upcoming'),
    ('Chess',      '♟️', 'live');

  INSERT OR IGNORE INTO departments (name) VALUES
    ('Computer Science'),
    ('Mechanical'),
    ('Electronics'),
    ('Civil'),
    ('Chemical'),
    ('MBA');

  INSERT OR IGNORE INTO admins (username, password) VALUES
    ('admin', 'arena123');
`);

console.log('✅ All tables created!');
console.log('Sports   :', db.prepare('SELECT name FROM sports').all().map(s => s.name).join(', '));
console.log('Depts    :', db.prepare('SELECT name FROM departments').all().map(d => d.name).join(', '));
console.log('Tables ready — run: node server.js');