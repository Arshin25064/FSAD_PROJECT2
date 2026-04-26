// ─── CONFIG ───────────────────────────────────────────
const API = 'http://localhost:3000/api';

const SPORT_EMOJI = {
  Cricket:'🏏', Football:'⚽', Basketball:'🏀',
  Volleyball:'🏐', Badminton:'🏸', Chess:'♟️'
};
const SPORT_COLOR = {
  Cricket:'pill-cricket', Football:'pill-football',
  Basketball:'pill-basketball', Volleyball:'pill-volleyball',
  Badminton:'pill-badminton', Chess:'pill-chess'
};

// ─── NAVIGATION ───────────────────────────────────────
document.querySelectorAll('.sidebar-link').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    showPage(link.dataset.page);
  });
});

function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
  document.getElementById(`page-${id}`).classList.add('active');
  document.querySelector(`[data-page="${id}"]`)?.classList.add('active');
  window.scrollTo(0, 0);

  if (id === 'home')     loadDashboard();
  if (id === 'schedule') loadSchedule('all');
  if (id === 'register') { loadDropdowns(); loadRegisteredTeams(); }
  if (id === 'admin' && !document.getElementById('admin-dashboard').classList.contains('hidden')) {
    loadAdminData();
  }
}

// ─── DASHBOARD ────────────────────────────────────────
async function loadDashboard() {
  try {
    const [teams, matches] = await Promise.all([
      fetch(`${API}/teams`).then(r => r.json()),
      fetch(`${API}/matches`).then(r => r.json())
    ]);

    const completed = matches.filter(m => m.winner_name).length;

    // Stats
    document.getElementById('stats-row').innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total Teams</div>
        <div class="stat-value">${teams.length}</div>
        <div class="stat-sub">registered teams</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Matches Scheduled</div>
        <div class="stat-value">${matches.length}</div>
        <div class="stat-sub">${completed} completed</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Active Sports</div>
        <div class="stat-value">6</div>
        <div class="stat-sub">tournaments running</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Completed Matches</div>
        <div class="stat-value">${completed}</div>
        <div class="stat-sub">results updated</div>
      </div>
    `;

    // Tournaments
    renderTournaments(teams, matches);

    // Standings
    renderStandings(teams, matches);

    // Upcoming matches
    const upcoming = matches.filter(m => !m.winner_name).slice(0, 5);
    const todayEl  = document.getElementById('today-matches');
    todayEl.innerHTML = upcoming.length
      ? upcoming.map(m => matchCard(m)).join('')
      : `<p style="color:var(--gray-400);font-size:13px;padding:12px 0;">No upcoming matches scheduled.</p>`;

  } catch (err) {
    console.error('Dashboard error:', err);
    showToast('Could not connect to server');
  }
}

function renderTournaments(teams, matches) {
  const sports = ['Cricket','Football','Basketball','Volleyball','Badminton','Chess'];
  document.getElementById('tournament-list').innerHTML = sports.map(sport => {
    const sportTeams   = teams.filter(t => t.sport_name === sport).length;
    const sportMatches = matches.filter(m => m.sport_name === sport);
    const played       = sportMatches.filter(m => m.winner_name).length;
    const total        = sportMatches.length;
    const progress     = total > 0 ? Math.round((played / total) * 100) : 0;
    const status       = played > 0 ? 'live' : 'upcoming';
    return `
      <div class="tournament-card">
        <div class="tc-header">
          <div class="tc-name">
            <span class="tc-emoji">${SPORT_EMOJI[sport]}</span>${sport}
          </div>
          <span class="status-badge status-${status}">
            ${status === 'live' ? 'Live' : 'Upcoming'}
          </span>
        </div>
        <div class="tc-meta">
          <span>${sportTeams} teams</span>
          <span>${played}/${total} matches played</span>
        </div>
        <div class="progress-bar-wrap">
          <div class="progress-bar-fill" style="width:${progress}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

function renderStandings(teams, matches) {
  const winsMap = {};
  matches.forEach(m => {
    if (m.winner_name) {
      winsMap[m.winner_name] = (winsMap[m.winner_name] || 0) + 1;
    }
  });

  const ranked = teams
    .map(t => ({ ...t, wins: winsMap[t.team_name] || 0, pts: (winsMap[t.team_name] || 0) * 3 }))
    .sort((a, b) => b.pts - a.pts)
    .slice(0, 5);

  const rankClass = i => i === 0 ? 'g1' : i === 1 ? 'g2' : i === 2 ? 'g3' : '';

  document.getElementById('standings-table').innerHTML = `
    <div class="standings-wrap">
      <div class="standings-row header">
        <div>#</div><div>Team</div><div>W</div><div>Pts</div>
      </div>
      ${ranked.length
        ? ranked.map((t, i) => `
          <div class="standings-row ${i === 0 ? 'gold' : ''}">
            <div class="s-rank ${rankClass(i)}">${i + 1}</div>
            <div>
              <div class="s-team">${t.team_name}</div>
              <div class="s-sport-tag">${SPORT_EMOJI[t.sport_name] || ''} ${t.sport_name}</div>
            </div>
            <div class="s-num">${t.wins}</div>
            <div class="s-pts">${t.pts}</div>
          </div>
        `).join('')
        : `<div style="padding:16px;color:var(--gray-400);font-size:13px;">
             No teams registered yet.
           </div>`
      }
    </div>
  `;
}

// ─── SCHEDULE ─────────────────────────────────────────
async function loadSchedule(filter = 'all') {
  try {
    const matches  = await fetch(`${API}/matches`).then(r => r.json());
    const filtered = filter === 'all' ? matches : matches.filter(m => m.sport_name === filter);
    const el       = document.getElementById('schedule-grid');
    el.innerHTML   = filtered.length
      ? filtered.map(m => matchCard(m)).join('')
      : `<div style="text-align:center;padding:48px;color:var(--gray-400);font-size:14px;">
           No matches found.
         </div>`;
  } catch (err) {
    console.error('Schedule error:', err);
  }
}

document.querySelectorAll('.filter-pill').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadSchedule(btn.dataset.filter);
  });
});

