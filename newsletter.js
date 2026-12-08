(() => {
  const config = window.YTBusinessNewsletter || {};
  const legal = window.YTBusinessLegal || {};
  const CONTACT_CAPTURED_KEY = 'gustavo_rodriguez_contact_captured';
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
    const privacyUrl = config.privacyUrl ||
      (window.YTBusinessLegalLinks
        ? window.YTBusinessLegalLinks.getLegalUrl('privacy')
        : '');
    if (privacyLink && privacyUrl) {
      privacyLink.href = privacyUrl;
      privacyLink.target = '_blank';
      privacyLink.rel = 'noopener noreferrer';
    }
    if (!config.enabled || !config.endpoint || !privacyUrl) {
      submit.disabled = true;
      messageFor(form, 'La suscripción estará disponible próximamente.');
      return;
    }

    form.action = config.endpoint;
    form.method = 'POST';
    form.enctype = 'application/x-www-form-urlencoded';
    if (localStorage.getItem(CONTACT_CAPTURED_KEY) === 'true') {
      form.querySelectorAll('input').forEach((field) => { field.disabled = true; });
      submit.disabled = true;
      messageFor(form, 'Ya recibimos tus datos. Gracias por tu interés.');
      return;
    }

    let isSubmitting = false;

    const updateSubmitState = () => {
      const isValid = Boolean(
        name.value.trim() &&
        name.value.trim().length <= 100 &&
        email.value.trim().length <= 254 &&
        email.validity.valid &&
        consent.checked
      );
      submit.disabled = isSubmitting || !isValid;
    };

    submit.disabled = true;
    name.addEventListener('input', updateSubmitState);
    email.addEventListener('input', updateSubmitState);
    consent.addEventListener('change', updateSubmitState);

    form.addEventListener('submit', (event) => {
      const cleanName = name.value.trim();
      const cleanEmail = email.value.trim().toLowerCase();
      if (isSubmitting || !cleanName || cleanName.length > 100 || !email.validity.valid || cleanEmail.length > 254 || !consent.checked) {
        event.preventDefault();
        messageFor(form, 'Revisa tu nombre, correo y consentimiento para continuar.', true);
        updateSubmitState();
        return;
      }
      name.value = cleanName;
      email.value = cleanEmail;
      isSubmitting = true;
      localStorage.setItem(CONTACT_CAPTURED_KEY, 'true');
      submit.disabled = true;
      submit.textContent = 'Enviando…';
    });
  }

  window.initialiseNewsletterForms = (root = document) =>
    root.querySelectorAll('[data-newsletter-form]').forEach(initialise);

  document.addEventListener('DOMContentLoaded', () => window.initialiseNewsletterForms());
})();
