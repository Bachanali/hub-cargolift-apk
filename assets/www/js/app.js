const STORE_PREFIX = 'cargo_lift_';
const K_TOKEN = STORE_PREFIX + 'token';
const K_USER = STORE_PREFIX + 'user';
const K_ALERT = STORE_PREFIX + 'alert_sig';

(function migrateStore() {
  try {
    const pairs = [['cl_token', K_TOKEN], ['cl_user', K_USER], ['cl_alert_sig', K_ALERT]];
    for (const [oldKey, newKey] of pairs) {
      const v = localStorage.getItem(oldKey);
      if (v !== null) {
        if (localStorage.getItem(newKey) === null) localStorage.setItem(newKey, v);
        localStorage.removeItem(oldKey);
      }
    }
    try {
      const sv = sessionStorage.getItem('cl_alert_sig');
      if (sv !== null) { sessionStorage.setItem(K_ALERT, sv); sessionStorage.removeItem('cl_alert_sig'); }
    } catch (e) { }
  } catch (e) { }
})();

let token = localStorage.getItem(K_TOKEN);
let user = JSON.parse(localStorage.getItem(K_USER) || 'null');

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toast(msg, type = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  $('#toastRoot').appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

function logout() {
  localStorage.removeItem(K_TOKEN);
  localStorage.removeItem(K_USER);
  try { sessionStorage.removeItem(K_ALERT); } catch (e) { }
  location.href = 'login.html';
}

if (!token || !user) location.href = 'login.html';

async function api(url, opts = {}) {
  const headers = Object.assign({ Authorization: 'Bearer ' + token }, opts.headers || {});
  if (opts.body && typeof opts.body === 'object') {
    headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(opts.body);
  }
  const res = await fetch(url, Object.assign({}, opts, { headers }));
  if (res.status === 401) { logout(); throw new Error('Session expired'); }
  if (!res.ok) {
    let msg = 'Request failed';
    try { msg = (await res.json()).error || msg; } catch { }
    throw new Error(msg);
  }
  return res.json();
}

function fmtDate(d) {
  if (!d) return '';
  const [y, m, day] = d.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${parseInt(day, 10)} ${months[parseInt(m, 10) - 1]} ${y}`;
}

const VIEWS = [
  { id: 'dashboard', label: 'Dashboard', roles: ['admin', 'manager', 'operator', 'viewer'] },
  { id: 'checklist', label: 'Checklist Entry', roles: ['admin', 'manager', 'operator', 'viewer'] },
  { id: 'reports', label: 'Reports', roles: ['admin', 'manager', 'operator', 'viewer'] },
  { id: 'templates', label: 'Templates', roles: ['admin'] },
  { id: 'lifts', label: 'Lift Management', roles: ['admin'] },
  { id: 'users', label: 'User Management', roles: ['admin'] },
  { id: 'settings', label: 'Settings', roles: ['admin'] }
];

const VIEW_SHORT = { dashboard: 'Dash', checklist: 'Chk', reports: 'Rep', templates: 'Tpl', lifts: 'Lifts', users: 'Users', settings: 'Set' };

function allowedViews() {
  if (user && Array.isArray(user.views) && user.views.length) return user.views;
  if (!user) return [];
  if (user.role === 'admin') return VIEWS.map(v => v.id);
  return VIEWS.filter(v => v.roles.includes(user.role)).map(v => v.id);
}

function roleDefaultViews(role) {
  if (role === 'admin') return VIEWS.map(v => v.id);
  return VIEWS.filter(v => v.roles.includes(role)).map(v => v.id);
}

const NAV_ICONS = {
  dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  checklist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 14l2 2 4-4"/></svg>',
  reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  templates: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  lifts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
};

const NAV_FOOT_ICONS = {
  btnChangePass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  btnLogout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>'
};

const SB_COLLAPSED_KEY = STORE_PREFIX + 'sb_collapsed';

// Sidebar starts hidden on every page; the arrow button opens it.
function applySidebarState() {
  const collapsed = document.body.classList.contains('sb-collapsed');
  const t = $('#sbToggle');
  if (t) {
    t.setAttribute('aria-expanded', String(!collapsed));
    t.title = collapsed ? 'Open sidebar' : 'Close sidebar';
    t.setAttribute('aria-label', collapsed ? 'Open navigation menu' : 'Close navigation menu');
  }
  const ov = $('#sbOverlay');
  if (ov) ov.classList.toggle('is-open', !collapsed);
}

function setSidebarCollapsed(collapsed) {
  document.body.classList.toggle('sb-collapsed', collapsed);
  try { localStorage.setItem(SB_COLLAPSED_KEY, collapsed ? '1' : '0'); } catch (e) { }
  applySidebarState();
}

function toggleSidebar() {
  setSidebarCollapsed(!document.body.classList.contains('sb-collapsed'));
}

// Opening the app or changing page always starts with the sidebar hidden.
function hideSidebarForNavigation() {
  setSidebarCollapsed(true);
}

function renderNav() {
  const nav = $('#nav');
  nav.innerHTML = '';
  for (const v of VIEWS) {
    if (!allowedViews().includes(v.id)) continue;
    const b = document.createElement('button');
    b.className = 'nav-item';
    b.title = v.label;
    b.innerHTML = `<span class="nav-ico">${NAV_ICONS[v.id] || ''}</span><span class="nav-label">${esc(v.label)}</span>`;
    b.dataset.view = v.id;
    b.addEventListener('click', () => go(v.id));
    nav.appendChild(b);
  }
}

function go(view) {
  location.hash = view;
}

const ROUTES = {
  dashboard: renderDashboard,
  checklist: renderChecklist,
  reports: renderReports,
  templates: renderTemplates,
  lifts: renderLifts,
  users: renderUsers,
  settings: renderSettings
};

async function route() {
  hideSidebarForNavigation();
  const view = (location.hash || '#dashboard').slice(1);
  const def = VIEWS.find(v => v.id === view) || VIEWS[0];
  const allowed = allowedViews();
  if (!allowed.includes(def.id)) {
    const fallback = VIEWS.find(v => allowed.includes(v.id));
    if (fallback) { go(fallback.id); return; }
    $('#pageTitle').textContent = 'No Access';
    $('#content').innerHTML = '<div class="panel">Aapko koi section access nahi diya gaya hai. Admin se rabta karein.</div>';
    return;
  }
  $('#pageTitle').textContent = def.label;
  $$('#nav .nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === def.id));
  const el = $('#content');
  el.innerHTML = '<div class="panel">Loading...</div>';
  try {
    await ROUTES[def.id](el);
  } catch (e) {
    el.innerHTML = `<div class="panel error">${esc(e.message)}</div>`;
  }
}

window.addEventListener('hashchange', route);

function modal(html) {
  const root = $('#modalRoot');
  root.innerHTML = `<div class="modal-mask"><div class="modal">${html}</div></div>`;
  $('.modal-mask').addEventListener('click', (e) => { if (e.target === e.currentTarget) root.innerHTML = ''; });
}

function closeModal() { $('#modalRoot').innerHTML = ''; }

function sessGet(k) { try { return (typeof sessionStorage !== 'undefined') ? sessionStorage.getItem(k) : null; } catch (e) { return null; } }
function sessSet(k, v) { try { if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(k, v); } catch (e) { } }

function alertSignature(alerts) {
  return alerts.map(a => a.date + ':' + a.lifts.join(',')).join('|');
}

function pendingAlertRows(alerts) {
  return alerts.map(a => `
    <div class="alert-item ${a.status}">
      <span class="badge ${a.status === 'overdue' ? 'off' : 'warn'}">${a.status === 'overdue' ? a.days + ' din late' : 'due soon'}</span>
      <div class="alert-when"><b>${esc(a.label)}</b><span>${a.lifts.length} lift pending</span></div>
      <div class="alert-lifts">${a.lifts.map(l => `<span>${esc(l)}</span>`).join('')}</div>
    </div>`).join('');
}

function openPendingAlerts(alerts, force) {
  if (!alerts || !alerts.length) return;
  const sig = alertSignature(alerts);
if (!force && sessGet(K_ALERT) === sig) return;
sessSet(K_ALERT, sig);
  modal(`
    <h3>Data Entry Pending</h3>
    <div class="alert-note">Is mahine ke in Mondays ka checklist data abhi tak bhara nahi gaya:</div>
    <div class="alert-list">${pendingAlertRows(alerts)}</div>
    <div class="modal-actions">
      <button class="btn ghost" onclick="closeModal()">Baad me</button>
      <button class="btn" id="alertGo">Checklist Kholo</button>
    </div>
  `);
  const goBtn = $('#alertGo');
  if (goBtn) goBtn.addEventListener('click', () => { closeModal(); go('checklist'); });
}

async function changePasswordFlow() {
  modal(`
    <h3>Change Password</h3>
    <label>Current password</label><input type="password" id="mpOld">
    <label>New password</label><input type="password" id="mpNew">
    <label>Confirm new password</label><input type="password" id="mpNew2">
    <div class="error" id="mpErr"></div>
    <div class="modal-actions">
      <button class="btn ghost" onclick="closeModal()">Cancel</button>
      <button class="btn" id="mpSave">Save</button>
    </div>
  `);
  $('#mpSave').addEventListener('click', async () => {
    const err = $('#mpErr');
    if ($('#mpNew').value !== $('#mpNew2').value) { err.textContent = 'New passwords do not match'; return; }
    try {
      await api('/api/auth/change-password', { method: 'POST', body: { oldPassword: $('#mpOld').value, newPassword: $('#mpNew').value } });
      closeModal();
      toast('Password changed');
    } catch (e) { err.textContent = e.message; }
  });
}

let dashResizeObs = null;

function dbRing(pct, size = 92) {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, Number(pct) || 0));
  const dash = (c * p) / 100;
  return `<svg class="db-ring-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${p}% complete">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.26)" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#ffffff" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${dash.toFixed(1)} ${(c - dash).toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="50%" text-anchor="middle" dy="0.36em" font-size="${Math.round(size * 0.24)}" font-weight="800" fill="#ffffff">${p}%</text>
  </svg>`;
}

function dbHead(icon, title, sub, chip, chipCls) {
  return `<div class="db-ph">
    <div class="db-ph-ico">${ico(icon)}</div>
    <div class="db-ph-txt"><b>${title}</b><span>${sub}</span></div>
    ${chip ? `<span class="db-ph-chip ${chipCls || ''}">${chip}</span>` : ''}
  </div>`;
}

async function renderDashboard(el, sel) {
  const base = '/api/dashboard';
  const qs2 = (sel && sel.month) ? '?month=' + sel.month : '';
  const d = await api(base + qs2);

  const years = (d.years && d.years.length) ? d.years : [...new Set(d.per_month.map(p => p.month.slice(0, 4)))].sort((a, b) => b - a);
  const selYear = d.month.slice(0, 4);
  const selMonth = d.month.slice(5, 7);
  const mondays = (d.week_days || []).length;
  const weekNow = (d.week_days || []).find(w => w.is_this_week);
  const allIssues = d.issues || [];

  const openIssues = allIssues.slice(0, 5);
  const issuesList = openIssues.length ? openIssues.map(r => `
      <div class="recent-item db-issue">
        <div class="avatar" style="background:#fbe3e0;color:#b3261e">${esc(r.checkpoint.slice(0, 2).toUpperCase())}</div>
        <div class="who"><b>${esc(r.lift)} &middot; ${esc(r.checkpoint)}</b><span>${esc(fmtDate(r.entry_date))}</span></div>
        <div><span class="badge off">${esc(r.value)}</span></div>
      </div>`).join('') : '<div class="chart-empty">Koi open issue nahi hai.</div>';

  const summaryRows = `
    <div class="stat-row"><span class="stat-lbl">Sheets done</span><div class="track"><div class="fill" style="width:${Math.min(100, Math.round(d.expected_sheets ? d.month_sheets / d.expected_sheets * 100 : 0))}%"></div></div><span class="stat-val">${d.month_sheets}/${d.expected_sheets}</span></div>
    <div class="stat-row"><span class="stat-lbl">Pending</span><div class="track"><div class="fill orange" style="width:${Math.min(100, Math.round(d.expected_sheets ? d.pending_sheets / d.expected_sheets * 100 : 0))}%"></div></div><span class="stat-val">${d.pending_sheets}</span></div>
    <div class="stat-row"><span class="stat-lbl">Errors (Not OK)</span><div class="track"><div class="fill red" style="width:${Math.min(100, d.errors ? 30 + Math.min(70, d.errors) : 0)}%"></div></div><span class="stat-val">${d.errors}</span></div>
    <div class="stat-row"><span class="stat-lbl">Completion</span><div class="track"><div class="fill green" style="width:${Math.min(100, d.completion_pct)}%"></div></div><span class="stat-val">${d.completion_pct}%</span></div>`;

  const perLift = d.per_lift || [];
  const wCols = d.week_days || [];
  const weekTotals = wCols.map(w => perLift.reduce((s, l) => s + (l.days[w.date] || 0), 0));
  const cellFor = (l, w) => {
    const n = l.days[w.date] || 0;
    const cls = 'lw-cell' + (w.is_this_week ? ' wk-now' : '');
    const inner = n ? '<span class="lw-badge">' + n + '</span>' : '<span class="lw-none">&ndash;</span>';
    return '<td class="' + cls + '">' + inner + '</td>';
  };
  const liftWeekRows = perLift.length ? perLift.map(l =>
    '<tr><td class="lw-name">' + esc(l.lift) + '</td>'
    + wCols.map(w => cellFor(l, w)).join('')
    + '<td class="lw-total">' + l.week_entries + '</td></tr>'
  ).join('') : '<tr><td colspan="' + (wCols.length + 2) + '" class="chart-empty">Koi lift nahi hai.</td></tr>';
  const liftWeekHead = wCols.map(w =>
    '<th class="' + (w.is_this_week ? 'wk-now' : '') + '">' + esc(w.label) + (w.is_this_week ? ' &middot; now' : '') + '</th>'
  ).join('');
  const liftWeekTable =
    '<table class="lwlift"><thead><tr><th class="lw-name">Lift</th>'
    + liftWeekHead + '<th class="tot">Week</th></tr></thead><tbody>' + liftWeekRows + '</tbody>'
    + '<tfoot><tr><td class="lw-name">Total</td>'
    + weekTotals.map(n => '<td>' + n + '</td>').join('')
    + '<td class="lw-total">' + d.week_entries + '</td></tr></tfoot></table>';
  const liftMonthRows = perLift.length ? perLift.map(l => {
    const cls = 'fill ' + (l.completion_pct >= 100 ? 'green' : (l.errors ? 'red' : ''));
    const err = l.errors ? ' &middot; <b class="err">' + l.errors + ' err</b>' : '';
    return '<div class="lfit-row"><span class="lfit-name">' + esc(l.lift) + '</span>'
      + '<div class="track"><div class="' + cls + '" style="width:' + Math.min(100, l.completion_pct) + '%"></div></div>'
      + '<span class="lfit-val">' + l.month_sheets + '/' + wCols.length + '</span>'
      + '<span class="lfit-meta">' + l.month_entries + ' ent' + err + '</span></div>';
  }).join('') : '<div class="chart-empty">Koi lift nahi hai.</div>';

  const alerts = d.alerts || [];
  const alertCard = alerts.length ? `
    <div class="panel alert-card">
      <div class="alert-ico">${ico('alert')}</div>
      <div class="alert-main">
        <b>${alerts.length} Monday${alerts.length > 1 ? 's' : ''} ka data entry pending hai</b>
        <div class="alert-chips">${alerts.map(a => `<span class="alert-chip ${a.status}">${esc(a.label)} &middot; ${a.status === 'overdue' ? a.days + ' din late' : 'due soon'} &middot; ${a.lifts.length} lift</span>`).join('')}</div>
      </div>
      <button class="btn" id="alertBtn">View</button>
    </div>` : '';

  el.innerHTML = `
    <div class="panel rp-toolbar db-toolbar">
      <div class="rp-head">
        <div class="rp-head-ico">${ico('grid')}</div>
        <div class="rp-head-txt">
          <div class="rp-title">Operations Dashboard</div>
          <div class="rp-sub">${esc(d.month_label)} &middot; ${mondays} Monday${mondays === 1 ? '' : 's'} &middot; ${d.total_lifts} active lift${d.total_lifts === 1 ? '' : 's'}</div>
        </div>
        <div class="rp-head-act">
          <button class="btn ghost db-reset" id="dashReset">This Month</button>
        </div>
      </div>
      <div class="rp-filters">
        <div class="rp-field">
          <label>Year</label>
          <select id="dashYear">${years.map(y => `<option value="${y}" ${y === selYear ? 'selected' : ''}>${y}</option>`).join('')}</select>
        </div>
        <div class="rp-field">
          <label>Month</label>
          <select id="dashMonth">
            ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((mn, i) =>
              `<option value="${String(i + 1).padStart(2, '0')}" ${String(i + 1).padStart(2, '0') === selMonth ? 'selected' : ''}>${mn}</option>`).join('')}
          </select>
        </div>
        <div class="rp-gen"><span>Data entry day</span><b>Every Monday</b></div>
      </div>
    </div>

    <div class="dash-hero panel db-hero">
      <div class="db-hero-l">
        <div class="hero-greet">${greetingForTime()}, ${esc(user.full_name)}</div>
        <div class="hero-sub">Cargo Lift Preventive Maintenance &middot; ${esc(d.month_label)} records</div>
        <div class="db-hp-row">
          <span class="db-hp"><b>${d.month_sheets}/${d.expected_sheets}</b> sheets done</span>
          <span class="db-hp"><b>${d.month_entries.toLocaleString()}</b> entries</span>
          <span class="db-hp ${d.pending_sheets ? 'warn' : ''}"><b>${d.pending_sheets}</b> pending</span>
          <span class="db-hp ${d.errors ? 'danger' : ''}"><b>${d.errors}</b> error${d.errors === 1 ? '' : 's'}</span>
        </div>
      </div>
      <div class="db-hero-r">
        <div class="db-ring">${dbRing(d.completion_pct)}</div>
        <div class="db-ring-l">monthly completion</div>
      </div>
    </div>

    <div class="kpi-grid">
      ${rpKpi('blue', ico('calendar'), d.month_entries.toLocaleString(), `Entries · ${d.month_label}`, `${d.month_sheets}/${d.expected_sheets} sheets recorded`)}
      ${rpKpi('green', ico('checkall'), d.week_entries.toLocaleString(), 'Checked this week', weekNow ? `week of ${weekNow.label}` : 'current week')}
      ${rpKpi('orange', ico('clock'), d.pending_sheets, 'Pending sheets', `of ${d.expected_sheets} expected`)}
      ${rpKpi('purple', ico('alert'), d.errors, `Errors · ${d.month_label}`, d.errors ? 'needs review' : 'all clear')}
      ${rpKpi('teal', ico('building'), d.total_lifts, 'Active lifts', `${perLift.length} reporting this month`)}
      ${rpKpi('deep', ico('database'), d.total_entries.toLocaleString(), 'All-time records', `across ${d.total_lifts} lifts`)}
    </div>
    ${alertCard}

    <div class="dash-grid2">
      <div class="panel grid7">
        ${dbHead('grid', 'Lift-wise Weekly &middot; ' + esc(d.month_label), 'Entries written every Monday', `${mondays} Monday${mondays === 1 ? '' : 's'}`)}
        <div class="dash-scroll">${liftWeekTable}</div>
      </div>
      <div class="panel grid5">
        ${dbHead('calendar', 'Monthly Summary &middot; ' + esc(d.month_label), 'Sheets, pending, errors and completion', `${d.completion_pct}%`, d.completion_pct >= 100 ? 'ok' : '')}
        ${summaryRows}
      </div>
      <div class="panel grid7">
        ${dbHead('building', 'Lift-wise Monthly &middot; ' + esc(d.month_label), 'Completion against Mondays', `${perLift.length} lift${perLift.length === 1 ? '' : 's'}`)}
        ${liftMonthRows}
      </div>
      <div class="panel grid5">
        ${dbHead('alert', 'Open Issues &middot; ' + esc(d.month_label), 'Not OK / Not Clean entries', `${allIssues.length} open`, allIssues.length ? 'bad' : 'ok')}
        <div class="dash-scroll">${issuesList}</div>
      </div>
      <div class="panel grid12">
        ${dbHead('trend', '12-Month Activity Trend', `${esc(selYear)} &middot; entries per month`, `${d.total_entries.toLocaleString()} total`, 'ok')}
        <div id="trendBox" class="trend-box"></div>
      </div>
    </div>
  `;

  if (dashResizeObs) { dashResizeObs.disconnect(); dashResizeObs = null; }
  const trendBox = $('#trendBox');
  let trendW = 0;
  const drawTrend = () => {
    if (!trendBox) return;
    const w = Math.max(340, Math.round(trendBox.clientWidth || trendBox.offsetWidth || 720));
    if (Math.abs(w - trendW) < 2) return;
    trendW = w;
    trendBox.innerHTML = trendChartSvg(d.per_month || [], w);
  };
  drawTrend();
  if (typeof ResizeObserver !== 'undefined' && trendBox) {
    dashResizeObs = new ResizeObserver(() => drawTrend());
    dashResizeObs.observe(trendBox);
  } else if (typeof window.addEventListener === 'function') {
    window.addEventListener('resize', drawTrend);
  }

  openPendingAlerts(alerts, false);
  const alertBtn = $('#alertBtn');
  if (alertBtn) alertBtn.addEventListener('click', () => openPendingAlerts(alerts, true));

  const rerender = () => {
    const y = $('#dashYear').value;
    const m = $('#dashMonth').value;
    renderDashboard(el, { month: `${y}-${m}` });
  };
  $('#dashYear').addEventListener('change', rerender);
  $('#dashMonth').addEventListener('change', rerender);
  $('#dashReset').addEventListener('click', () => renderDashboard(el));
}

async function quickExport() {
  try {
    const lifts = await api('/api/lifts');
    const active = lifts.find(l => l.is_active) || lifts[0];
    if (!active) return toast('Koi lift nahi mili', 'err');
    const m = currentMonth();
    await downloadExcel(active.id, m, m);
    toast('Excel downloaded');
  } catch (e) {
    toast(e.message, 'err');
  }
}

function greetingForTime() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function ico(name) {
  const icons = {
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    checkall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>'
  };
  return icons[name] || '';
}

function niceCeil(n) {
  if (n <= 5) return 5;
  const pow = Math.pow(10, Math.floor(Math.log10(n)));
  const d = n / pow;
  const step = d <= 1 ? 1 : d <= 2 ? 2 : d <= 5 ? 5 : 10;
  return step * pow;
}

function trendChartSvg(months, width) {
  const pts = months.filter(p => p.total > 0);
  if (!pts.length) return '<div class="chart-empty">Is 12 mahino ka abhi koi data nahi hai.</div>';
  const W = Math.max(340, Math.round(width || 720));
  const H = Math.max(190, Math.min(280, Math.round(W * 0.34)));
  const padL = 40, padR = 16, padT = 18, padB = 30;
  const ceil = niceCeil(Math.max(1, ...months.map(p => p.total)));
  const iw = W - padL - padR, ih = H - padT - padB;
  const xOf = i => padL + (months.length <= 1 ? iw / 2 : i * (iw / (months.length - 1)));
  const yOf = v => padT + ih - (v / ceil) * ih;
  const base = padT + ih;

  const grid = [0, 0.25, 0.5, 0.75, 1].map(t => {
    const v = Math.round(ceil * t);
    const y = yOf(v).toFixed(1);
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${t === 0 ? '#dfe5ee' : '#eef1f6'}" stroke-width="1"/>`
      + `<text x="${padL - 8}" y="${(+y + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#8a97a8">${v}</text>`;
  }).join('');

  const step = W < 560 ? 2 : 1;
  const xlabels = months.map((p, i) => i % step ? '' :
    `<text x="${xOf(i).toFixed(1)}" y="${base + 18}" text-anchor="middle" font-size="9" fill="#67758c">${esc(p.label.replace(/,\s*\d{4}/, ''))}</text>`
  ).join('');

  const showVals = W >= 460;
  const line = months.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.total).toFixed(1)}`).join(' ');
  const dots = months.map((p, i) => {
    const x = xOf(i).toFixed(1), y = yOf(p.total).toFixed(1);
    const last = i === months.length - 1;
    const val = (showVals || last) ? `<text x="${x}" y="${(+y - 9).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1c2733">${p.total}</text>` : '';
    return `<circle cx="${x}" cy="${y}" r="${last ? 4 : 3.5}" fill="#fff" stroke="#0f4c81" stroke-width="2">`
      + `<title>${esc(p.label)}: ${p.total}</title></circle>${val}`;
  }).join('');

  return `<svg class="vchart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="12 month activity trend">
    <defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f4c81" stop-opacity="0.26"/><stop offset="1" stop-color="#0f4c81" stop-opacity="0.02"/></linearGradient></defs>
    ${grid}
    <polygon points="${padL},${base} ${line} ${W - padR},${base}" fill="url(#gArea)"></polygon>
    <polyline points="${line}" fill="none" stroke="#0f4c81" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></polyline>
    ${dots}
    ${xlabels}
  </svg>`;
}

let checklistState = {
  lifts: [],
  options: [],
  defaults: {},
  liftId: null,
  month: '',
  sheet: null,
  editDate: null,
  dirty: false
};

const CK_ICONS = {
  clipboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 14l2 2 4-4"/></svg>',
  save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>'
};

function ckKpi(color, icon, num, lbl, delta) {
  return `<div class="kpi ${color} rp-kpi ck-kpi-card">
    <div class="icon">${icon}</div>
    <div class="rp-kpi-body">
      <div class="num">${num}</div>
      <div class="lbl">${esc(lbl)}</div>
      <div class="delta">${esc(delta)}</div>
    </div>
  </div>`;
}

async function renderChecklist(el) {
  const [lifts, options] = await Promise.all([
    api('/api/lifts'),
    api('/api/options')
  ]);
  checklistState.lifts = lifts.filter(l => l.is_active);
  checklistState.options = options.values;
  checklistState.defaults = options.defaults || {};
  if (!checklistState.liftId && checklistState.lifts.length) checklistState.liftId = checklistState.lifts[0].id;
  if (!checklistState.month) checklistState.month = currentMonth();
  checklistState.dirty = false;

  const canEditUser = ['admin', 'manager', 'operator'].includes(user.role);
  const cur = checklistState.lifts.find(l => l.id === checklistState.liftId);
  const liftName = cur ? cur.name : 'No active lift';
  const optN = checklistState.options.length;

  el.innerHTML = `
    <div class="panel ck-toolbar">
      <div class="rp-head">
        <div class="rp-head-ico">${CK_ICONS.clipboard}</div>
        <div class="rp-head-txt">
          <div class="rp-title">Checklist Entry</div>
          <div class="rp-sub" id="clSub">${esc(liftName)} &middot; ${esc(rpMonthLabel(checklistState.month))} &middot; ${optN} result type${optN === 1 ? '' : 's'}</div>
        </div>
        <div class="rp-head-act">
          ${canEditUser ? `
            <button class="btn ghost ck-btn" id="clDelete" title="Delete the active date">${CK_ICONS.trash}<span>Delete date</span></button>
            <button class="btn green ck-btn" id="clSave">${CK_ICONS.save}<span>Save</span></button>` : `
            <span class="ck-ro">${CK_ICONS.eye}<span>Read-only view</span></span>`}
        </div>
      </div>
      <div class="rp-filters">
        <div class="rp-field">
          <label>Lift</label>
          <select id="clLift">${checklistState.lifts.map(l => `<option value="${l.id}" ${l.id === checklistState.liftId ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select>
        </div>
        <div class="rp-field">
          <label>Month</label>
          <input id="clMonth" type="month" value="${checklistState.month}">
        </div>
        ${canEditUser ? `
        <div class="rp-field">
          <label>Edit date</label>
          <input id="clEditDate" type="date" value="${checklistState.editDate || todayISO()}">
        </div>
        <button class="btn ghost ck-open" id="clUseDate">${CK_ICONS.calendar}<span>Open / edit this date</span></button>` : ''}
        <div class="rp-gen"><span>Active date</span><b id="clStatus">&mdash;</b></div>
      </div>
    </div>

    <div class="kpi-grid ck-kpi" id="clStats"></div>

    <div class="panel ck-sheet">
      <div class="ck-sheet-head">
        <div class="ck-sheet-title">${CK_ICONS.grid}<span>Monthly checklist grid</span></div>
        <div class="ck-legend">
          <span class="ck-lg"><i class="rv rv-ok">OK</i> passed</span>
          <span class="ck-lg"><i class="rv rv-bad">Not OK</i> failed</span>
          <span class="ck-lg"><i class="rv rv-na">N/A</i> skipped</span>
          <span class="ck-lg"><i class="ck-edit-dot"></i> editable column</span>
        </div>
      </div>
      <div class="rp-table-wrap ck-table-wrap">
        <datalist id="clValues">${checklistState.options.map(v => `<option value="${esc(v)}">`).join('')}</datalist>
        <table class="grid ck-grid" id="clGrid"></table>
      </div>
      ${canEditUser ? `
      <div class="ck-signoff">
        <section class="ck-card">
          <header class="ck-card-h">${CK_ICONS.pen}<span>Inspection &amp; acknowledgement</span></header>
          <div class="meta-edit ck-meta" id="clMeta"></div>
        </section>
        <section class="ck-card">
          <header class="ck-card-h">${CK_ICONS.shield}<span>Signatures</span></header>
          <div id="clSign"></div>
        </section>
      </div>` : ''}
    </div>
  `;

  if (canEditUser) {
    $('#clUseDate').addEventListener('click', () => {
      checklistState.editDate = $('#clEditDate').value;
      checklistState.dirty = false;
      loadSheet();
    });
    $('#clSave').addEventListener('click', saveSheet);
    $('#clDelete').addEventListener('click', deleteSheet);
  }
  $('#clLift').addEventListener('change', e => { checklistState.liftId = Number(e.target.value); checklistState.dirty = false; loadSheet(); });
  $('#clMonth').addEventListener('change', e => { checklistState.month = e.target.value; checklistState.dirty = false; loadSheet(); });

  // Single delegated listener — attaches once per page render (never stacks).
  $('#clGrid').addEventListener('input', e => {
    if (!e.target.classList.contains('cl-in') || !e.target.dataset.key) return;
    const initial = e.target.dataset.initial || '';
    const dirty = e.target.value.trim() !== initial.trim();
    e.target.classList.toggle('dirty', dirty);
    checklistState.dirty = $$('#clGrid input.cl-in').some(i => (i.value.trim() !== (i.dataset.initial || '').trim()));
    updateClProgress();
    updateClStatus();
  });

  if (!checklistState.lifts.length) {
    $('#clStats').innerHTML = '';
    $('#clGrid').innerHTML = `<tbody><tr><td colspan="2"><span class="ck-nores">No active lift found<small>Lift Management mein pehle ek lift add karein.</small></span></td></tr></tbody>`;
    updateClStatus();
    return;
  }

  await loadSheet();
}

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function loadSheet() {
  if (!checklistState.liftId || !checklistState.month) return;
  const s = await api(`/api/sheets?liftId=${checklistState.liftId}&month=${checklistState.month}`);
  checklistState.sheet = s;
  const edit = checklistState.editDate;
  if (edit) {
    if (!s.dates.includes(edit)) {
      s.dates.push(edit);
      s.dates.sort();
    }
    if (!s.metas[edit]) s.metas[edit] = {};
  }
  renderChecklistGrid();
}

function isEditable(date) {
  return date === checklistState.editDate;
}

function renderChecklistGrid() {
  const s = checklistState.sheet;
  const grid = $('#clGrid');
  if (!s || !grid) return;
  const canEdit = ['admin', 'manager', 'operator'].includes(user.role) && !!checklistState.editDate;
  const ed = checklistState.editDate;
  const nCols = 2 + s.dates.length;

  grid.innerHTML = `
    <thead><tr>
      <th class="ck-n">#</th>
      <th class="ck-cp">Checkpoint</th>
      ${s.dates.map(d => `<th class="ck-d${d === ed ? ' is-edit' : ''}">${esc(fmtDate(d))}${d === ed ? '<i class="ck-pin" title="Active edit date"></i>' : ''}</th>`).join('')}
    </tr></thead>`;

  if (!s.checkpoints.length) {
    grid.innerHTML += `<tbody><tr><td colspan="${nCols}"><span class="ck-nores">Is lift ke liye koi checkpoint nahi hai<small>Templates section mein checkpoints add karein.</small></span></td></tr></tbody>`;
  } else if (!s.dates.length) {
    grid.innerHTML += `<tbody><tr><td colspan="${nCols}"><span class="ck-nores">Is mahine ka data entry abhi khali hai<small>Upar "Edit date" choose karke "Open / edit this date" dabayein.</small></span></td></tr></tbody>`;
  } else {
    let rows = '';
    s.checkpoints.forEach((cp, i) => {
      const old = cp.is_active === 0;
      let cells = `<td class="ck-n">${i + 1}</td><td class="ck-cp${old ? ' dim' : ''}"${old ? ' title="Removed checkpoint — purana data safe hai"' : ''}><span class="ck-cp-t">${esc(cp.name)}</span>${old ? ' <span class="badge off">old</span>' : ''}</td>`;
      for (const d of s.dates) {
        const cell = s.cells[`${d}:${cp.id}`];
        const key = `${d}:${cp.id}`;
        const val = cell ? String(cell.value ?? '') : '';
        const isEditCol = d === ed;
        if (isEditCol && canEdit) {
          cells += `<td class="ck-c is-edit"><input class="cl-in" list="clValues" data-key="${key}" data-initial="${esc(val)}" value="${esc(val)}" placeholder="&ndash;"></td>`;
        } else if (val.trim()) {
          cells += `<td class="ck-c${isEditCol ? ' is-edit' : ''}">${rpValueChip(val)}</td>`;
        } else {
          cells += `<td class="ck-c${isEditCol ? ' is-edit' : ''}"><span class="ck-empty-cell${isEditCol ? ' pending' : ''}">${isEditCol ? 'empty' : '&ndash;'}</span></td>`;
        }
      }
      rows += `<tr>${cells}</tr>`;
    });
    grid.innerHTML += `<tbody>${rows}</tbody>`;
  }

  // ---- meta (inspected / acknowledged) ----
  const meta = $('#clMeta');
  let def = {};
  if (ed && s.metas[ed] && Object.keys(s.metas[ed]).length) def = s.metas[ed];
  if (!def.inspected_by && !def.acknowledged_by) {
    for (const d of s.dates) {
      const m = s.metas[d];
      if (m && (m.inspected_by || m.acknowledged_by)) { def = m; break; }
    }
  }
  // Sheet_meta khali ho to Settings ke default naam/role dikha do (Excel export jaisa).
  const dflt = checklistState.defaults || {};
  def = {
    inspected_by: def.inspected_by || dflt.inspection_by || '',
    inspected_role: def.inspected_role || dflt.inspection_role || '',
    acknowledged_by: def.acknowledged_by || dflt.acknowledge_by || '',
    acknowledged_role: def.acknowledged_role || dflt.acknowledge_role || ''
  };
  const canAckUser = ['admin', 'manager'].includes(user.role);
  if (meta) {
    if (canEdit) {
      meta.innerHTML = `
      <div class="ck-fields">
        <div class="rp-field">
          <label>Inspected by</label>
          <input id="metaInsp" placeholder="Inspector name" value="${esc(def.inspected_by || '')}">
        </div>
        <div class="rp-field">
          <label>Inspector role</label>
          <input id="metaInspRole" placeholder="e.g. Technician" value="${esc(def.inspected_role || '')}">
        </div>
        <div class="rp-field">
          <label>Acknowledge by</label>
          <input id="metaAck" placeholder="Manager name" value="${esc(def.acknowledged_by || '')}" ${canAckUser ? '' : 'disabled'}>
        </div>
        <div class="rp-field">
          <label>Manager role</label>
          <input id="metaAckRole" placeholder="e.g. Manager" value="${esc(def.acknowledged_role || '')}" ${canAckUser ? '' : 'disabled'}>
        </div>
      </div>
      <div class="chart-note">${ed ? 'Editing <b>' + esc(fmtDate(ed)) + '</b>' : 'Upar "Edit date" choose karke sheet fill karein.'}${canAckUser ? '' : ' Acknowledge sirf Manager/Admin karte hain.'}</div>`;
    } else {
      const readOnlyMeta = [
        ['Inspected by', def.inspected_by, def.inspected_role],
        ['Acknowledged by', def.acknowledged_by, def.acknowledged_role]
      ];
      meta.innerHTML = readOnlyMeta.some(m => m[1]) ? `
        <div class="ck-fields">
          ${readOnlyMeta.map(([lbl, who, role]) => `
            <div class="rp-field">
              <label>${lbl}</label>
              <div class="ck-ro-val">${who ? `<b>${esc(who)}</b>${role ? `<small>${esc(role)}</small>` : ''}` : '<span class="ck-none">Not filled</span>'}</div>
            </div>`).join('')}
        </div>` : `<div class="chart-note">Is date ka inspection/acknowledgement abhi fill nahi hua.</div>`;
    }
  }

  // ---- signatures ----
  const signBox = $('#clSign');
  if (signBox) {
    const signers = s.signers || [];
    if (!canEdit || !signers.length) {
      signBox.innerHTML = signers.length ? '' : `<div class="chart-note">Koi signer assign nahi hai. Lift Management mein signature users set karein.</div>`;
    } else {
      const signedIds = (s.signatures && s.signatures[ed]) || [];
      const manage = ['admin', 'manager'].includes(user.role);
      signBox.innerHTML = `
        <div class="ck-sign-grid">
          ${signers.map(sg => {
            const signed = signedIds.includes(sg.id);
            const canSign = manage || user.id === sg.id;
            return `<label class="ck-sign${signed ? ' is-signed' : ''}${canSign ? '' : ' locked'}" title="${canSign ? 'Click to toggle signature' : 'Sirf apna signature badal sakte hain'}">
              <input type="checkbox" data-sign="${sg.id}" data-signed="${signed ? 1 : 0}" ${signed ? 'checked' : ''} ${canSign ? '' : 'disabled'}>
              <span class="ck-sign-check" aria-hidden="true">${CK_ICONS.shield}</span>
              <span class="ck-sign-txt">
                <b>${esc(sg.name)}</b>
                <small>${esc(sg.title || '')}</small>
              </span>
              <span class="ck-sign-badge">${signed ? 'Signed' : 'Pending'}</span>
            </label>`;
          }).join('')}
        </div>
        <div class="chart-note">${manage ? 'Aap kisi ka bhi signature laga ya hata sakte hain.' : 'Aap sirf apna signature laga sakte hain.'}</div>`;
    }
  }

  renderChecklistStats();
  updateClStatus();
}

function renderChecklistStats() {
  const box = $('#clStats');
  if (!box) return;
  const s = checklistState.sheet;
  if (!s) { box.innerHTML = ''; return; }
  const total = s.checkpoints.length;
  const active = s.checkpoints.filter(c => c.is_active !== 0).length;
  const days = s.dates.length;
  const ed = checklistState.editDate;

  let filled = 0;
  if (ed) s.checkpoints.forEach(cp => { if (s.cells[`${ed}:${cp.id}`] && String(s.cells[`${ed}:${cp.id}`].value || '').trim()) filled++; });
  const pct = total ? Math.round((filled / total) * 100) : 0;
  const signedIds = (ed && s.signatures && s.signatures[ed]) || [];
  const signers = s.signers || [];
  const states = ['Draft', 'Open', 'In progress', 'Ready to sign', 'Signed'];
  const stage = !ed ? 0 : (signedIds.length >= signers.length && signers.length ? 4 : pct >= 80 ? 3 : pct > 0 ? 2 : 1);
  const roleCanEdit = ['admin', 'manager', 'operator'].includes(user.role);
  const delta = !ed
    ? (roleCanEdit ? 'Pick an edit date above to fill' : 'Read-only access')
    : (pct >= 100 ? 'All points filled' : 'Fill remaining points &amp; Save');

  box.innerHTML =
    ckKpi('blue', CK_ICONS.grid, active, 'Active checkpoints', total > active ? `${total - active} retired` : 'all checkpoints') +
    ckKpi('teal', CK_ICONS.calendar, days, 'Days recorded', `${rpMonthLabel(checklistState.month)}`) +
    `<div class="kpi green rp-kpi ck-kpi-card">
      <div class="icon">${CK_ICONS.clipboard}</div>
      <div class="rp-kpi-body">
        <div class="num" id="clFilledNum">${ed ? filled : days}</div>
        <div class="lbl">${ed ? `Filled on ${fmtDate(ed)}` : 'Entries so far'}</div>
        <div class="delta" id="clFilledDelta">${ed ? `${pct}% of ${active || total} points` : `${days} day${days === 1 ? '' : 's'} with data`}</div>
      </div>
    </div>` +
    ckKpi('purple', CK_ICONS.shield, signers.length ? signedIds.length : '—', 'Signatures', signers.length ? `${signedIds.length}/${signers.length} signed · ${states[stage]}` : 'No signers assigned') +
    `<div class="kpi orange rp-kpi ck-kpi-card ck-progress-card">
      <div class="icon">${CK_ICONS.pen}</div>
      <div class="rp-kpi-body">
        <div class="num" id="clPctNum">${pct}%</div>
        <div class="lbl">${ed ? 'Sheet completion' : 'Pick an edit date'}</div>
        <div class="ck-progress"><div class="ck-progress-fill" id="clPctFill" style="width:${pct}%"></div></div>
        <div class="delta" id="clPctDelta">${delta}</div>
      </div>
    </div>`;
}

// Light-weight refresh of just the progress figures while typing.
// Uses the live <input> values (not the saved cells) so unsaved typing counts too.
function updateClProgress() {
  const s = checklistState.sheet;
  if (!s) return;
  const ed = checklistState.editDate;
  const total = s.checkpoints.length;
  if (!total) return;
  const active = s.checkpoints.filter(c => c.is_active !== 0).length;

  let filled;
  const inputs = ed ? $$('#clGrid input.cl-in') : [];
  if (inputs.length) {
    filled = inputs.filter(i => i.value.trim()).length;
  } else {
    filled = edfilled(s, ed);
  }

  const pct = Math.round((filled / total) * 100);
  const num = $('#clPctNum'), fill = $('#clPctFill'), delta = $('#clPctDelta'), fnum = $('#clFilledNum'), fdelta = $('#clFilledDelta');
  if (num) num.textContent = pct + '%';
  if (fill) { fill.style.width = pct + '%'; fill.classList.toggle('full', pct >= 100); }
  if (delta) delta.innerHTML = !ed
    ? (['admin', 'manager', 'operator'].includes(user.role) ? 'Pick an edit date above to fill' : 'Read-only access')
    : (pct >= 100 ? 'All points filled' : 'Fill remaining points &amp; Save');
  if (fnum) fnum.textContent = ed ? filled : s.dates.length;
  if (fdelta) fdelta.textContent = ed ? `${pct}% of ${active || total} points` : `${s.dates.length} day${s.dates.length === 1 ? '' : 's'} with data`;
}

function edfilled(s, ed) {
  if (!ed) return 0;
  let n = 0;
  s.checkpoints.forEach(cp => {
    const c = s.cells[`${ed}:${cp.id}`];
    if (c && String(c.value || '').trim()) n++;
  });
  return n;
}

function updateClStatus() {
  const el = $('#clStatus');
  if (!el) return;
  const ed = checklistState.editDate;
  if (!ed) {
    el.innerHTML = `<span class="ck-mode view">Viewing</span>`;
    return;
  }
  el.innerHTML = `<span class="ck-mode edit${checklistState.dirty ? ' dirty' : ''}">${checklistState.dirty ? 'Unsaved' : 'Editing'} ${esc(fmtDate(ed))}</span>`;
}

async function saveSheet() {
  if (!checklistState.editDate) return toast('Pick an edit date first', 'err');
  const s = checklistState.sheet;
  const entries = [];
  for (const cp of s.checkpoints) {
    const inp = $(`#clGrid input[data-key="${checklistState.editDate}:${cp.id}"]`);
    if (!inp) continue;
    if (inp.value.trim()) entries.push({ checkpointId: cp.id, value: inp.value.trim() });
  }
  if (!entries.length) return toast('No values to save for this date', 'err');
  const meta = {
    inspected_by: $('#metaInsp')?.value.trim() || '',
    inspected_role: $('#metaInspRole')?.value.trim() || '',
    acknowledged_by: $('#metaAck')?.value.trim() || '',
    acknowledged_role: $('#metaAckRole')?.value.trim() || ''
  };
  const sign = [], unsign = [];
  for (const c of $$('#clSign input[data-sign]')) {
    const uid = Number(c.dataset.sign);
    const was = c.dataset.signed === '1';
    if (c.checked && !was) sign.push(uid);
    else if (!c.checked && was) unsign.push(uid);
  }
  try {
    const r = await api('/api/checklists/save', {
      method: 'POST',
      body: { liftId: checklistState.liftId, date: checklistState.editDate, entries, meta, signatures: { sign, unsign } }
    });
    checklistState.dirty = false;
    toast(`Saved ${r.saved} checks for ${fmtDate(r.date)}`);
    await loadSheet();
  } catch (e) {
    toast(e.message, 'err');
  }
}

async function deleteSheet() {
  if (!checklistState.editDate) return toast('Pick a date first', 'err');
  if (!confirm(`Delete all entries for ${checklistState.editDate}?`)) return;
  try {
    await api(`/api/checklists/${checklistState.liftId}/${checklistState.editDate}`, { method: 'DELETE' });
    checklistState.editDate = null;
    checklistState.dirty = false;
    toast('Date deleted');
    await loadSheet();
  } catch (e) {
    toast(e.message, 'err');
  }
}

const RP_ICONS = {
  report: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  clipboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>'
};

function rpMonthLabel(m) {
  const parts = String(m || '').split('-');
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const i = parseInt(parts[1], 10);
  return `${names[(i || 1) - 1]} ${parts[0]}`;
}

function rpKind(v) {
  const k = String(v ?? '').trim().toLowerCase();
  if (k === 'ok' || k === 'clean') return 'ok';
  if (k === 'not ok' || k === 'not clean') return 'bad';
  if (k === 'na' || k === 'n/a') return 'na';
  return 'custom';
}

function rpValueChip(v) {
  const s = String(v ?? '').trim();
  if (!s) return '<span class="rp-none">&ndash;</span>';
  return `<span class="rv rv-${rpKind(s)}">${esc(s)}</span>`;
}

function rpKpi(color, icon, num, lbl, delta) {
  return `<div class="kpi ${color} rp-kpi">
    <div class="icon">${icon}</div>
    <div class="rp-kpi-body">
      <div class="num">${num}</div>
      <div class="lbl">${esc(lbl)}</div>
      <div class="delta">${esc(delta)}</div>
    </div>
  </div>`;
}

function rpEmpty(title, sub, isErr) {
  return `<div class="rp-empty${isErr ? ' err' : ''}">
    <div class="rp-empty-ico">${isErr ? RP_ICONS.alert : RP_ICONS.inbox}</div>
    <div class="rp-empty-t">${esc(title)}</div>
    <div class="rp-empty-s">${esc(sub)}</div>
  </div>`;
}

function rpStatsHtml(mult, stats) {
  const total = stats.reduce((a, s) => a + (s.cnt || 0), 0);
  const dist = {};
  stats.forEach(s => {
    const v = String(s.value ?? '').trim() || 'No value';
    dist[v] = (dist[v] || 0) + s.cnt;
  });
  const okN = (dist['OK'] || 0) + (dist['Clean'] || 0);
  const badN = (dist['Not OK'] || 0) + (dist['Not Clean'] || 0);
  const days = mult.months.reduce((a, m) => a + (m.dates || []).length, 0);
  const okPct = total ? Math.round((okN / total) * 100) : 0;
  const rows = Object.entries(dist).sort((a, b) => b[1] - a[1]);
  return `
    <div class="kpi-grid">
      ${rpKpi('blue', RP_ICONS.clipboard, total, 'Total entries', `${rows.length} result type${rows.length === 1 ? '' : 's'}`)}
      ${rpKpi('teal', RP_ICONS.calendar, days, 'Inspection days', `${mult.months.length} month${mult.months.length === 1 ? '' : 's'} in range`)}
      ${rpKpi('purple', RP_ICONS.grid, (mult.checkpoints || []).length, 'Checkpoints', 'checked every visit')}
      ${rpKpi('green', RP_ICONS.check, okN, 'Passed (OK / Clean)', `${okPct}% of all entries`)}
      ${rpKpi('orange', RP_ICONS.alert, badN, 'Needs attention', badN ? 'Not OK / Not Clean found' : 'nothing flagged')}
    </div>
    <div class="panel rp-dist">
      <div class="rp-dist-head">
        <span class="rp-dist-h"><i class="head-dot"></i>Result distribution</span>
        <span class="rp-dist-total">${total} entries evaluated</span>
      </div>
      ${rows.length ? rows.map(([v, c]) => {
        const p = total ? Math.round((c / total) * 100) : 0;
        const w = c ? Math.max(p, 2) : 0;
        return `<div class="rp-dist-row">
          <span class="rp-dist-name"><i class="rp-dot ${rpKind(v)}"></i>${esc(v)}</span>
          <div class="rp-dist-track"><div class="rp-dist-fill ${rpKind(v)}" style="width:${w}%"></div></div>
          <span class="rp-dist-cnt">${c}</span>
          <span class="rp-dist-pct">${p}%</span>
        </div>`;
      }).join('') : `<div class="rp-dist-empty">No entries recorded in this range yet.</div>`}
    </div>`;
}

function rpMonthCard(mult, mo) {
  const dates = mo.dates || [];
  const cps = mult.checkpoints || [];
  const metas = mo.metas || {};
  // Pehli aisi date jiska meta ho (sirf dates[0] par depend nahi karte), warna defaults.
  const metaRow = dates.map(d => metas[d]).find(Boolean) || null;
  const dflt = mult.defaults || {};
  const meta = {
    inspected_by: (metaRow && metaRow.inspected_by) || dflt.inspection_by || '',
    inspected_role: (metaRow && metaRow.inspected_role) || dflt.inspection_role || '',
    acknowledged_by: (metaRow && metaRow.acknowledged_by) || dflt.acknowledge_by || '',
    acknowledged_role: (metaRow && metaRow.acknowledged_role) || dflt.acknowledge_role || ''
  };
  const title = (mult.lift && (mult.lift.title || mult.lift.name)) || '';
  const foot = (label, name, role) => `
    <div class="rp-foot-item">
      <span class="rp-foot-l">${label}</span>
      <b>${esc(name || '—')}${role ? `<small>${esc(role)}</small>` : ''}</b>
    </div>`;
  return `
    <div class="panel report-block rp-month">
      <div class="rp-month-head">
        <div class="rp-month-ico">${RP_ICONS.calendar}</div>
        <div class="rp-month-txt">
          <div class="rp-month-title">${esc(title)}<span class="rp-sep">/</span>${esc(mo.month_label)}</div>
          <div class="rp-month-sub">${dates.length} inspection day${dates.length === 1 ? '' : 's'} &middot; ${cps.length} checkpoints &middot; ${esc(mo.month)}</div>
        </div>
        <div class="rp-month-tags">
          <span class="rp-tag">${dates.length} Day${dates.length === 1 ? '' : 's'}</span>
          <span class="rp-tag">${cps.length} Points</span>
        </div>
      </div>
      <div class="rp-table-wrap">
        <table class="grid rp-grid">
          <thead><tr><th class="rp-n">#</th><th class="rp-cp">Checkpoint</th>${dates.map(d => `<th>${esc(fmtDate(d))}</th>`).join('')}</tr></thead>
          <tbody>
            ${cps.map((cp, i) => `
              <tr>
                <td class="rp-n">${i + 1}</td>
                <td class="cp rp-cp">${esc(cp.name)}</td>
                ${dates.map(d => {
                  const cell = mo.cells[`${d}:${cp.id}`];
                  return `<td>${cell ? rpValueChip(cell.value) : '<span class="rp-none">&ndash;</span>'}</td>`;
                }).join('')}
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="rp-foot">
        ${foot('Inspected by', meta.inspected_by, meta.inspected_role)}
        ${foot('Acknowledged by', meta.acknowledged_by, meta.acknowledged_role)}
        <div class="rp-foot-item rp-foot-range">
          <span class="rp-foot-l">Sheet period</span>
          <b>${dates.length ? `${esc(fmtDate(dates[0]))} – ${esc(fmtDate(dates[dates.length - 1]))}` : '—'}</b>
        </div>
      </div>
      ${signatureNote(mo)}
    </div>`;
}

async function renderReports(el) {
  const [lifts, options] = await Promise.all([api('/api/lifts'), api('/api/options')]);
  const state = { lifts, values: options.values, liftId: lifts[0]?.id || null, from: currentMonth(), to: currentMonth() };
  el.innerHTML = `
    <div class="panel rp-toolbar">
      <div class="rp-head">
        <div class="rp-head-ico">${RP_ICONS.report}</div>
        <div class="rp-head-txt">
          <div class="rp-title">Preventive Maintenance Report</div>
          <div class="rp-sub" id="rpRange">Building report details…</div>
        </div>
        <div class="rp-head-act">
          <button class="btn green rp-export" id="rpExport">${RP_ICONS.download}<span>Export to Excel</span></button>
        </div>
      </div>
      <div class="rp-filters">
        <div class="rp-field">
          <label>Lift</label>
          <select id="rpLift">${lifts.map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select>
        </div>
        <div class="rp-field">
          <label>From</label>
          <input id="rpFrom" type="month" value="${state.from}">
        </div>
        <div class="rp-field">
          <label>To</label>
          <input id="rpTo" type="month" value="${state.to}">
        </div>
        <div class="rp-gen" id="rpGenerated"><span>Generated</span><b>—</b></div>
      </div>
    </div>
    <div id="rpStats"></div>
    <div id="rpPanel"></div>
  `;
  $('#rpLift').addEventListener('change', e => { state.liftId = Number(e.target.value); loadReport(); });
  $('#rpFrom').addEventListener('change', e => { state.from = e.target.value; loadReport(); });
  $('#rpTo').addEventListener('change', e => { state.to = e.target.value; loadReport(); });
  $('#rpExport').addEventListener('click', () => exportExcel(state));
  state.load = loadReport;
  window._rpState = state;
  await loadReport();
}

async function loadReport() {
  const st = window._rpState;
  if (!st || !st.liftId || !st.from || !st.to) return;
  const lift = (st.lifts || []).find(l => l.id === st.liftId);
  const liftName = lift ? lift.name : '';
  const rangeTxt = `${rpMonthLabel(st.from)} – ${rpMonthLabel(st.to)}`;
  const rangeEl = $('#rpRange');
  if (rangeEl) rangeEl.textContent = `${liftName} · ${rangeTxt}`;
  const genEl = $('#rpGenerated');
  if (genEl) genEl.innerHTML = `<span>Generated</span><b>${esc(new Date().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }))}</b>`;
  const statsEl = $('#rpStats');
  const panelEl = $('#rpPanel');
  if (statsEl) statsEl.innerHTML = '';
  if (panelEl) panelEl.innerHTML = `<div class="rp-loading"><span class="rp-spin"></span>Preparing report…</div>`;
  try {
    const mult = await api(`/api/reports/multi?liftId=${st.liftId}&from=${st.from}&to=${st.to}`);
    if (!mult.months.length) {
      if (panelEl) panelEl.innerHTML = rpEmpty('No data in this range', `No inspection sheets found between ${rangeTxt}. Wider month range select karein.`, false);
      return;
    }
    const stats = await api(`/api/reports/stats?liftId=${st.liftId}&from=${st.from}&to=${st.to}`);
    if (statsEl) statsEl.innerHTML = rpStatsHtml(mult, stats);
    if (panelEl) panelEl.innerHTML = mult.months.map(mo => rpMonthCard(mult, mo)).join('');
  } catch (e) {
    if (panelEl) panelEl.innerHTML = rpEmpty('Could not load report', e.message || 'Unexpected error', true);
  }
}

function signatureNote(mo) {
  const signers = mo.signers || [];
  if (!signers.length) return '';
  const signedSet = new Set();
  for (const d of Object.keys(mo.signatures || {})) (mo.signatures[d] || []).forEach(id => signedSet.add(id));
  return `<div class="rp-sign"><span class="rp-sign-lbl">Signatures</span>${signers.map(sg => {
    const ok = signedSet.has(sg.id);
    return `<span class="rp-sign-chip${ok ? ' ok' : ''}"><i>${ok ? '&#10003;' : '&#9675;'}</i>${esc(sg.name)}${sg.title ? `<small>${esc(sg.title)}</small>` : ''}</span>`;
  }).join('')}</div>`;
}

async function downloadExcel(liftId, from, to) {
  const res = await fetch(`/api/reports/export?liftId=${liftId}&from=${from}&to=${to}`, {
    headers: { Authorization: 'Bearer ' + token }
  });
  if (!res.ok) {
    let msg = 'Export failed';
    try { msg = (await res.json()).error || msg; } catch { }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Cargo_Lift_${from}_to_${to}.xlsx`;
  a.click();
  URL.revokeObjectURL(a.href);
}