function matchCard(m) {
  const sport  = m.sport_name  || '';
  const teamA  = m.team_a_name || '';
  const teamB  = m.team_b_name || '';
  const winner = m.winner_name || '';
  const date   = m.match_date  || '';
  const time   = m.match_time  || '';

  const roundClass = r => {
    if (r === 'Final')         return 'round-final-tag';
    if (r === 'Semi Final')    return 'round-semi-tag';
    if (r === 'Quarter Final') return 'round-quarter-tag';
    return '';
  };

  return `
    <div class="upcoming-card">
      <div class="uc-sport">${SPORT_EMOJI[sport] || '🏅'}</div>
      <div>
        <div class="uc-teams">
          <span class="uc-team">${teamA}</span>
          <span class="uc-vs">VS</span>
          <span class="uc-team">${teamB}</span>
        </div>
        <div class="uc-badges">
          <span class="round-tag ${roundClass(m.round)}">${m.round}</span>
          <span class="round-tag">${sport}</span>
          <span class="round-tag">📍 ${m.venue}</span>
        </div>
        ${winner ? `
          <div class="uc-score">
            ${m.score_a} <span style="color:var(--gray-300)">–</span> ${m.score_b}
          </div>
          <div class="uc-winner">✓ Winner: ${winner}</div>
        ` : ''}
      </div>
      <div class="uc-right">
        <div class="uc-date">${fmtDate(date)}</div>
        <div class="uc-time">${fmtTime(time)}</div>
      </div>
    </div>
  `;
}

// ─── REGISTER ─────────────────────────────────────────
async function loadDropdowns() {
  try {
    const [sports, depts] = await Promise.all([
      fetch(`${API}/sports`).then(r => r.json()),
      fetch(`${API}/departments`).then(r => r.json())
    ]);

    document.getElementById('reg-sport').innerHTML =
      '<option value="">Select sport</option>' +
      sports.map(s => `<option value="${s.id}">${SPORT_EMOJI[s.name] || ''} ${s.name}</option>`).join('');

    document.getElementById('reg-dept').innerHTML =
      '<option value="">Select department</option>' +
      depts.map(d => `<option value="${d.id}">${d.name}</option>`).join('');

    console.log('✅ Dropdowns loaded from DB');
  } catch (err) {
    console.error('Dropdown error:', err);
    showToast('Could not load dropdowns — is server running?');
  }
}

