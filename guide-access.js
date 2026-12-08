(() => {
  const ACCESS_KEY = 'yt_business_infoguias_access';
  const CONTACT_CAPTURED_KEY = 'gustavo_rodriguez_contact_captured';

  function openGate() {
    const gate = document.createElement('div');
    gate.className = 'guide-modal-overlay';
    gate.innerHTML = `
      <div class="guide-modal" role="dialog" aria-modal="true" aria-labelledby="guide-access-title">
        <div class="guide-modal-header">
          <div class="eyebrow">Infoguías</div>
          <h3 id="guide-access-title">Accede a todas las infoguías</h3>
          <p>Déjanos tus datos para recibir recursos y actualizaciones sobre estrategia de contenido.</p>
        </div>
        <form class="guide-modal-form" data-newsletter-form>
          <div class="guide-form-field"><label for="guide-access-name">Nombre</label><input id="guide-access-name" name="name" type="text" autocomplete="given-name" maxlength="100" required placeholder="Tu nombre"></div>
          <div class="guide-form-field"><label for="guide-access-email">Correo electrónico</label><input id="guide-access-email" name="email" type="email" autocomplete="email" maxlength="254" required placeholder="Tu correo electrónico"></div>
          <div class="newsletter-honeypot" aria-hidden="true"><input name="website" type="text" tabindex="-1" autocomplete="off"></div>
          <label class="newsletter-consent"><input name="consent" type="checkbox" value="yes" required><span>Acepto recibir comunicaciones por correo electrónico y he leído la <a href="mailto:info@invoxia.cc" data-newsletter-privacy>política de privacidad</a>.</span></label>
          <p class="guide-form-privacy">Responsable: Gustavo Adolfo Rodriguez Santeliz. Finalidad: gestionar tu suscripción y enviarte comunicaciones por correo electrónico.</p>
          <button class="btn btn-primary guide-form-submit" type="submit">Acceder a las infoguías</button>
          <p class="guide-form-message" data-newsletter-message role="status" aria-live="polite"></p>
        </form>
      </div>`;
    document.body.append(gate);
    window.initialiseNewsletterForms(gate);
    gate.querySelector('form').addEventListener('submit', (event) => {
      if (event.defaultPrevented || !event.currentTarget.checkValidity()) return;
      localStorage.setItem(ACCESS_KEY, 'true');
    });
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-guides-access]');
    if (!link || localStorage.getItem(ACCESS_KEY) === 'true' || localStorage.getItem(CONTACT_CAPTURED_KEY) === 'true') return;
    event.preventDefault();
    openGate();
  });
})();