async function exportExcel(state) {
  try {
    await downloadExcel(state.liftId, state.from, state.to);
    toast('Excel downloaded');
  } catch (e) {
    toast(e.message, 'err');
  }
}

async function renderTemplates(el) {
  const [templates, lifts] = await Promise.all([api('/api/templates'), api('/api/lifts')]);
  el.innerHTML = `
    <div class="filters">
      <button class="btn" id="tplAdd">+ New Template</button>
      <select id="tplSaveLift" style="margin-left:auto">
        <option value="">Save current lift as template...</option>
        ${lifts.map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}
      </select>
      <button class="btn ghost" id="tplSaveFromLift">Save</button>
    </div>
    <div class="panel">
      <table class="grid user-table">
        <thead><tr><th>Template</th><th>Points</th><th>Updated</th><th>Actions</th></tr></thead>
        <tbody>
          ${templates.length ? templates.map(t => `
            <tr>
              <td><b>${esc(t.name)}</b></td>
              <td>${t.points.length}</td>
              <td>${esc(t.updated_at || '')}</td>
              <td>
                <button class="btn ghost" data-edit="${t.id}">Edit</button>
                <button class="btn ghost" data-apply="${t.id}">Apply to lift</button>
                <button class="btn danger ghost" data-del="${t.id}">Delete</button>
              </td>
            </tr>`).join('') : '<tr><td colspan="4" class="dim">Koi template nahi hai. Naya banao ya lift se save kar lo.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
  $('#tplAdd').addEventListener('click', () => templateForm(null));
  $('#tplSaveFromLift').addEventListener('click', async () => {
    const liftId = Number($('#tplSaveLift').value);
    if (!liftId) return toast('Pehle lift choose karo', 'err');
    const name = prompt('Template ka naam:');
    if (!name) return;
    try {
      await api(`/api/lifts/${liftId}/save-template`, { method: 'POST', body: { name: name.trim() } });
      toast('Template saved');
      renderTemplates(el);
    } catch (e) { toast(e.message, 'err'); }
  });
  el.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => {
    const t = templates.find(x => x.id === Number(b.dataset.edit));
    templateForm(t);
  }));
  el.querySelectorAll('[data-apply]').forEach(b => b.addEventListener('click', () => {
    const t = templates.find(x => x.id === Number(b.dataset.apply));
    if (!t) return;
    modal(`
      <h3>Apply Template: ${esc(t.name)}</h3>
      <label>Choose lift (${t.points.length} points apply honge)</label>
      <select id="applyLift">
        ${lifts.map(l => `<option value="${l.id}">${esc(l.name)}${l.title ? ' - ' + esc(l.title) : ''}</option>`).join('')}
      </select>
      <div class="chart-note">Purane checkpoints list se hat jayenge, lekin unka historical data safe rahega aur purane months ki sheets me dikhta rahega.</div>
      <div class="modal-actions">
        <button class="btn ghost" onclick="closeModal()">Cancel</button>
        <button class="btn" id="applyGo">Apply</button>
      </div>
    `);
    $('#applyGo').addEventListener('click', async () => {
      const liftId = Number($('#applyLift').value);
      if (!liftId) return;
      closeModal();
      try {
        await api('/api/templates/apply', { method: 'POST', body: { templateId: t.id, liftId } });
        const found = lifts.find(l => l.id === liftId);
        toast(`Template applied to ${found ? found.name : liftId}`);
        renderTemplates(el);
      } catch (e) { toast(e.message, 'err'); }
    });
  }));
  el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('Template delete karein?')) return;
    try {
      await api(`/api/templates/${b.dataset.del}`, { method: 'DELETE' });
      toast('Template deleted');
      renderTemplates(el);
    } catch (e) { toast(e.message, 'err'); }
  }));
}

function templateForm(t) {
  modal(`
    <h3>${t ? 'Edit Template' : 'New Template'}</h3>
    <label>Template name <input id="tplName"></label>
    <label>Checklist points (ek line par ek)
      <textarea id="tplPoints" rows="12" placeholder="Emergency Switches&#10;Door Switch&#10;Motor Cleaning"></textarea>
    </label>
    <div class="modal-actions">
      <button class="btn ghost" onclick="closeModal()">Cancel</button>
      <button class="btn" id="tplSaveBtn">${t ? 'Save Changes' : 'Create Template'}</button>
    </div>
  `);
  if (t) {
    $('#tplName').value = t.name;
    $('#tplPoints').value = t.points.map(p => p.name).join('\n');
  }
  $('#tplSaveBtn').addEventListener('click', async () => {
    const name = $('#tplName').value.trim();
    const points = $('#tplPoints').value.split('\n').map(s => s.trim()).filter(Boolean);
    if (!name) return toast('Template name required', 'err');
    if (!points.length) return toast('Kam se kam ek point add karo', 'err');
    try {
      await api(t ? `/api/templates/${t.id}` : '/api/templates', {
        method: t ? 'PUT' : 'POST',
        body: { name, points }
      });
      toast(t ? 'Template updated' : 'Template created');
      closeModal();
      renderTemplates($('#content'));
    } catch (e) { toast(e.message, 'err'); }
  });
}

async function renderLifts(el) {
  const [lifts, options, signers] = await Promise.all([api('/api/lifts'), api('/api/options'), api('/api/signers')]);
  el.innerHTML = `
    <div class="filters"><button class="btn" id="addLiftBtn">+ Add Lift</button></div>
    <div class="panel">
      <table class="grid user-table">
        <thead><tr><th>Name</th><th>Title</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${lifts.map(l => `
            <tr>
              <td>${esc(l.name)}</td>
              <td>${esc(l.title)}</td>
              <td>${l.is_active ? '<span class="badge on">Active</span>' : '<span class="badge off">Inactive</span>'}</td>
              <td><button class="btn ghost" data-edit="${l.id}">Edit</button> <button class="btn danger ghost" data-del="${l.id}">Delete</button></td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
  $('#addLiftBtn').addEventListener('click', () => liftForm(null, options, signers));
  el.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => liftForm(Number(b.dataset.edit), options, signers)));
  el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('Delete this lift? (Agar iska data hai to delete block ho jayega — data delete karne se pehle confirm kiya jayega)')) return;
    try {
      await api(`/api/lifts/${b.dataset.del}`, { method: 'DELETE' });
      toast('Lift deleted');
      renderLifts(el);
    } catch (e) { toast(e.message, 'err'); }
  }));
}

async function liftForm(id, options, signers) {
  signers = signers || [];
  let detail = null;
  if (id) {
    try { detail = await api(`/api/lifts/${id}`); } catch (e) { toast(e.message, 'err'); }
  }
  const SEL = detail && Array.isArray(detail.signers) ? detail.signers : [];
  modal(`
    <h3>${id ? 'Edit Lift' : 'Add Lift'}</h3>
    <label>Name <input id="lfName" value="${esc(detail ? detail.name : '')}"></label>
    <label>Title <input id="lfTitle" value="${esc(detail ? detail.title : '')}"></label>
    <label>Checkpoints (ek line par ek)
      <textarea id="lfCp" rows="8" placeholder="Emergency Switches&#10;Door Switch&#10;Panel Cleaning">${esc(detail ? (detail.checkpoints || []).filter(c => c.is_active !== 0).map(c => c.name).join('\n') : '')}</textarea>
    </label>
    <label class="perm-check"><input type="checkbox" id="lfActive" ${!detail || detail.is_active ? 'checked' : ''}> Active <span class="chart-note">(inactive par bhi purana data safe rehta hai — checklist list se hi hata hoga)</span></label>
    <span class="chart-note">Checkpoint hatane ya rename par bhi purane records delete nahi hote — wo sirf hide ho jate hain aur purane months ki sheets me dikhte rahenge.</span>
    <label>Signatures <span class="chart-note">(is lift ki checklist pe kaun sign karega)</span></label>
    <div class="perm-grid" id="lfSigners">
      ${signers.length ? signers.map(s => `
        <label class="perm-check"><input type="checkbox" value="${s.id}" ${SEL.includes(s.id) ? 'checked' : ''}> ${esc(s.name)} <span class="dim">${esc(s.title)}</span></label>`).join('')
      : '<span class="dim">Koi signer user nahi. User Management me user ko "Signer" banao.</span>'}
    </div>
    <div class="modal-actions">
      <button class="btn ghost" onclick="closeModal()">Cancel</button>
      <button class="btn" id="lfSave">${id ? 'Save Changes' : 'Create Lift'}</button>
    </div>
  `);
  $('#lfSave').addEventListener('click', async () => {
    const name = $('#lfName').value.trim();
    const title = $('#lfTitle').value.trim();
    const checkpoints = $('#lfCp').value.split('\n').map(s => s.trim()).filter(Boolean);
    const sigIds = $$('#lfSigners input[type="checkbox"]').filter(c => c.checked).map(c => Number(c.value));
    if (!name || !title) return toast('Name and title required', 'err');
    try {
      await api(id ? `/api/lifts/${id}` : '/api/lifts', {
        method: id ? 'PUT' : 'POST',
        body: { name, title, checkpoints, signers: sigIds, is_active: $('#lfActive')?.checked !== false }
      });
      toast(id ? 'Lift updated' : 'Lift created');
      closeModal();
      renderLifts($('#content'));
    } catch (e) { toast(e.message, 'err'); }
  });
}

async function renderUsers(el) {
  const [rows, lifts] = await Promise.all([api('/api/users'), api('/api/lifts')]);
  const liftName = id => (lifts.find(l => l.id === id) || {}).name || ('#' + id);
  el.innerHTML = `
    <div class="filters"><button class="btn" id="addUserBtn">+ Add User</button></div>
    <div class="panel">
      <table class="grid user-table">
        <thead><tr><th>Username</th><th>Full name</th><th>Role</th><th>Designation</th><th>Signer</th><th>Lift access</th><th>Access</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
        <tbody>
          ${rows.map(u => `
            <tr>
              <td><b>${esc(u.username)}</b></td>
              <td>${esc(u.full_name)}</td>
              <td>${esc(u.role)}</td>
              <td>${esc(u.designation)}</td>
              <td>${u.is_signer ? `<span class="acc-tag">${esc(u.signer_title || 'Signer')}</span>` : '<span class="dim">-</span>'}</td>
              <td>${u.lifts && u.lifts.length ? esc(u.lifts.map(liftName).join(', ')) : '<span class="dim">All</span>'}</td>
              <td>${viewBadges(u.views)}</td>
              <td><span class="badge ${u.is_active ? 'on' : 'off'}">${u.is_active ? 'Active' : 'Disabled'}</span></td>
              <td>${esc(u.created_at)}</td>
              <td>
                <div class="actions">
                  <button class="btn sm ghost" data-edit="${u.id}">Edit</button>
                  <button class="btn sm ghost" data-reset="${u.id}">Reset Pass</button>
                  <button class="btn sm ghost" data-toggle="${u.id}">${u.is_active ? 'Disable' : 'Enable'}</button>
                  ${u.username !== 'admin' && u.id !== user.id ? `<button class="btn sm danger" data-del="${u.id}">Delete</button>` : ''}
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
  $('#addUserBtn').addEventListener('click', () => userModal(null, lifts));
  $$('[data-edit]').forEach(b => b.addEventListener('click', () => userModal(rows.find(u => u.id === Number(b.dataset.edit)), lifts)));
  $$('[data-reset]').forEach(b => b.addEventListener('click', async () => {
    const pass = prompt('New password (min 6 chars):');
    if (!pass) return;
    try { await api(`/api/users/${b.dataset.reset}/reset-password`, { method: 'POST', body: { password: pass } }); toast('Password reset'); } catch (e) { toast(e.message, 'err'); }
  }));
  $$('[data-toggle]').forEach(b => b.addEventListener('click', async () => {
    const u = rows.find(x => x.id === Number(b.dataset.toggle));
    try { await api(`/api/users/${u.id}`, { method: 'PUT', body: { is_active: !u.is_active } }); renderUsers(el); } catch (e) { toast(e.message, 'err'); }
  }));
  $$('[data-del]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('Delete this user?')) return;
    try { await api(`/api/users/${b.dataset.del}`, { method: 'DELETE' }); renderUsers(el); toast('User deleted'); } catch (e) { toast(e.message, 'err'); }
  }));
}

function viewBadges(views) {
  return (views || []).map(v => `<span class="acc-tag">${VIEW_SHORT[v] || v}</span>`).join(' ') || '<span class="dim">-</span>';
}

function userModal(u, lifts) {
  const isNew = !u;
  const allLifts = lifts || [];
  const selLifts = u && Array.isArray(u.lifts) ? u.lifts : [];
  const prefill = u
    ? (u.permissions && u.permissions.length ? u.permissions : roleDefaultViews(u.role))
    : roleDefaultViews('operator');
  modal(`
    <h3>${isNew ? 'Add User' : 'Edit User'}</h3>
    <label>Username</label>
    <input id="umUser" value="${esc(u ? u.username : '')}" ${u ? 'disabled' : ''}>
    <label>Full name</label>
    <input id="umName" value="${esc(u ? u.full_name : '')}">
    <div class="modal-row">
      <div><label>Role</label>
      <select id="umRole">
        ${['admin', 'manager', 'operator', 'viewer'].map(r =>
          `<option value="${r}" ${u ? (u.role === r ? 'selected' : '') : (r === 'operator' ? 'selected' : '')}>${r}</option>`).join('')}
      </select></div>
      <div><label>Designation</label><input id="umDesig" value="${esc(u ? u.designation : '')}"></div>
    </div>
    <label class="perm-check"><input type="checkbox" id="umSigner" ${u && u.is_signer ? 'checked' : ''}> Signer (checklist pe signature lagayega)</label>
    <label>Signer title <span class="chart-note">(report/Excel pe yeh label dikhega)</span></label>
    <input id="umSignerTitle" value="${esc(u ? u.signer_title : '')}" placeholder="e.g. S.E.O / Manager / SGM">
    ${isNew ? '<label>Password (default: user123)</label><input id="umPass" placeholder="user123">' : ''}
    <label>Section Access <span class="chart-note">(jis option ka access dena hai wahi check karo)</span></label>
    <div class="perm-grid" id="permGrid">
      ${VIEWS.map(v => `
        <label class="perm-check"><input type="checkbox" value="${v.id}" ${prefill.includes(v.id) ? 'checked' : ''}> ${esc(v.label)}</label>`).join('')}
    </div>
    <div class="chart-note" id="umPermNote"></div>
    <label>Lift Access <span class="chart-note">(khaali = sab lifts; warna sirf chuni hui lifts pe kaam/report/dashboard)</span></label>
    <div class="perm-grid" id="liftGrid">
      ${allLifts.length ? allLifts.map(l => `
        <label class="perm-check"><input type="checkbox" value="${l.id}" ${selLifts.includes(l.id) ? 'checked' : ''}> ${esc(l.name)}</label>`).join('') : '<span class="dim">Koi lift nahi hai.</span>'}
    </div>
    <div class="error" id="umErr"></div>
    <div class="modal-actions">
      <button class="btn ghost" onclick="closeModal()">Cancel</button>
      <button class="btn" id="umSave">Save</button>
    </div>
  `);
  const roleSel = $('#umRole');
  const syncPermNote = () => {
    const note = $('#umPermNote');
    if (roleSel.value === 'admin') {
      note.textContent = 'Admin role ko sab sections ka access automatic hota hai.';
    } else {
      note.textContent = 'Khaali = role ka default. Check kiye hue sections hi dikhenge user ko.';
    }
  };
  roleSel.addEventListener('change', () => {
    if (roleSel.value === 'admin') {
      $$('#permGrid input[type="checkbox"]').forEach(c => { c.checked = true; c.disabled = true; });
      syncPermNote();
    } else {
      $$('#permGrid input[type="checkbox"]').forEach(c => { c.disabled = false; });
      syncPermNote();
    }
  });
  if (roleSel.value === 'admin') {
    $$('#permGrid input[type="checkbox"]').forEach(c => { c.checked = true; c.disabled = true; });
  }
  syncPermNote();
  $('#umSave').addEventListener('click', async () => {
    const err = $('#umErr');
    const payload = {
      full_name: $('#umName').value.trim(),
      role: $('#umRole').value,
      designation: $('#umDesig').value.trim(),
      is_signer: $('#umSigner').checked,
      signer_title: $('#umSignerTitle').value.trim(),
      permissions: $$('#permGrid input[type="checkbox"]').filter(c => c.checked).map(c => c.value),
      lifts: $$('#liftGrid input[type="checkbox"]').filter(c => c.checked).map(c => Number(c.value))
    };
    try {
      if (u) {
        await api(`/api/users/${u.id}`, { method: 'PUT', body: payload });
      } else {
        payload.username = $('#umUser').value.trim();
        payload.password = $('#umPass').value || 'user123';
        await api('/api/users', { method: 'POST', body: payload });
      }
      closeModal();
      toast('User saved');
      renderUsers($('#content'));
    } catch (e) { err.textContent = e.message; }
  });
}

async function renderSettings(el) {
  const s = await api('/api/settings');
  el.innerHTML = `
    <div class="settings-grid">
      <div class="panel">
        <h2>Branding &amp; General</h2>
        <label>Software / App name</label>
        <input id="stAppName" value="${esc(s.app_name || 'Cargo Lift Checklist')}">
        <label>Company name (reports &amp; Excel)</label>
        <input id="stCompany" value="${esc(s.company || '')}">
        <label>Report footer text</label>
        <input id="stFooter" value="${esc(s.footer_text || '')}">
        <label>Logo</label>
        <div class="logo-row">
          <img id="stLogoPrev" class="logo-prev" alt="logo" src="${esc(s.app_logo || '/img/logo-default.png')}">
          <input type="file" id="stLogoFile" accept="image/png,image/jpeg,image/gif,image/webp">
          ${s.app_logo ? '<button class="btn danger ghost" id="stLogoRm">Remove</button>' : ''}
        </div>
        <div class="chart-note">PNG/JPG recommended. Logo reports/Excel aur browser tab pe dikhta hai. Remove karne par default logo aa jata hai.</div>
        <div class="modal-actions"><button class="btn" id="stSave">Save Settings</button></div>
      </div>
      <div class="panel">
        <h2>Signature Defaults</h2>
        <div class="modal-row">
          <div><label>Inspection by</label><input id="stInsp" value="${esc(s.inspection_by_default || '')}"></div>
          <div><label>Inspector role</label><input id="stInspRole" value="${esc(s.inspection_role_default || '')}"></div>
        </div>
        <div class="modal-row">
          <div><label>Acknowledge by</label><input id="stAck" value="${esc(s.acknowledge_by_default || '')}"></div>
          <div><label>Manager role</label><input id="stAckRole" value="${esc(s.acknowledge_role_default || '')}"></div>
        </div>
      </div>
      <div class="panel">
        <h2>Data Backup &amp; Restore</h2>
        <p class="chart-note">Poora database (lifts, checkpoints, entries, settings, users) backup file me save hota hai. Restore se sab kuch wapas aa jaata hai.</p>
        <div class="modal-actions">
          <button class="btn" id="stBackup">Download Backup (.db)</button>
        </div>
        <hr class="soft">
        <label>Restore from backup file</label>
        <input type="file" id="stRestoreFile" accept=".db,.sqlite">
        <button class="btn ghost" id="stRestore">Restore Database</button>
        <div class="error" id="stRestoreMsg"></div>
      </div>
    </div>
  `;

  let logoData = s.app_logo || '';
  const preview = $('#stLogoPrev');
  $('#stLogoFile').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) return toast('Logo 1.5MB se bada hai', 'err');
    const reader = new FileReader();
    reader.onload = () => {
      logoData = reader.result;
      preview.src = logoData;
    };
    reader.readAsDataURL(file);
  });
  if ($('#stLogoRm')) $('#stLogoRm').addEventListener('click', () => {
    logoData = '';
    preview.src = '/img/logo-default.png';
    $('#stLogoRm').remove();
  });

  $('#stSave').addEventListener('click', async () => {
    try {
      await api('/api/settings', {
        method: 'PUT',
        body: {
          app_name: $('#stAppName').value.trim(),
          company: $('#stCompany').value.trim(),
          footer_text: $('#stFooter').value.trim(),
          app_logo: logoData,
          inspection_by_default: $('#stInsp').value.trim(),
          inspection_role_default: $('#stInspRole').value.trim(),
          acknowledge_by_default: $('#stAck').value.trim(),
          acknowledge_role_default: $('#stAckRole').value.trim()
        }
      });
      applyBranding();
      toast('Settings saved');
    } catch (e) { toast(e.message, 'err'); }
  });

  $('#stBackup').addEventListener('click', async () => {
    try {
      const res = await fetch('/api/backup', { headers: { Authorization: 'Bearer ' + token } });
      if (!res.ok) throw new Error((await res.json()).error || 'Backup failed');
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `cargo_lift_backup_${new Date().toISOString().slice(0, 10)}.db`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast('Backup downloaded');
    } catch (e) { toast(e.message, 'err'); }
  });

  $('#stRestore').addEventListener('click', async () => {
    const file = $('#stRestoreFile').files && $('#stRestoreFile').files[0];
    if (!file) return toast('Pehle backup file choose karo', 'err');
    if (!confirm('Are you SURE? Restore se current data overwrite hoga!' )) return;
    const msg = $('#stRestoreMsg');
    msg.textContent = 'Restoring...';
    try {
      const res = await fetch('/api/restore', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/octet-stream' },
        body: file
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Restore failed');
      msg.textContent = '';
      toast(data.message || 'Database restored');
    } catch (e) {
      msg.textContent = e.message;
    }
  });
}

$('#btnLogout').addEventListener('click', () => { hideSidebarForNavigation(); logout(); });
$('#btnChangePass').addEventListener('click', () => { hideSidebarForNavigation(); changePasswordFlow(); });
$('#sbToggle').addEventListener('click', toggleSidebar);
const sbOverlay = $('#sbOverlay');
if (sbOverlay) sbOverlay.addEventListener('click', () => setSidebarCollapsed(true));
if (document.addEventListener) {
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Escape' || e.key === 'Esc') && !document.body.classList.contains('sb-collapsed')) setSidebarCollapsed(true);
  });
}
let wasMobile = window.innerWidth <= 860;
window.addEventListener('resize', () => {
  const mobile = window.innerWidth <= 860;
  if (mobile && !wasMobile) setSidebarCollapsed(true);
  wasMobile = mobile;
});
setSidebarCollapsed(true);

async function applyBranding() {
  try {
    const res = await fetch('/api/meta');
    if (!res.ok) return;
    const meta = await res.json();
    if (meta.app_name) {
      $('#brandName').textContent = meta.app_name.toUpperCase();
      document.title = meta.app_name;
    }
    const src = meta.logo_src || '/img/logo-default.png';
    $('#brandLogo').innerHTML = `<img class="brand-logo" src="${esc(src)}" alt="">`;
    let icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.href = src;
    else {
      icon = document.createElement('link');
      icon.rel = 'icon';
      icon.type = 'image/png';
      icon.href = src;
      document.head.appendChild(icon);
    }
  } catch (e) { /* optional */ }
}

async function init() {
  // Never hit /api/auth/me without a token — that would produce a 401 in
  // the console on a fresh visit. Bounce straight to the login screen.
  if (!token || !user) { logout(); return; }
  try {
    const me = await api('/api/auth/me');
    user = me;
    localStorage.setItem(K_USER, JSON.stringify(me));
  } catch {
    logout();
    return;
  }
  const top = $('#topbarUser');
  const d = new Date();
  const today = d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  top.innerHTML = `<span class="top-date">${today}</span><b>${esc(user.full_name)}</b> &middot; ${esc(user.role)}`;
  const bs = $('#brandSub');
  if (bs) bs.textContent = `${user.full_name}${user.designation ? ' · ' + user.designation : ''}`;
  renderNav();
  route();
  applyBranding();
}

init();
