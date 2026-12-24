const $ = (id) => document.getElementById(id);
const FIELDS = ['contractAddress', 'x', 'launched', 'current', 'next'];

async function api(url, body) {
  let r;
  try {
    r = await fetch(`/admin/api/${url}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  } catch { throw { error: 'Could not reach the server. Check your connection and try again.' }; }
  const data = await r.json().catch(() => ({ error: 'The server did not answer properly. Try again in a minute.' }));
  if (!r.ok) throw { ...data, status: r.status };
  return data;
}
function clear() {
  for (const e of document.querySelectorAll('.error, [role=status]')) e.textContent = '';
  for (const e of document.querySelectorAll('[aria-invalid]')) e.removeAttribute('aria-invalid');
}
function fail(e, fallback) {
  if (e.status === 401 && !$('panel').hidden) { signedOut(); fallback = 'login-error'; }
  const known = FIELDS.includes(e.field);
  $(known ? `${e.field}-error` : fallback).textContent = e.error ?? 'Something went wrong in this page. Reload it and try again.';
  if (known) { $(e.field).setAttribute('aria-invalid', 'true'); $(e.field).focus(); }
  if (!e.error) console.error(e);
}
async function busy(button, work) {
  if (button.disabled) return;
  button.disabled = true;
  try { await work(); } finally { button.disabled = false; }
}
function signedOut() {
  clear();
  $('panel').hidden = $('logout').hidden = true;
  $('login').hidden = false;
  $('password').value = '';
  $('password').focus();
}
function fill({ site, temporaryPassword }) {
  $('contractAddress').value = site.contractAddress ?? '';
  $('x').value = site.xUrl ?? '';
  $('launched').checked = site.launched;
  $('temporary').hidden = !temporaryPassword;
  editing(true);
  $('login').hidden = true;
  $('panel').hidden = $('logout').hidden = false;
}
const editing = (on) => { $('site').hidden = !on; $('confirm').hidden = on; };
const draft = () => ({ contractAddress: $('contractAddress').value.trim(), x: $('x').value.trim(), launched: $('launched').checked });

$('login').addEventListener('submit', (ev) => {
  ev.preventDefault();
  clear();
  busy(ev.submitter ?? $('login').querySelector('button'), async () => {
    try { fill(await api('login', { password: $('password').value })); $('password').value = ''; $('contractAddress').focus(); } catch (e) { fail(e, 'login-error'); }
  });
});
$('logout').addEventListener('click', async () => { try { await api('logout', {}); } catch (e) { if (e.status !== 401) return fail(e, 'site-status'); } signedOut(); });

// The server checks the values before the review step too, so the review shows exactly what goes live.
let checked;
$('site').addEventListener('submit', (ev) => {
  ev.preventDefault();
  clear();
  busy($('review'), async () => {
    try {
      const d = draft();
      const v = await api('check', d);
      checked = d;
      $('c-ca').textContent = v.contractAddress ?? 'Not published yet';
      $('c-x').textContent = v.xUrl ?? 'Not published yet';
      $('c-launched').textContent = v.launched ? 'Launched on Robinhood Chain' : 'Not launched yet';
      editing(false);
      $('confirm').focus();
    } catch (e) { fail(e, 'site-status'); }
  });
});
$('back').addEventListener('click', () => { editing(true); $('contractAddress').focus(); });
$('publish').addEventListener('click', () => busy($('publish'), async () => {
  clear();
  try { fill(await api('site', checked)); $('site-status').textContent = 'Published. The website shows it now.'; $('review').focus(); } catch (e) { fail(e, 'confirm-error'); }
}));
$('change').addEventListener('submit', (ev) => {
  ev.preventDefault();
  clear();
  busy(ev.submitter ?? $('change').querySelector('button'), async () => {
    try {
      const s = await api('password', { current: $('current').value, next: $('next').value });
      $('temporary').hidden = !s.temporaryPassword;
      $('change').reset();
      $('change-status').textContent = 'Password changed. Other devices were signed out.';
    } catch (e) { fail(e, 'change-status'); }
  });
});

try { fill(await api('state')); } catch (e) { signedOut(); if (e.status !== 401) fail(e, 'login-error'); }
