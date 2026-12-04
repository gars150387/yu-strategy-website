(() => {
  const ACCESS_KEY = 'yt_business_infoguias_access';
  const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzW5ITxdQXjwfokN9bS67oqqHUaOKYS7p0Kq7GbBP_jJDIsTR_J86R0yivAuj09H19olA/exec';

  const hasAccess = () => localStorage.getItem(ACCESS_KEY) === 'true';

  function showGate() {
    const gate = document.createElement('div');
    gate.className = 'access-gate';
    gate.innerHTML = `
      <div class="access-gate__card" role="dialog" aria-modal="true" aria-labelledby="access-title">
        <div class="access-gate__icon" aria-hidden="true">🔒</div>
        <div class="eyebrow">Recursos estratégicos</div>
        <h2 id="access-title">Accede a las infoguías</h2>
        <p>Comparte tu nombre y correo para consultar los recursos prácticos de YT Business Studio.</p>
        <form class="access-gate__form" novalidate>
          <label for="access-name">Nombre completo</label>
          <input id="access-name" name="firstName" type="text" autocomplete="name" required placeholder="Tu nombre completo">
          <label for="access-email">Correo electrónico</label>
          <input id="access-email" name="email" type="email" autocomplete="email" required placeholder="tu@email.com">
          <button class="btn btn-primary" type="submit">Acceder a las infoguías <span aria-hidden="true">→</span></button>
          <p class="access-gate__privacy">Usaremos tus datos para enviarte recursos estratégicos sobre YouTube y negocio.</p>
          <p class="access-gate__message" role="status" aria-live="polite"></p>
        </form>
      </div>`;
    document.body.append(gate);
    document.body.classList.add('access-locked');

    const form = gate.querySelector('form');
    const name = gate.querySelector('#access-name');
    const email = gate.querySelector('#access-email');
    const button = gate.querySelector('button');
    const message = gate.querySelector('.access-gate__message');

    name.focus();
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const firstName = name.value.trim();
      const emailAddress = email.value.trim().toLowerCase();

      if (!firstName || !emailAddress || !email.checkValidity()) {
        message.textContent = 'Ingresa tu nombre y un correo válido para continuar.';
        message.className = 'access-gate__message is-error';
        return;
      }

      button.disabled = true;
      button.textContent = 'Dando acceso…';
      message.textContent = '';

      // no-cors is required by the Apps Script Web App. The original request is
      // still delivered; its opaque response cannot be inspected in the browser.
      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        body: new URLSearchParams({
          firstName,
          email: emailAddress,
          stage: 'Acceso a infoguías',
          monetization: 'Sin especificar'
        })
      }).then(() => {
        localStorage.setItem(ACCESS_KEY, 'true');
        gate.remove();
        document.body.classList.remove('access-locked');
      }).catch(() => {
        message.textContent = 'No pudimos procesar tu solicitud. Inténtalo de nuevo.';
        message.className = 'access-gate__message is-error';
        button.disabled = false;
        button.innerHTML = 'Acceder a las infoguías <span aria-hidden="true">→</span>';
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!hasAccess()) showGate();
  });
})();
