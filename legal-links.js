(() => {
  const config = window.YTBusinessLegal || {};

  function getLegalUrl(section, language = config.language || 'es') {
    const url = new URL(config.baseUrl);
    url.searchParams.set('section', section);
    url.searchParams.set('lang', language === 'en' ? 'en' : 'es');
    if (config.productId) url.searchParams.set('product', config.productId);
    return url.toString();
  }

  function initialiseLegalLinks(root = document) {
    root.querySelectorAll('[data-legal-section]').forEach((link) => {
      if (!config.enabled) {
        link.href = `mailto:${config.contactEmail}`;
        link.removeAttribute('target');
        link.removeAttribute('rel');
        return;
      }
      link.href = getLegalUrl(link.dataset.legalSection, link.dataset.legalLanguage);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    });
  }

  window.YTBusinessLegalLinks = { getLegalUrl, initialiseLegalLinks };
  document.addEventListener('DOMContentLoaded', () => initialiseLegalLinks());
})();