async function registerTeam() {
  const team_name   = v('reg-team-name');
  const captain     = v('reg-captain');
  const roll_number = v('reg-roll');
  const dept_id     = v('reg-dept');
  const sport_id    = v('reg-sport');
  const team_size   = v('reg-size');
  const email       = v('reg-email');

  // Validate all fields
  if (!team_name || !captain || !roll_number || !dept_id || !sport_id || !team_size || !email) {
    return showMsg('reg-msg', 'Please fill in all fields.', 'error');
  }

  try {
    const res = await fetch(`${API}/teams`, {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify({
        team_name,
        captain,
        roll_number,
        dept_id :  parseInt(dept_id),
        sport_id:  parseInt(sport_id),
        team_size: parseInt(team_size),
        email
      })
    });

    const data = await res.json();
    console.log('API response:', data);

    if (data.error) {
      return showMsg('reg-msg', data.error, 'error');
    }

    // Clear all form fields
    ['reg-team-name','reg-captain','reg-roll','reg-size','reg-email']
      .forEach(id => document.getElementById(id).value = '');
    document.getElementById('reg-dept').value  = '';
    document.getElementById('reg-sport').value = '';

    showMsg('reg-msg', `Team "${team_name}" registered successfully!`, 'success');
    showToast(`${team_name} saved to database ✅`);

    // Reload from DB — not from array
    loadRegisteredTeams();

  } catch (err) {
    console.error('Register error:', err);
    showMsg('reg-msg', 'Cannot connect to server. Is node server.js running?', 'error');
  }
}

async function loadRegisteredTeams() {
  try {
    const teams = await fetch(`${API}/teams`).then(r => r.json());
    const list  = document.getElementById('registered-list');
    const count = document.getElementById('reg-count');

    if (count) count.textContent = teams.length;

    if (!teams.length) {
      list.innerHTML = `<p style="color:var(--gray-400);font-size:13px;padding:8px 0;">
        No teams registered yet.
      </p>`;
      return;
    }

    list.innerHTML = teams.map(t => `
      <div class="reg-item">
        <div class="reg-item-icon">${SPORT_EMOJI[t.sport_name] || '🏅'}</div>
        <div>
          <div class="reg-item-name">${t.team_name}</div>
          <div class="reg-item-meta">${t.captain} · ${t.dept_name}</div>
        </div>
        <span class="sport-pill ${SPORT_COLOR[t.sport_name] || ''}">${t.sport_name}</span>
      </div>
    `).join('');

  } catch (err) {
    console.error('Load teams error:', err);
    document.getElementById('registered-list').innerHTML =
      `<p style="color:var(--gray-400);font-size:13px;">
         Could not load teams from server.
       </p>`;
  }
}

// ─── ADMIN ────────────────────────────────────────────
function adminLogin() {
  const user = v('admin-user');
  const pass = v('admin-pass');
  if (user === 'admin' && pass === 'arena123') {
    document.getElementById('admin-login').classList.add('hidden');
    document.getElementById('admin-dashboard').classList.remove('hidden');
    loadAdminData();
    showToast('Logged in as admin');
  } else {
    showToast('Invalid credentials. Try admin / arena123');
  }
}

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

async function loadAdminData() {
  await loadAdminTeamDropdowns();
  await loadAdminMatches();
  await loadResultsList();
  await loadAdminTeams();
  await populateMatchDropdown();
}

