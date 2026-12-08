# YT Business Studio

Landing page for a YouTube business strategy service. It presents the strategic method, monetization models, service offers, a quick diagnostic form, and a WhatsApp contact CTA for consultancies and advisory sessions.

## Quick path

1. Open `index.html` in a browser.
2. Review the landing page sections and responsive layout.
3. Replace the WhatsApp placeholder number before publishing.

## Local preview

You can open the site directly because it is a static HTML page:

```powershell
start index.html
```

Or use a local static server / Live Server extension if you want browser auto-refresh while editing.

## What is included

| Area | Details |
|------|---------|
| Main page | Single-file static landing page in `index.html` |
| Ticker | Continuous horizontal ticker without a visible gap |
| YouTube channels | Own-channel episodes and client podcast work showcased as proof of strategy |
| Lead capture | Quick diagnostic form with an in-page recommendation |
| WhatsApp CTA | Dedicated section for consultancies and advisory conversations |
| Infoguias | Biblioteca HTML con acceso tras capturar nombre y correo, páginas individuales y PDF opcionales |
| Newsletter | Formularios reutilizables en la página principal, footer e infoguías, preparados para n8n/MailerLite |
| Responsive layout | Mobile-friendly grid changes through CSS media queries |

## Newsletter y captación

La captación usa un formulario HTML nativo hacia el gateway de n8n; el frontend nunca contiene credenciales de MailerLite, IDs de grupo ni tokens.

- Configuración pública: `newsletter-config.js`.
- Comportamiento y validaciones: `newsletter.js`.
- Endpoint configurado: `https://invoxia.cc/webhook/subscribe/website`.
- Método al habilitarse: `POST` con `application/x-www-form-urlencoded` y los campos `name`, `email`, `consent=yes` y `website` (honeypot).

La integración se configura mediante los archivos públicos `newsletter-config.js` y `legal-config.js`; este proyecto estático no usa Vite ni carga archivos `.env` en el navegador.

Configuración activa:

- Newsletter: `enabled: true`, con el endpoint de producción n8n.
- Legal Hub: `enabled: true`, producto `portfolio` e idioma `es`.

Antes de cualquier cambio de producción, comprobar el double opt-in, datos inválidos, duplicados y bajas en un entorno controlado.

El formulario sigue la respuesta HTML actual de n8n mediante una navegación normal; no usa `fetch` ni `no-cors`. Una experiencia asíncrona requiere primero un contrato JSON y CORS aprobados en n8n.

## Before publishing

- [ ] Replace `https://wa.me/000000000000` with the real WhatsApp number in international format.
- [ ] Confirm all CTA links point to the intended sections.
- [ ] Test desktop and mobile viewport sizes.
- [ ] Update the footer name if `nombre de trabajo` should be replaced.

## WhatsApp number format

Use the international number without `+`, spaces, or hyphens.

Example:

```html
https://wa.me/573001234567
```
