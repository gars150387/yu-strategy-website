const app = document.getElementById('app');
const api = async (path, options = {}) => {
  const response = await fetch(path, { credentials: 'same-origin', headers: { 'content-type': 'application/json', ...(options.headers ?? {}) }, ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la operación');
  return data;
};

const state = { session: null, subscription: null, meetings: [], resources: [], plans: [] };
const formatDate = (value) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'No disponible';
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const page = () => location.pathname.split('/').filter(Boolean).pop() || 'dashboard';
const membershipStatus = () => state.subscription?.status === 'active' ? 'Activa' : state.subscription ? 'Pendiente de pago' : 'Sin membresía';
function render(html) { app.innerHTML = html; }

async function loadSession() {
  render('<p class="loading">Cargando tu cuenta…</p>');
  try {
    state.session = await api('/api/auth/session');
    const [subscription, meetings, resources, plans] = await Promise.all([
      api('/api/billing/subscription'), api('/api/members/meetings'), api('/api/members/resources'), api('/api/billing/plans')
    ]);
    state.subscription = subscription.subscription;
    state.meetings = meetings.meetings;
    state.resources = resources.resources;
    state.plans = plans.plans;
    renderMemberPage();
  } catch (error) {
    render(`<section class="card"><h2>Inicia sesión</h2><p class="muted">${escapeHtml(error.message)}</p><form id="loginForm"><label>Email<input type="email" name="email" autocomplete="email" required></label><label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label><button>Entrar</button></form><p class="error" id="loginError" hidden></p></section>`);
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

function renderMemberPage() {
  const renderers = { dashboard: renderDashboard, sessions: renderSessions, resources: renderResources, billing: renderBilling, account: renderAccount };
  (renderers[page()] ?? renderDashboard)();
}

function renderDashboard() {
  const nextMeeting = state.meetings.find((meeting) => Date.parse(meeting.start_time) >= Date.now());
  render(`<h1>Hola, ${escapeHtml(state.session.user.name)}</h1><div class="grid"><section class="card"><span class="muted">Membresía</span><h2 class="status">${membershipStatus()}</h2><p class="muted">${state.subscription ? `Próximo cobro: ${formatDate(state.subscription.current_period_end)}` : 'Elige un plan para empezar.'}</p><a class="btn" href="/members/billing">Ver facturación</a></section><section class="card"><span class="muted">Próxima sesión</span><h2>${nextMeeting ? escapeHtml(nextMeeting.title) : 'Todavía no hay sesiones'}</h2><p class="muted">${nextMeeting ? formatDate(nextMeeting.start_time) : 'Te avisaremos cuando haya una sesión disponible.'}</p><a class="btn" href="/members/sessions">Ver sesiones</a></section><section class="card"><span class="muted">Recursos</span><h2>${state.resources.length}</h2><p class="muted">Materiales disponibles para tu plan.</p><a class="btn" href="/members/resources">Explorar recursos</a></section></div>`);
}

function renderSessions() {
  const now = Date.now();
  const upcoming = state.meetings.filter((meeting) => Date.parse(meeting.start_time) >= now);
  const past = state.meetings.filter((meeting) => Date.parse(meeting.start_time) < now);
  const meetingList = (meetings, empty, canJoin) => meetings.length ? `<div class="stack">${meetings.map((meeting) => `<article class="item"><div><h3>${escapeHtml(meeting.title)}</h3><p class="muted">${formatDate(meeting.start_time)} · ${meeting.duration_minutes} min · ${escapeHtml(meeting.timezone)}</p>${meeting.description ? `<p>${escapeHtml(meeting.description)}</p>` : ''}</div>${canJoin ? `<button data-join="${escapeHtml(meeting.id)}">Unirme a Zoom</button>` : ''}</article>`).join('')}</div>` : `<p class="empty">${empty}</p>`;
  render(`<h1>Mis sesiones</h1><section class="card"><h2>Próximas</h2>${meetingList(upcoming, 'No tienes sesiones próximas.', true)}</section><h2 class="section-title">Sesiones anteriores</h2><section class="card">${meetingList(past, 'Las sesiones realizadas aparecerán aquí.', false)}</section>`);
  document.querySelectorAll('[data-join]').forEach((button) => button.addEventListener('click', () => joinMeeting(button)));
}

function renderResources() {
  render(`<h1>Recursos</h1><section class="card">${state.resources.length ? `<div class="stack">${state.resources.map((resource) => `<article class="item"><div><h2>${escapeHtml(resource.title)}</h2><p class="muted">${escapeHtml(resource.description || 'Material exclusivo para miembros.')}</p><p class="muted">${escapeHtml(resource.resource_type)}</p></div><button data-resource="${escapeHtml(resource.id)}">Abrir recurso</button></article>`).join('')}</div>` : '<p class="empty">No hay recursos disponibles para tu membresía todavía.</p>'}</section>`);
  document.querySelectorAll('[data-resource]').forEach((button) => button.addEventListener('click', () => openResource(button)));
}

function renderBilling() {
  const subscription = state.subscription;
  const activePlan = subscription && state.plans.find((plan) => plan.id === subscription.plan_id);
  const plans = state.plans.map((plan) => `<article class="card plan"><h2>${escapeHtml(plan.name)}</h2><p class="muted">${escapeHtml(plan.description)}</p><button data-plan="${escapeHtml(plan.id)}">${subscription ? 'Cambiar o gestionar plan' : 'Elegir este plan'}</button></article>`).join('');
  render(`<h1>Facturación</h1>${new URLSearchParams(location.search).get('checkout') === 'success' ? '<p class="notice">Recibimos tu solicitud. Tu acceso se activará cuando Stripe confirme el pago.</p>' : ''}<section class="card"><h2>Tu membresía</h2><p><strong>${activePlan ? escapeHtml(activePlan.name) : membershipStatus()}</strong></p><p class="muted">${subscription ? `Estado: ${escapeHtml(subscription.status)} · Vigencia hasta ${formatDate(subscription.current_period_end)}` : 'Aún no tienes una suscripción.'}</p>${subscription ? '<button class="secondary" id="portal">Administrar facturación</button>' : ''}</section><h2 class="section-title">${subscription ? 'Planes disponibles' : 'Elige tu plan'}</h2><div class="grid">${plans || '<p class="empty">Los planes no están disponibles en este momento.</p>'}</div>`);
  document.querySelectorAll('[data-plan]').forEach((button) => button.addEventListener('click', () => beginCheckout(button.dataset.plan)));
  document.getElementById('portal')?.addEventListener('click', openPortal);
}

function renderAccount() {
  const user = state.session.user;
  render(`<h1>Mi cuenta</h1><section class="card"><div class="account-list"><div><span>Nombre</span><strong>${escapeHtml(user.name)}</strong></div><div><span>Email</span><strong>${escapeHtml(user.email)}</strong></div><div><span>Rol</span><strong>${escapeHtml(user.role)}</strong></div></div><div class="actions"><button class="secondary" id="logout">Cerrar sesión</button></div></section>`);
  document.getElementById('logout').addEventListener('click', async () => { await api('/api/auth/logout', { method: 'POST' }); await loadSession(); });
}

async function joinMeeting(button) {
  button.disabled = true;
  try {
    const result = await api(`/api/members/meetings/${encodeURIComponent(button.dataset.join)}`, { method: 'POST' });
    window.location.assign(result.externalUrl);
  } catch (error) {
    button.disabled = false;
    button.textContent = error.message;
  }
}

async function openResource(button) {
  button.disabled = true;
  try {
    const { resource } = await api(`/api/members/resources/open?id=${encodeURIComponent(button.dataset.resource)}`);
    window.open(resource.externalUrl, '_blank', 'noopener,noreferrer');
    button.disabled = false;
  } catch (error) {
    button.disabled = false;
    button.textContent = error.message;
  }
}

async function beginCheckout(planId) {
  try {
    const { url } = await api('/api/billing/checkout', { method: 'POST', body: JSON.stringify({ planId }) });
    window.location.assign(url);
  } catch (error) {
    render(`<section class="card"><h1>No pudimos iniciar el pago</h1><p class="error">${escapeHtml(error.message)}</p><a class="btn" href="/members/billing">Volver a facturación</a></section>`);
  }
}

async function openPortal() {
  try {
    const { url } = await api('/api/billing/portal', { method: 'POST', body: '{}' });
    window.location.assign(url);
  } catch (error) {
    alert(error.message);
  }
}

loadSession();