// Populate Team A / Team B dropdowns from DB
async function loadAdminTeamDropdowns() {
  try {
    const [sports, teams] = await Promise.all([
      fetch(`${API}/sports`).then(r => r.json()),
      fetch(`${API}/teams`).then(r => r.json())
    ]);

    // Sport dropdown
    const evSport = document.getElementById('ev-sport');
    if (evSport) {
      evSport.innerHTML = sports.map(s =>
        `<option value="${s.id}">${s.name}</option>`
      ).join('');
    }

    // Team A and Team B dropdowns
    const teamOptions =
      '<option value="">Select team</option>' +
      teams.map(t =>
        `<option value="${t.id}">${t.team_name} (${t.sport_name})</option>`
      ).join('');

    const teamA = document.getElementById('ev-team-a');
    const teamB = document.getElementById('ev-team-b');
    if (teamA) teamA.innerHTML = teamOptions;
    if (teamB) teamB.innerHTML = teamOptions;

  } catch (err) {
    console.error('Admin dropdown error:', err);
  }
}

async function addMatch() {
  const sport_id   = v('ev-sport');
  const team_a_id  = v('ev-team-a');
  const team_b_id  = v('ev-team-b');
  const match_date = v('ev-date');
  const match_time = v('ev-time');
  const venue      = v('ev-venue');
  const round      = v('ev-round');

  console.log('Adding match with:', { sport_id, team_a_id, team_b_id, match_date, match_time, venue, round });

  if (!team_a_id || !team_b_id || !match_date || !match_time || !venue) {
    return showMsg('ev-msg', 'Please fill in all match details.', 'error');
  }
  if (team_a_id === team_b_id) {
    return showMsg('ev-msg', 'Team A and Team B cannot be the same.', 'error');
  }

  try {
    const res = await fetch(`${API}/matches`, {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify({
        sport_id : parseInt(sport_id),
        team_a_id: parseInt(team_a_id),
        team_b_id: parseInt(team_b_id),
        match_date,
        match_time,
        venue,
        round
      })
    });

    console.log('Response status:', res.status);
    const data = await res.json();
    console.log('Response data:', data);

    if (data.error) return showMsg('ev-msg', data.error, 'error');

    ['ev-date','ev-time','ev-venue'].forEach(id => document.getElementById(id).value = '');
    showMsg('ev-msg', 'Match scheduled successfully!', 'success');
    showToast('Match saved to database ✅');
    loadAdminMatches();
    populateMatchDropdown();

  } catch (err) {
    // Show the REAL error message
    console.error('Exact error:', err.name, err.message);
    showMsg('ev-msg', `Error: ${err.message}`, 'error');
  }
}
async function loadAdminMatches() {
  try {
    const matches = await fetch(`${API}/matches`).then(r => r.json());
    const el = document.getElementById('admin-match-list');

    if (!matches.length) {
      el.innerHTML = `<p style="color:var(--gray-400);font-size:13px;padding:8px 0;">
        No matches scheduled yet.
      </p>`;
      return;
    }

    el.innerHTML = matches.map(m => `
      <div class="admin-row">
        <div class="admin-row-icon">${SPORT_EMOJI[m.sport_name] || '🏅'}</div>
        <div class="admin-row-info">
          <div class="admin-row-title">${m.team_a_name} vs ${m.team_b_name}</div>
          <div class="admin-row-meta">
            ${m.sport_name} · ${fmtDate(m.match_date)} ${fmtTime(m.match_time)}
            · ${m.venue} · ${m.round}
            ${m.winner_name ? ` · ✓ ${m.winner_name}` : ''}
          </div>
        </div>
        <button class="btn-danger" onclick="deleteMatch(${m.id})">Remove</button>
      </div>
    `).join('');

  } catch (err) {
    console.error('Load admin matches error:', err);
  }
}

async function deleteMatch(id) {
  try {
    await fetch(`${API}/matches/${id}`, { method: 'DELETE' });
    showToast('Match removed');
    loadAdminMatches();
    loadResultsList();
    populateMatchDropdown();
  } catch (err) {
    showToast('Could not delete match');
  }
}

async function populateMatchDropdown() {
  try {
    const matches = await fetch(`${API}/matches`).then(r => r.json());
    const pending = matches.filter(m => !m.winner_name);
    const sel     = document.getElementById('res-match');

    sel.innerHTML = pending.length
      ? pending.map(m =>
          `<option value="${m.id}">${m.team_a_name} vs ${m.team_b_name} (${m.sport_name})</option>`
        ).join('')
      : '<option value="">No pending matches</option>';

    // Auto-update winner dropdown
    updateWinnerOptions(matches);

    sel.onchange = () => updateWinnerOptions(matches);

  } catch (err) {
    console.error('Match dropdown error:', err);
  }
}

