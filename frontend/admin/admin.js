const root = document.querySelector('#admin-app');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let adminSignedIn = false;
let adminNotifications = [];

async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed.');
  return result;
}

function adminNotificationWidget(notifications = adminNotifications) {
  const unread = notifications.filter(item => !item.read).length;
  const items = notifications.length ? `<div class="notification-list">${notifications.map(item => `<div class="notice ${item.read ? 'read' : 'unread'}"><span class="notice-dot"></span><div class="notice-text">${esc(item.message)}<div class="notice-time">${esc(new Date(item.createdAt).toLocaleString())}</div></div>${item.read ? '' : `<button class="mark-read" data-admin-read="${esc(item.id)}">Mark read</button>`}</div>`).join('')}</div>` : '<div class="notification-empty"><strong>You’re all caught up</strong><p>New clinic submissions and updates will appear here.</p></div>';
  return `<div class="notification-menu-wrap" id="ops-notification-menu"><button class="notification-button" id="ops-notification-button" aria-label="Notifications${unread ? `, ${unread} unread` : ''}" aria-expanded="false" aria-controls="ops-notification-popover" title="Notifications"><svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>${unread ? `<span class="notification-badge">${unread > 9 ? '9+' : unread}</span>` : ''}</button><div class="notification-popover" id="ops-notification-popover" hidden><div class="popover-heading"><strong>Notifications</strong><span>${unread} unread</span></div>${items}</div></div>`;
}

function header(signedIn = false) {
  return `<header class="ops-header"><div class="ops-brand"><span class="ops-brand-mark">+</span> CarePath <span class="ops-label">Operations</span></div>${signedIn ? `<div class="ops-header-actions">${adminNotificationWidget()}<button class="quiet" id="ops-logout">Sign out</button></div>` : ''}</header>`;
}

async function renderLogin(message = '') {
  let credentials = window.CarePathAdminDemo || {};
  if (!credentials.email || !credentials.password) {
    try { credentials = await api('/api/demo-login-credentials?role=admin'); } catch {}
  }
  root.innerHTML = `${header()}<section class="ops-login-card"><div class="ops-label">RESTRICTED ACCESS</div><h1>Administrator sign in</h1><p>Use the CarePath operations account to review clinic verification submissions.</p><form class="ops-form" id="ops-login-form"><div class="field"><label for="ops-email">Administrator email</label><input id="ops-email" name="email" type="email" autocomplete="username" value="${esc(credentials.email || '')}" required></div><div class="field"><label for="ops-password">Password</label><input id="ops-password" name="password" type="password" autocomplete="current-password" value="${esc(credentials.password || '')}" required></div>${message ? `<div class="ops-error" role="alert">${esc(message)}</div>` : ''}<button class="primary wide" type="submit">Sign in to operations</button></form></section>`;
  document.querySelector('#ops-login-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const button = event.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await api('/api/login', { method: 'POST', body: JSON.stringify({ role: 'admin', email: form.get('email'), password: form.get('password') }) });
      adminSignedIn = true;
      await loadQueue();
    } catch (error) { renderLogin(error.message); }
  });
}

