(() => {
  const ACCESS_KEY = 'yt_business_infoguias_access';
  const CONTACT_CAPTURED_KEY = 'gustavo_rodriguez_contact_captured';
  const config = window.YTBusinessNewsletter || {};
  const legal = window.YTBusinessLegal || {};
  const hasPrivacyLink = () => Boolean(config.privacyUrl || legal.enabled);

  const hasAccess = () =>
    localStorage.getItem(ACCESS_KEY) === 'true' ||
    localStorage.getItem(CONTACT_CAPTURED_KEY) === 'true';

  function showGate() {
    const gate = document.createElement('div');
    gate.className = 'access-gate';
    gate.innerHTML = `
      <div class="access-gate__card" role="dialog" aria-modal="true" aria-labelledby="access-title">
        <div class="access-gate__icon" aria-hidden="true">🔒</div>
        <div class="eyebrow">Recursos estratégicos</div>
        <h2 id="access-title">Accede a las infoguías</h2>
        <p>Comparte tu nombre y correo para consultar los recursos prácticos de Gustavo Rodriguez | Content Strategy.</p>
        <form class="access-gate__form" data-newsletter-form>
        <label for="access-name">Nombre completo</label>
           <input id="access-name" name="name" type="text" autocomplete="name" maxlength="100" required placeholder="Tu nombre completo">
        <label for="access-email">Correo electrónico</label>
           <input id="access-email" name="email" type="email" autocomplete="email" maxlength="254" required placeholder="tu@email.com">
          <div class="access-gate__honeypot" aria-hidden="true"><label for="access-website">No completar este campo</label><input id="access-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
          <label class="access-gate__consent"><input name="consent" type="checkbox" value="yes" required> Acepto recibir el newsletter por correo electrónico y he leído la <a data-newsletter-privacy href="#">política de privacidad</a>.</label>
           <button class="btn btn-primary" type="submit">Acceder a las infoguías <span aria-hidden="true">→</span></button>
           <p class="access-gate__privacy">Puedes cancelar tu suscripción en cualquier momento.</p>
          <p class="access-gate__message" role="status" aria-live="polite"></p>
        </form>
      </div>`;
    document.body.append(gate);
    document.body.classList.add('access-locked');

    const form = gate.querySelector('form');
    const message = gate.querySelector('.access-gate__message');

    window.initialiseNewsletterForms(gate);
    if (!config.enabled || !config.endpoint || !hasPrivacyLink()) {
      message.textContent = 'El acceso estará disponible cuando se habilite la suscripción.';
      return;
    }

    gate.querySelector('#access-name').focus();
    form.addEventListener('submit', (event) => {
      if (!form.checkValidity()) return;
      // Native POST deliberately follows n8n's current HTML response. Do not
      // grant local access before n8n has processed the request.
      localStorage.removeItem(ACCESS_KEY);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Keep the resources public until n8n and the privacy policy are ready;
    // a disabled integration must never collect or block visitors' data.
    if (config.enabled && config.endpoint && hasPrivacyLink() && !hasAccess()) showGate();
  });
})();
