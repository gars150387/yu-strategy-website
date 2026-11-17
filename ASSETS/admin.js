const app = document.getElementById('app');
async function request(path, options = {}) {
  const response = await fetch(path, { credentials: 'same-origin', headers: { 'content-type': 'application/json', ...(options.headers ?? {}) }, ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la operación');
  return data;
}
async function load() {
  app.innerHTML = '<p class="loading">Cargando administración…</p>';
  try {
    const session = await request('/api/auth/session');
    if (session.user.role !== 'admin') throw new Error('Se requieren permisos de administrador');
    const members = await request('/api/admin/members');
    app.innerHTML = `<h1>Membresías</h1><div class="grid"><section class="card"><h2>Miembros</h2><div id="members"><p class="empty">No hay miembros para mostrar.</p></div></section><section class="card"><h2>Operación</h2><p class="muted">Las reuniones, planes y recursos se gestionan en el panel administrativo completo.</p></section></div>`;
    document.getElementById('members').innerHTML = members.users.map((user) => `<p><strong>${escapeHtml(user.name)}</strong><br><span class="muted">${escapeHtml(user.email)} · ${escapeHtml(user.role)}</span></p>`).join('') || '<p class="empty">No hay miembros para mostrar.</p>';
  } catch (error) {
    app.innerHTML = `<section class="card"><h1>Acceso restringido</h1><p class="error">${escapeHtml(error.message)}</p><a class="btn" href="/members/dashboard">Volver al panel</a></section>`;
  }
}
function escapeHtml(value) { const node = document.createElement('span'); node.textContent = String(value ?? ''); return node.innerHTML; }
load();