function renderQueue(clinics) {
  const cards = clinics.map(clinic => {
    const report = clinic.aiReview || {};
    const sources = Array.isArray(report.sources) ? report.sources : [];
    const findings = Array.isArray(report.findings) ? report.findings : [];
    const status = { match_found: 'Official match found', mismatch: 'Possible mismatch', expired: 'Possibly expired', not_found: 'No exact record found', source_unavailable: 'Online check unavailable' }[report.registryStatus] || 'Review unavailable';
    return `<article class="ops-card"><div class="ops-card-head"><div><div class="ops-label">${esc(clinic.state)} · ${esc(clinic.district)}</div><h2>${esc(clinic.name)}</h2><div class="ops-meta">${esc(clinic.facilityType)} · ${esc(clinic.registrationType)} · ${esc(clinic.registrationNumber)}</div></div><span class="ops-status">${status}</span></div><div class="ops-address">${esc(clinic.address)}<br>Issued by ${esc(clinic.issuingAuthority)}${clinic.registrationExpiry ? ` · Expires ${esc(clinic.registrationExpiry)}` : ''}</div><p class="ops-summary">${esc(report.summary || 'The document review could not be completed; inspect the certificate manually.')}</p>${findings.length ? `<ul class="ops-findings">${findings.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}<div class="ops-links"><a class="secondary" href="/api/admin/clinics/${encodeURIComponent(clinic.id)}/certificate" target="_blank" rel="noopener noreferrer">Open certificate PDF</a>${sources.map(source => `<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a>`).join('')}</div><label class="ops-review-note">Review note<textarea data-review-note="${esc(clinic.id)}" maxlength="1000" placeholder="Record what you checked and why you chose this outcome"></textarea></label><div class="ops-actions"><button class="primary" data-decision="approve" data-clinic-id="${esc(clinic.id)}">Approve clinic</button><button class="secondary" data-decision="request_info" data-clinic-id="${esc(clinic.id)}">Request information</button><button class="secondary danger-button" data-decision="reject" data-clinic-id="${esc(clinic.id)}">Reject</button></div></article>`;
  }).join('');
  root.innerHTML = `${header(true)}<main class="ops-main"><div class="ops-topline"><div class="ops-intro"><div class="ops-label">CLINIC VERIFICATION</div><h1>Review clinic submissions</h1><p>Check the submitted certificate and official records. Review the evidence and record your decision.</p></div><div class="ops-count">${clinics.length} awaiting review</div></div>${clinics.length ? `<section class="ops-queue">${cards}</section>` : '<div class="ops-empty"><strong>No clinics awaiting review</strong>New submissions will appear here after the document review.</div>'}</main>`;
  document.querySelector('#ops-logout').addEventListener('click', async () => { adminSignedIn = false; try { await api('/api/logout', { method: 'POST', body: '{}' }); } finally { renderLogin(); } });
  document.querySelectorAll('[data-decision]').forEach(button => button.addEventListener('click', async () => {
    const clinicId = button.dataset.clinicId;
    const note = document.querySelector(`[data-review-note="${CSS.escape(clinicId)}"]`)?.value.trim() || '';
    if (!note) { window.alert('Add a review note before recording the decision.'); return; }
    button.disabled = true;
    try {
      await api(`/api/admin/clinics/${encodeURIComponent(clinicId)}/decision`, { method: 'POST', body: JSON.stringify({ decision: button.dataset.decision, notes: note }) });
      await loadQueue();
    } catch (error) { button.disabled = false; window.alert(error.message); }
  }));
}

async function loadQueue() {
  try {
    const [result, noticeResult] = await Promise.all([api('/api/admin/clinics'), api('/api/notifications')]);
    adminNotifications = noticeResult.notifications || [];
    renderQueue(result.clinics || []);
  } catch (error) { renderLogin(error.message); }
}

function updateAdminNotificationWidget(notifications) {
  adminNotifications = notifications || [];
  const current = document.querySelector('#ops-notification-menu');
  if (!current) return;
  const open = !document.querySelector('#ops-notification-popover')?.hidden;
  const holder = document.createElement('div');
  holder.innerHTML = adminNotificationWidget();
  const replacement = holder.firstElementChild;
  const popover = replacement.querySelector('#ops-notification-popover');
  popover.hidden = !open;
  replacement.querySelector('#ops-notification-button').setAttribute('aria-expanded', String(open));
  current.replaceWith(replacement);
}

async function refreshAdminNotifications() {
  if (!adminSignedIn || document.hidden) return;
  try { const result = await api('/api/notifications'); updateAdminNotificationWidget(result.notifications); } catch {}
}

root.addEventListener('click', async event => {
  const bell = event.target.closest('#ops-notification-button');
  if (bell) {
    const popover = document.querySelector('#ops-notification-popover');
    popover.hidden = !popover.hidden;
    bell.setAttribute('aria-expanded', String(!popover.hidden));
    return;
  }
  const readButton = event.target.closest('[data-admin-read]');
  if (readButton) {
    readButton.disabled = true;
    try {
      await api(`/api/notifications/${encodeURIComponent(readButton.dataset.adminRead)}/read`, { method: 'POST', body: '{}' });
      await refreshAdminNotifications();
    } catch { readButton.disabled = false; }
  }
});

document.addEventListener('click', event => {
  const menu = document.querySelector('#ops-notification-menu');
  if (menu && !menu.contains(event.target)) {
    const popover = menu.querySelector('#ops-notification-popover');
    const button = menu.querySelector('#ops-notification-button');
    popover.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  }
});

setInterval(refreshAdminNotifications, 12000);

(async () => {
  try {
    const result = await api('/api/me');
    if (result.user?.role === 'admin') { adminSignedIn = true; await loadQueue(); }
    else renderLogin();
  } catch { renderLogin(); }
})();