function updateWinnerOptions(matches) {
  const id  = parseInt(document.getElementById('res-match')?.value);
  const m   = matches.find(x => x.id === id);
  const sel = document.getElementById('res-winner');
  if (m && sel) {
    sel.innerHTML = `
      <option value="">Select winner</option>
      <option value="${m.team_a_id}">${m.team_a_name}</option>
      <option value="${m.team_b_id}">${m.team_b_name}</option>
      <option value="0">Draw</option>
    `;
  }
}

async function updateResult() {
  const match_id  = v('res-match');
  const score_a   = v('res-score-a');
  const score_b   = v('res-score-b');
  const winner_id = v('res-winner');

  if (!match_id || !score_a || !score_b || !winner_id) {
    return showMsg('res-msg', 'Please fill all result fields.', 'error');
  }

  try {
    const res = await fetch(`${API}/matches/${match_id}/result`, {
      method : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify({ score_a, score_b, winner_id })
    });

    const data = await res.json();
    if (data.error) return showMsg('res-msg', data.error, 'error');

    showMsg('res-msg', 'Result saved successfully!', 'success');
    showToast('Result saved to database ✅');

    loadAdminMatches();
    loadResultsList();
    populateMatchDropdown();

  } catch (err) {
    showMsg('res-msg', 'Could not connect to server.', 'error');
  }
}

async function loadResultsList() {
  try {
    const matches = await fetch(`${API}/matches`).then(r => r.json());
    const done    = matches.filter(m => m.winner_name);
    const el      = document.getElementById('results-list');

    if (!done.length) {
      el.innerHTML = `<p style="color:var(--gray-400);font-size:13px;padding:8px 0;">
        No results recorded yet.
      </p>`;
      return;
    }

    el.innerHTML = done.map(m => `
      <div class="result-card">
        <div class="result-teams">
          ${SPORT_EMOJI[m.sport_name] || ''} ${m.team_a_name} vs ${m.team_b_name}
          <span style="color:var(--gray-400);font-weight:400;font-size:12px;">· ${m.round}</span>
        </div>
        <div class="result-score">${m.score_a} <span>–</span> ${m.score_b}</div>
        <div class="result-winner">Winner: ${m.winner_name}</div>
      </div>
    `).join('');

  } catch (err) {
    console.error('Results error:', err);
  }
}

async function loadAdminTeams() {
  try {
    const teams = await fetch(`${API}/teams`).then(r => r.json());
    const el    = document.getElementById('admin-teams-list');

    if (!teams.length) {
      el.innerHTML = `<p style="color:var(--gray-400);font-size:13px;">
        No teams registered yet.
      </p>`;
      return;
    }

    el.innerHTML = teams.map(t => `
      <div class="team-admin-card">
        <div style="font-size:22px;">${SPORT_EMOJI[t.sport_name] || '🏅'}</div>
        <div style="flex:1;">
          <div style="font-size:13.5px;font-weight:600;color:var(--gray-800);">
            ${t.team_name}
          </div>
          <div style="font-size:12px;color:var(--gray-400);margin-top:2px;">
            ${t.captain} · ${t.roll_number} · ${t.dept_name} · ${t.team_size} players
          </div>
        </div>
        <span class="sport-pill ${SPORT_COLOR[t.sport_name] || ''}">${t.sport_name}</span>
      </div>
    `).join('');

  } catch (err) {
    console.error('Admin teams error:', err);
  }
}

// ─── HELPERS ──────────────────────────────────────────
function v(id) { return (document.getElementById(id)?.value || '').trim(); }

function showMsg(id, msg, type) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.className   = `form-msg ${type}`;
  setTimeout(() => { el.className = 'form-msg'; el.textContent = ''; }, 4000);
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

function fmtDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

function fmtTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':');
  const hr = parseInt(h);
  return `${hr % 12 || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
}

// ─── INIT — everything loads from MySQL, zero hardcoded arrays ───
loadDashboard();
loadDropdowns();
loadRegisteredTeams();
loadResultsList();