(() => {
  const config = window.YTBusinessNewsletter || {};
  let formSequence = 0;

  function messageFor(form, text, isError = false) {
    const message = form.querySelector('[data-newsletter-message]');
    if (!message) return;
    message.textContent = text;
    message.classList.toggle('is-error', isError);
  }

  function initialise(form) {
    if (form.dataset.newsletterReady) return;
    form.dataset.newsletterReady = 'true';
    const suffix = ++formSequence;
    const name = form.querySelector('[name="name"]');
    const email = form.querySelector('[name="email"]');
    const consent = form.querySelector('[name="consent"]');
    const submit = form.querySelector('[type="submit"]');
    const privacyLink = form.querySelector('[data-newsletter-privacy]');

    [name, email].forEach((field) => {
      if (!field) return;
      const previousId = field.id;
      field.id = `${field.name === 'name' ? 'newsletter-name' : 'newsletter-email'}-${suffix}`;
      const label = form.querySelector(`label[for="${previousId}"]`);
      if (label) label.htmlFor = field.id;
    });
    if (privacyLink && config.privacyUrl) privacyLink.href = config.privacyUrl;
    if (!config.enabled || !config.endpoint || !config.privacyUrl) {
      submit.disabled = true;
      messageFor(form, 'La suscripción estará disponible próximamente.');
      return;
    }

    form.action = config.endpoint;
    form.method = 'POST';
    form.addEventListener('submit', (event) => {
      const cleanName = name.value.trim();
      const cleanEmail = email.value.trim().toLowerCase();
      if (!cleanName || cleanName.length > 100 || !email.validity.valid || cleanEmail.length > 254 || !consent.checked) {
        event.preventDefault();
        messageFor(form, 'Revisa tu nombre, correo y consentimiento para continuar.', true);
        return;
      }
      name.value = cleanName;
      email.value = cleanEmail;
      submit.disabled = true;
      submit.textContent = 'Enviando…';
    });
  }

  window.initialiseNewsletterForms = (root = document) =>
    root.querySelectorAll('[data-newsletter-form]').forEach(initialise);

  document.addEventListener('DOMContentLoaded', () => window.initialiseNewsletterForms());
})();
