require('dotenv').config();
const express = require('express');
const mysql   = require('mysql2/promise');
const cors    = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// ── MySQL Pool ─────────────────────────────────────────
const pool = mysql.createPool({
  host    : process.env.DB_HOST     || 'localhost',
  port    : process.env.DB_PORT     || 3306,
  user    : process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'sports_system',
  waitForConnections: true,
  connectionLimit   : 10,
});

// ── Test Connection ────────────────────────────────────
pool.getConnection()
  .then(conn => { console.log('✅ MySQL connected Successfully!'); conn.release(); })
  .catch(err  => console.error('❌ MySQL failed:', err.message));

// ── asyncHandler ───────────────────────────────────────
const ah = fn => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// ── SPORTS ────────────────────────────────────────────
app.get('/api/sports', ah(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM sports');
  res.json(rows);
}));

// ── DEPARTMENTS ───────────────────────────────────────
app.get('/api/departments', ah(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM departments');
  res.json(rows);
}));

// ── TEAMS GET ─────────────────────────────────────────
app.get('/api/teams', ah(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT t.*,
           d.name  AS dept_name,
           s.name  AS sport_name,
           s.emoji AS emoji
    FROM   teams t
    JOIN   departments d ON t.dept_id  = d.id
    JOIN   sports      s ON t.sport_id = s.id
    ORDER  BY t.registered_at DESC
  `);
  res.json(rows);
}));

// ── TEAMS POST ────────────────────────────────────────
app.post('/api/teams', ah(async (req, res) => {
  console.log('📥 POST /api/teams:', req.body);
  const { team_name, captain, roll_number,
          dept_id, sport_id, team_size, email } = req.body;

  if (!team_name || !captain || !roll_number ||
      !dept_id   || !sport_id || !team_size  || !email) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const [r] = await pool.query(
    `INSERT INTO teams
       (team_name, captain, roll_number, dept_id, sport_id, team_size, email)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [team_name, captain, roll_number, dept_id, sport_id, team_size, email]
  );
  console.log('✅ Team saved ID:', r.insertId);
  res.json({ success: true, id: r.insertId });
}));

// ── TEAMS DELETE ──────────────────────────────────────
app.delete('/api/teams/:id', ah(async (req, res) => {
  await pool.query('DELETE FROM teams WHERE id = ?', [req.params.id]);
  res.json({ success: true });
}));

// ── MATCHES GET ───────────────────────────────────────
app.get('/api/matches', ah(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT m.*,
           s.name       AS sport_name,
           s.emoji      AS emoji,
           ta.team_name AS team_a_name,
           tb.team_name AS team_b_name,
           w.team_name  AS winner_name
    FROM   matches m
    JOIN   sports  s  ON m.sport_id  = s.id
    JOIN   teams   ta ON m.team_a_id = ta.id
    JOIN   teams   tb ON m.team_b_id = tb.id
    LEFT JOIN teams w ON m.winner_id = w.id
    ORDER  BY m.match_date ASC, m.match_time ASC
  `);
  res.json(rows);
}));

// ── MATCHES POST ──────────────────────────────────────
app.post('/api/matches', ah(async (req, res) => {
  console.log('📥 POST /api/matches:', req.body);
  const { sport_id, team_a_id, team_b_id,
          match_date, match_time, venue, round } = req.body;

  if (!sport_id  || !team_a_id || !team_b_id ||
      !match_date || !match_time || !venue    || !round) {
    console.log('❌ Missing:', req.body);
    return res.status(400).json({ error: 'Missing required fields', received: req.body });
  }

  const [r] = await pool.query(
    `INSERT INTO matches
       (sport_id, team_a_id, team_b_id, match_date, match_time, venue, round)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [sport_id, team_a_id, team_b_id, match_date, match_time, venue, round]
  );
  console.log('✅ Match saved ID:', r.insertId);
  res.json({ success: true, id: r.insertId });
}));

// ── MATCHES RESULT ────────────────────────────────────
app.patch('/api/matches/:id/result', ah(async (req, res) => {
  console.log('📥 PATCH result:', req.body);
  const { score_a, score_b, winner_id } = req.body;

  if (!score_a || !score_b || !winner_id) {
    return res.status(400).json({ error: 'Missing score or winner' });
  }

  await pool.query(
    `UPDATE matches
     SET    score_a = ?, score_b = ?, winner_id = ?, status = 'completed'
     WHERE  id = ?`,
    [score_a, score_b, winner_id, req.params.id]
  );
  console.log('✅ Result updated match ID:', req.params.id);
  res.json({ success: true });
}));

// ── MATCHES DELETE ────────────────────────────────────
app.delete('/api/matches/:id', ah(async (req, res) => {
  await pool.query('DELETE FROM matches WHERE id = ?', [req.params.id]);
  console.log('🗑️  Match deleted ID:', req.params.id);
  res.json({ success: true });
}));

// ── CHECK ─────────────────────────────────────────────
app.get('/api/check', ah(async (req, res) => {
  const [[t]] = await pool.query('SELECT COUNT(*) AS c FROM teams');
  const [[m]] = await pool.query('SELECT COUNT(*) AS c FROM matches');
  res.json({ status:'✅ ok', teams: t.c, matches: m.c });
}));

// ── GLOBAL ERROR HANDLER ──────────────────────────────
app.use((err, req, res, next) => {
  console.error('💥', req.method, req.url, '→', err.message);
  res.status(500).json({ error: err.message });
});

// ── START ─────────────────────────────────────────────
app.listen(3000, () => console.log('🚀 http://localhost:3000'));