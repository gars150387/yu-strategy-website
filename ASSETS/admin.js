const app = document.getElementById('app');
const request = async (path, options = {}) => {
  const response = await fetch(path, { credentials: 'same-origin', headers: { 'content-type': 'application/json', ...(options.headers ?? {}) }, ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la operación');
  return data;
};
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const formatDate = (value) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
const state = {};

function options(items, label) { return items.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(label(item))}</option>`).join(''); }
function list(items, render, empty) { return items.length ? `<div class="stack">${items.map(render).join('')}</div>` : `<p class="empty">${empty}</p>`; }
function formData(form) { return Object.fromEntries(new FormData(form)); }

async function load() {
  app.innerHTML = '<p class="loading">Cargando administración…</p>';
  try {
    const session = await request('/api/auth/session');
    if (session.user.role !== 'admin') throw new Error('Se requieren permisos de administrador');
    Object.assign(state, await loadData());
    render();
  } catch (error) {
    app.innerHTML = `<section class="card"><h1>Acceso restringido</h1><p class="error">${escapeHtml(error.message)}</p><a class="btn" href="/members/dashboard">Volver al panel</a></section>`;
  }
}

async function loadData() {
  const [members, plans, meetings, resources, billingEvents, auditEvents] = await Promise.all([
    request('/api/admin/members'), request('/api/admin/plans'), request('/api/admin/meetings'), request('/api/admin/resources'), request('/api/admin/billing-events'), request('/api/admin/audit-events')
  ]);
  return { members: members.users, plans: plans.plans, meetings: meetings.meetings, resources: resources.resources, billingEvents: billingEvents.billingEvents, auditEvents: auditEvents.auditEvents };
}

function render() {
  app.innerHTML = `<h1>Administración</h1>
    <div class="grid"><section class="card"><h2>Miembros</h2>${list(state.members, (user) => `<article class="item"><div><h3>${escapeHtml(user.name)}</h3><p class="muted">${escapeHtml(user.email)} · ${escapeHtml(user.status || 'Sin membresía')}</p></div><button class="secondary" data-revoke="${escapeHtml(user.id)}">Cerrar sesiones</button></article>`, 'No hay miembros para mostrar.')}</section>
    <section class="card"><h2>Planes</h2>${list(state.plans, (plan) => `<article class="item"><div><h3>${escapeHtml(plan.name)}</h3><p class="muted">${escapeHtml(plan.billing_interval)} · ${plan.is_active ? 'Activo' : 'Inactivo'}</p></div></article>`, 'No hay planes configurados.')}<form id="planForm"><h3>Crear plan</h3><label>Nombre<input name="name" required></label><label>Descripción<input name="description" required></label><label>ID de producto Stripe<input name="stripeProductId" required></label><label>ID de precio Stripe<input name="stripePriceId" required></label><label>Periodo<select name="billingInterval"><option value="month">Mensual</option><option value="year">Anual</option></select></label><button>Crear plan</button></form></section></div>
    <h2 class="section-title">Reuniones</h2><div class="grid"><section class="card"><h2>Programadas</h2>${list(state.meetings, (meeting) => `<article class="item"><div><h3>${escapeHtml(meeting.title)}</h3><p class="muted">${formatDate(meeting.start_time)} · ${meeting.duration_minutes} min · ${escapeHtml(meeting.meeting_status)}</p><form class="grantForm" data-meeting="${escapeHtml(meeting.id)}"><label>Dar acceso a<select name="target" required><option value="">Selecciona un destino</option><optgroup label="Planes">${options(state.plans, (plan) => plan.name).replaceAll('value="', 'value="plan:')}</optgroup><optgroup label="Miembros">${options(state.members, (member) => `${member.name} (${member.email})`).replaceAll('value="', 'value="user:')}</optgroup></select></label><button class="secondary">Asignar acceso</button></form></div></article>`, 'No hay reuniones registradas.')}</section>
    <section class="card"><h2>Programar reunión</h2><form id="meetingForm"><label>Título<input name="title" required></label><label>Descripción<input name="description"></label><label>Inicio<input type="datetime-local" name="startIso" required></label><label>Duración (min)<input type="number" min="1" name="durationMinutes" required></label><label>Zona horaria<input name="timezone" value="UTC" required></label><button>Programar</button></form></section></div>
    <h2 class="section-title">Recursos</h2><div class="grid"><section class="card">${list(state.resources, (resource) => `<article class="item"><div><h3>${escapeHtml(resource.title)}</h3><p class="muted">${escapeHtml(resource.plan_name)} · ${escapeHtml(resource.resource_type)}</p></div></article>`, 'No hay recursos publicados.')}</section>
    <section class="card"><h2>Publicar recurso</h2><form id="resourceForm"><label>Título<input name="title" required></label><label>Descripción<input name="description"></label><label>Tipo<input name="resourceType" placeholder="PDF, enlace, vídeo…" required></label><label>URL protegida<input type="url" name="resourceUrl" required></label><label>Plan<select name="planId" required><option value="">Selecciona un plan</option>${options(state.plans, (plan) => plan.name)}</select></label><button>Publicar recurso</button></form></section></div>
    <h2 class="section-title">Operación</h2><div class="grid"><section class="card"><h2>Eventos de Stripe</h2>${list(state.billingEvents, (event) => `<article class="item"><div><h3>${escapeHtml(event.event_type)}</h3><p class="muted">${escapeHtml(event.processing_status)} · ${formatDate(event.created_at)}</p></div></article>`, 'No hay eventos de facturación.')}</section><section class="card"><h2>Auditoría</h2>${list(state.auditEvents, (event) => `<article class="item"><div><h3>${escapeHtml(event.action)}</h3><p class="muted">${escapeHtml(event.actor_email || 'Sistema')} · ${formatDate(event.created_at)}</p></div></article>`, 'No hay acciones registradas.')}</section></div>`;
  document.querySelectorAll('[data-revoke]').forEach((button) => button.addEventListener('click', () => submit('/api/admin/members/revoke', { userId: button.dataset.revoke })));
  document.querySelectorAll('.grantForm').forEach((form) => form.addEventListener('submit', (event) => grant(event, form.dataset.meeting)));
  document.getElementById('planForm').addEventListener('submit', (event) => submitForm(event, '/api/admin/plans'));
  document.getElementById('meetingForm').addEventListener('submit', (event) => {
    const data = formData(event.currentTarget); data.startIso = new Date(data.startIso).toISOString(); data.durationMinutes = Number(data.durationMinutes);
    event.preventDefault(); submit('/api/admin/meetings', data);
  });
  document.getElementById('resourceForm').addEventListener('submit', (event) => submitForm(event, '/api/admin/resources'));
}

async function submitForm(event, path) { event.preventDefault(); await submit(path, formData(event.currentTarget)); }
async function submit(path, body) {
  try { await request(path, { method: 'POST', body: JSON.stringify(body) }); Object.assign(state, await loadData()); render(); }
  catch (error) { alert(error.message); }
}
async function grant(event, meetingId) {
  event.preventDefault();
  const [kind, id] = new FormData(event.currentTarget).get('target').split(':');
  if (!id) return;
  await submit(`/api/admin/meetings/grant?meetingId=${encodeURIComponent(meetingId)}`, kind === 'plan' ? { planId: id } : { userId: id });
}
load();
