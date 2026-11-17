const app = document.getElementById('app');
const api = async (path, options = {}) => {
  const response = await fetch(path, { credentials: 'same-origin', headers: { 'content-type': 'application/json', ...(options.headers ?? {}) }, ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la operación');
  return data;
};

const state = { session: null, subscription: null, meetings: [] };

function render(html) { app.innerHTML = html; }

function shell(content) {
  render(`<div class="grid"><section class="card"><h2>Resumen</h2>${content}</section><section class="card"><h2>Accesos</h2><p class="muted">Usa tu cuenta para consultar membresía, sesiones y facturación.</p></section></div>`);
}

async function loadSession() {
  render('<p class="loading">Cargando tu cuenta…</p>');
  try {
    state.session = await api('/api/auth/session');
    const subscription = await api('/api/billing/subscription');
    state.subscription = subscription.subscription;
    const meetings = await api('/meetings/authorized');
    state.meetings = meetings.meetings;
    renderDashboard();
  } catch (error) {
    render(`<section class="card"><h2>Inicia sesión</h2><p class="muted">${error.message}</p><form id="loginForm"><label>Email<input type="email" name="email" autocomplete="email" required></label><label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label><button>Entrar</button></form><p class="error" id="loginError" hidden></p></section>`);
    document.getElementById('loginForm').addEventListener('submit', login);
  }
}

async function login(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  try {
    await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
    await loadSession();
  } catch (error) {
    const message = document.getElementById('loginError');
    message.textContent = error.message; message.hidden = false; button.disabled = false;
  }
}

function renderDashboard() {
  const subscription = state.subscription;
  const nextMeeting = state.meetings[0];
  shell(`<div class="grid"><div><span class="muted">Membresía</span><strong>${subscription ? 'Activa' : 'Sin membresía'}</strong><p class="muted">${subscription ? `Próximo cobro: ${subscription.current_period_end ? new Date(subscription.current_period_end).toLocaleString() : 'no disponible'}` : 'Elige un plan para comenzar.'}</p></div><div><span class="muted">Próxima sesión</span><strong>${nextMeeting ? new Date(nextMeeting.start_time).toLocaleString() : 'Todavía no hay sesiones'}</strong></div></div><div class="actions"><a class="btn" href="/members/dashboard">Ver mis sesiones</a><button class="secondary" id="logout">Cerrar sesión</button></div>`);
  document.getElementById('logout').addEventListener('click', async () => { await api('/api/auth/logout', { method: 'POST' }); await loadSession(); });
}

loadSession();
