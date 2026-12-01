import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('member dashboard shell is private-looking, responsive and accessible', async () => {
  const html = await readFile(new URL('../members/dashboard/index.html', import.meta.url), 'utf8');
  assert.match(html, /<main id="app" aria-live="polite" tabindex="-1">/);
  assert.match(html, /members.css/);
  assert.match(html, /members.js/);
});

test('member pages expose sessions, resources, billing and account views', async () => {
  for (const page of ['sessions', 'resources', 'billing', 'account']) {
    const html = await readFile(new URL(`../members/${page}/index.html`, import.meta.url), 'utf8');
    assert.match(html, /<main id="app" aria-live="polite" tabindex="-1">/);
    assert.match(html, /members\.js/);
  }
});

test('admin dashboard is an accessible private application shell', async () => {
  const html = await readFile(new URL('../admin/memberships/index.html', import.meta.url), 'utf8');
  assert.match(html, /<main id="app" aria-live="polite" tabindex="-1">/);
  assert.match(html, /admin\.js/);
});
