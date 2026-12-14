const K_TOKEN = 'cargo_lift_token';
const K_USER = 'cargo_lift_user';
const K_ALERT = 'cargo_lift_alert_sig';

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

const form = document.getElementById('loginForm');
const errBox = document.getElementById('loginError');
const btn = document.getElementById('btn');

if (localStorage.getItem(K_TOKEN)) location.href = 'index.html';

/* ---------- live clock in the hero pane ---------- */
(function () {
  const t = document.getElementById('clockReadout');
  const d = document.getElementById('dateReadout');
  if (!t || !d) return;
  function tick() {
    const n = new Date();
    t.textContent = n.toLocaleTimeString([], { hour12: false });
    d.textContent = n.toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  }
  tick();
  setInterval(tick, 1000);
})();

/* ---------- branding from /api/meta ---------- */
(async () => {
  try {
    const res = await fetch('/api/meta');
    if (!res.ok) return;
    const meta = await res.json();

    const appName = meta.app_name || 'Cargo Lift Checklist';
    const company = meta.company || '';

    document.title = appName + ' · Sign in';

    const label = company || 'Preventive Maintenance Checklist';
    ['brandNameSide', 'brandNameMobile'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = appName;
    });
    ['brandLabelSide', 'brandLabelMobile'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = label;
    });

    const foot = document.getElementById('loginFoot');
    if (foot) foot.textContent = company ? company + ' · Authorized personnel only' : 'Default: admin / admin123';

    const src = meta.logo_src || '/img/logo-default.png';

    const icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.href = src;
  } catch (e) { /* branding optional */ }
})();

/* ---------- submit ---------- */
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errBox.textContent = '';
  btn.disabled = true;
  btn.textContent = 'Signing in…';
  const body = { username: form.username.value.trim(), password: form.password.value };
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    localStorage.setItem(K_TOKEN, data.token);
    localStorage.setItem(K_USER, JSON.stringify(data.user));
    location.href = 'index.html';
  } catch (err) {
    errBox.textContent = err.message;
    btn.disabled = false;
    btn.innerHTML = 'Sign in &rarr;';
  }
});
