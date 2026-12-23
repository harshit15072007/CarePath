const app = document.querySelector('#app');
const i18n = window.CarePathI18n;
const demo = {
  patient: { email: 'patient@care.test', password: 'Patient123!' },
  owner: { email: 'clinic.owner@carepath.demo', password: '' },
  receptionist: { email: 'reception@care.test', password: 'Reception123!' },
  doctor: { name: 'Dr. Meera Iyer', password: 'Doctor123!' },
};
const indianRegions = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];
let activeRole = 'patient';
let authMode = 'choose';
let dashboardData = { appointments: [], notifications: [], clinics: [], doctors: [], schedules: {}, walkInQueue: [] };
let priorityAssignmentCache = new Map();
let currentUser = null;
let currentView = 'login';
let notificationOutsideHandlerBound = false;
let timetableDoctorId = 'd1';
let selectedBookingClinicId = '';
let clinicDoctorsRequestId = 0;
const nowDate = new Date();
let scheduleDate = [nowDate.getFullYear(), String(nowDate.getMonth() + 1).padStart(2, '0'), String(nowDate.getDate()).padStart(2, '0')].join('-');

async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed');
  return result;
}
const initials = name => name.split(' ').filter(Boolean).slice(-2).map(part => part[0]).join('').toUpperCase();
const fmtDate = value => value ? new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : i18n.translateText('Waiting for reception to book');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const statusText = status => `<span class="status ${esc(status)}">${esc(i18n.translateText(status))}</span>`;
function doctorSpecialty(doctorId, fallback = '') { return fallback || dashboardData.doctors.find(doctor => doctor.id === doctorId)?.specialty || 'Specialty not set'; }
function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the clinic certificate.'));
    reader.readAsDataURL(file);
  });
}

function bindLanguagePicker(selector) {
  const picker = document.querySelector(selector);
  if (!picker) return;
  picker.value = i18n.lang;
  picker.addEventListener('change', event => i18n.setLanguage(event.target.value));
}

function renderLogin(message = '') {
  currentView = 'login';
  const choosingAccess = authMode === 'choose';
  const patientLogin = authMode === 'patient-login';
  const clinicLogin = authMode === 'clinic-login';
  const registering = authMode === 'register';
  const ownerRegistering = authMode === 'clinic-register';
  const loginMode = patientLogin || clinicLogin;
  const doctorLogin = clinicLogin && activeRole === 'doctor';
  const clinicRoles = ['owner', 'receptionist', 'doctor'];
  const clinicVerificationFields = ownerRegistering ? `<div class="clinic-registration-section"><div class="icon-label">CLINIC REGISTRATION</div><p>We will review your clinic details and certificate against official records. We will contact you when the review is complete.</p><div class="clinic-registration-grid"><div class="field"><label for="facility-type">Facility type</label><select id="facility-type" name="facilityType" required><option value="">Select facility type</option>${['Clinic', 'Hospital', 'Diagnostic centre', 'Dental clinic', 'Day care centre', 'Other'].map(value => `<option>${value}</option>`).join('')}</select></div><div class="field"><label for="clinic-state">State or Union Territory</label><select id="clinic-state" name="state" required><option value="">Select state / UT</option>${indianRegions.map(value => `<option>${esc(value)}</option>`).join('')}</select></div><div class="field"><label for="clinic-district">District</label><input id="clinic-district" name="district" type="text" maxlength="100" required></div><div class="field full"><label for="clinic-address">Full clinic address</label><textarea id="clinic-address" name="address" maxlength="500" rows="2" required></textarea></div><div class="field"><label for="registration-type">Registration type</label><select id="registration-type" name="registrationType" required><option value="">Select registration type</option><option>Clinical Establishment — provisional</option><option>Clinical Establishment — permanent</option><option>State or local clinic registration</option><option>Other government registration</option></select></div><div class="field"><label for="registration-number">Certificate number</label><input id="registration-number" name="registrationNumber" type="text" maxlength="100" required></div><div class="field"><label for="issuing-authority">Issuing authority</label><input id="issuing-authority" name="issuingAuthority" type="text" maxlength="160" placeholder="e.g. District Registering Authority" required></div><div class="field"><label for="registration-expiry">Expiry date <span class="optional">If shown</span></label><input id="registration-expiry" name="registrationExpiry" type="date"></div><div class="field full"><label for="clinic-certificate">Clinic registration certificate (PDF, up to 5 MB)</label><input id="clinic-certificate" name="certificate" type="file" accept="application/pdf,.pdf" required></div></div><label class="clinic-review-consent"><input type="checkbox" name="aiConsent" value="true" required><span>I agree to have this certificate and the clinic details checked against official sources as part of the clinic registration review. CarePath makes the final decision.</span></label></div>` : '';
  const title = choosingAccess ? 'Welcome to CarePath' : registering ? 'Create your account' : ownerRegistering ? 'Set up your clinic' : patientLogin ? 'Patient sign in' : 'Clinic team sign in';
  const subhead = choosingAccess ? 'Choose how you want to use CarePath.' : registering ? 'Create a patient account to request appointments.' : ownerRegistering ? 'Submit your clinic registration for review.' : patientLogin ? 'Sign in to book and manage your care.' : 'Sign in to your clinic workspace.';
  const accessChoices = choosingAccess ? `<div class="access-choice-list"><button type="button" class="access-choice-button" data-entry="patient"><span class="access-choice-icon" aria-hidden="true">♡</span><span><strong>Patient</strong><small>Book and manage your appointments</small></span><span class="access-choice-arrow" aria-hidden="true">→</span></button><button type="button" class="access-choice-button" data-entry="clinic"><span class="access-choice-icon" aria-hidden="true">＋</span><span><strong>Clinic staff</strong><small>Owner, receptionist, or doctor workspace</small></span><span class="access-choice-arrow" aria-hidden="true">→</span></button></div>` : '';
  const authForm = choosingAccess ? '' : `<form id="login-form">${registering || ownerRegistering ? `<div class="field"><label for="name">${ownerRegistering ? 'Your full name' : 'Full name'}</label><input id="name" name="name" type="text" autocomplete="name" minlength="2" maxlength="100" required></div>` : doctorLogin ? `<div class="field"><label for="doctor-name">Doctor name</label><div class="doctor-name-control"><span aria-hidden="true">Dr.</span><input id="doctor-name" name="name" type="text" autocomplete="name" minlength="2" maxlength="100" required value="${esc(demo.doctor.name.replace(/^Dr\.\s*/i, ''))}"></div></div>` : ''}${ownerRegistering ? `<div class="field"><label for="clinic-name">Clinic legal name</label><input id="clinic-name" name="clinicName" type="text" minlength="2" maxlength="120" required></div>${clinicVerificationFields}` : ''}${registering || ownerRegistering || patientLogin || !doctorLogin ? `<div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="username" required ${registering || ownerRegistering ? '' : `value="${esc(demo[activeRole].email)}"`}></div>` : ''}<div class="field"><label for="password">Password</label><div class="password-control"><input id="password" name="password" type="password" autocomplete="${registering || ownerRegistering ? 'new-password' : 'current-password'}" minlength="${registering || ownerRegistering ? '8' : '1'}" maxlength="128" required ${loginMode ? `value="${esc(demo[activeRole].password)}"` : ''}><button type="button" class="password-toggle" id="password-toggle" aria-label="Show password" aria-pressed="false" title="Show password"><svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12C4.5 7.5 8 5 12 5c4 0 7.5 2.5 10 7-2.5 4.5-6 7-10 7-4 0-7.5-2.5-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button></div></div>${message ? `<div class="error" role="alert">${esc(message)}</div>` : ''}<button class="primary wide" type="submit">${registering ? 'Create patient account' : ownerRegistering ? 'Submit for review' : `Sign in as ${activeRole}`}</button></form>`;
  const footer = registering ? `<p class="auth-switch">Already have an account? <button type="button" class="quiet" id="auth-switch">Sign in</button></p>` : ownerRegistering ? `<p class="auth-switch">Already have an account? <button type="button" class="quiet" id="auth-switch">Clinic sign in</button></p>` : patientLogin ? `<p class="auth-switch">New to CarePath? <button type="button" class="quiet" id="auth-switch">Create an account</button></p>` : '';
  const clinicSetup = choosingAccess || clinicLogin ? `<button type="button" class="clinic-setup-top" id="clinic-switch">Opening a clinic? <strong>Set up</strong></button>` : '';
  const languagePicker = patientLogin || clinicLogin ? `<label class="login-language-top"><span class="sr-only">Preferred language</span><select id="preferred-language" aria-label="Preferred language"><option value="en">English</option><option value="hi">हिन्दी</option></select></label>` : '';
  const backButton = choosingAccess ? '' : `<button type="button" class="auth-back-top" id="back-to-entry" aria-label="Back" title="Back"><span aria-hidden="true">←</span></button>`;
  const topActions = clinicSetup || languagePicker ? `<div class="login-top-actions">${languagePicker}${clinicSetup}</div>` : '';
  app.innerHTML = `<section class="login-layout"><aside class="login-aside"><div class="brand"><span class="brand-mark">+</span> CarePath</div><div class="aside-copy"><div class="eyebrow">A simpler way to be seen</div><h1>Care begins before the appointment.</h1><p>Book a visit, share what’s on your mind, and let your care team prepare before you arrive.</p></div><div class="promise"><span class="check">✓</span> Your care team is ready when you are</div></aside><section class="login-main">${backButton}${topActions}<div class="login-card"><h2>${title}</h2><p class="subhead">${subhead}</p>${choosingAccess ? accessChoices : ''}${clinicLogin ? `<div class="role-tabs" role="tablist" aria-label="Choose clinic role">${clinicRoles.map(role => `<button class="role-tab ${role === activeRole ? 'active' : ''}" data-role="${role}" role="tab" aria-selected="${role === activeRole}">${role[0].toUpperCase() + role.slice(1)}</button>`).join('')}</div>` : ''}${authForm}${footer}</div></section></section>`;
  i18n.apply(app);
  bindLanguagePicker('#preferred-language');
  document.querySelector('#clinic-switch')?.addEventListener('click', () => { authMode = 'clinic-register'; renderLogin(); });
  document.querySelector('#auth-switch')?.addEventListener('click', () => { authMode = registering ? 'patient-login' : ownerRegistering ? 'clinic-login' : 'register'; renderLogin(); });
  document.querySelector('#back-to-entry')?.addEventListener('click', () => { authMode = ownerRegistering ? 'clinic-login' : 'choose'; renderLogin(); });
  document.querySelector('[data-entry="patient"]')?.addEventListener('click', () => { activeRole = 'patient'; authMode = 'patient-login'; renderLogin(); });
  document.querySelector('[data-entry="clinic"]')?.addEventListener('click', () => { activeRole = 'owner'; authMode = 'clinic-login'; renderLogin(); });
  document.querySelectorAll('[data-role]').forEach(button => button.addEventListener('click', () => { activeRole = button.dataset.role; renderLogin(); }));
  const fillDemoCredentials = (role, name = '') => {
    const query = new URLSearchParams({ role, name });
    api(`/api/demo-login-credentials?${query}`).then(credentials => {
      if (!loginMode || authMode !== 'clinic-login' || activeRole !== role) return;
      const nameInput = document.querySelector('#doctor-name');
      if (role === 'doctor' && nameInput?.value.trim() !== name.trim()) return;
      const email = document.querySelector('#email');
      const password = document.querySelector('#password');
      if (credentials.email && email && !email.value) email.value = credentials.email;
      if (password && (!password.value || password.dataset.demoAutofilled === 'true')) {
        password.value = credentials.password;
        password.dataset.demoAutofilled = 'true';
      }
    }).catch(() => {});
  };
  if (clinicLogin && ['owner', 'receptionist'].includes(activeRole)) fillDemoCredentials(activeRole);
  if (doctorLogin) {
    const doctorName = document.querySelector('#doctor-name');
    fillDemoCredentials('doctor', doctorName.value);
    doctorName.addEventListener('change', () => {
      const password = document.querySelector('#password');
      password.value = '';
      delete password.dataset.demoAutofilled;
      fillDemoCredentials('doctor', doctorName.value);
    });
  }
  document.querySelector('#password-toggle')?.addEventListener('click', event => {
    const input = document.querySelector('#password');
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    event.currentTarget.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
    event.currentTarget.setAttribute('aria-pressed', String(visible));
    event.currentTarget.title = visible ? 'Hide password' : 'Show password';
    input.focus();
  });
  document.querySelector('#login-form')?.addEventListener('submit', async event => {
    event.preventDefault(); const form = new FormData(event.currentTarget); const submit = event.currentTarget.querySelector('button[type=submit]'); submit.disabled = true;
    try {
      const result = ownerRegistering
        ? await (async () => {
          const certificate = form.get('certificate');
          if (!(certificate instanceof File) || !certificate.size) throw new Error('Upload the clinic registration certificate PDF.');
          if (certificate.size > 5 * 1024 * 1024) throw new Error('The certificate must be 5 MB or smaller.');
          if (certificate.type !== 'application/pdf' && !certificate.name.toLowerCase().endsWith('.pdf')) throw new Error('Upload the certificate as a PDF.');
          const registration = Object.fromEntries(['name', 'clinicName', 'email', 'password', 'facilityType', 'address', 'state', 'district', 'registrationType', 'registrationNumber', 'issuingAuthority', 'registrationExpiry', 'aiConsent'].map(key => [key, form.get(key)]));
          registration.certificateData = await readFileAsDataUrl(certificate);
          registration.certificateName = certificate.name;
          return api('/api/clinic/register', { method: 'POST', body: JSON.stringify(registration) });
        })()
        : registering
          ? await api('/api/register', { method: 'POST', body: JSON.stringify({ name: form.get('name'), email: form.get('email'), password: form.get('password') }) })
          : await api('/api/login', { method: 'POST', body: JSON.stringify({ role: activeRole, ...(activeRole === 'doctor' ? { name: form.get('name') } : { email: form.get('email') }), password: form.get('password') }) });
      currentUser = result.user; authMode = 'choose'; await loadDashboard();
    } catch (error) { submit.disabled = false; renderLogin(error.message); }
  });
}function renderHeader(showPatientNotifications = false) {
  return `<header class="app-header"><div class="brand"><span class="brand-mark">+</span> CarePath</div><div class="header-right">${showPatientNotifications ? `<div class="notification-menu-wrap"><button class="notification-button" id="notification-button" aria-label="Notifications${dashboardData.notifications.filter(n => !n.read).length ? `, ${dashboardData.notifications.filter(n => !n.read).length} unread` : ''}" aria-expanded="false" aria-controls="notification-popover" title="Notifications"><svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>${dashboardData.notifications.filter(n => !n.read).length ? `<span class="notification-badge">${dashboardData.notifications.filter(n => !n.read).length > 9 ? '9+' : dashboardData.notifications.filter(n => !n.read).length}</span>` : ''}</button><div class="notification-popover" id="notification-popover" hidden><div class="popover-heading"><strong>Notifications</strong><span>${dashboardData.notifications.filter(n => !n.read).length} unread</span></div>${dashboardData.notifications.length ? `<div class="notification-list">${dashboardData.notifications.map(notificationMarkup).join('')}</div>` : `<div class="notification-empty"><strong>You’re all caught up</strong><p>Appointment confirmations and updates from reception will appear here.</p></div>`}</div></div>` : ''}<label class="header-language"><span class="sr-only">Preferred language</span><select id="header-language" aria-label="Preferred language"><option value="en">English</option><option value="hi">हिन्दी</option></select></label><div class="user-chip"><span class="avatar">${esc(initials(currentUser.name))}</span><div><div class="user-name">${esc(currentUser.name)}</div><div class="user-role">${esc(currentUser.role)} workspace</div></div></div><button class="logout" id="logout">Sign out</button></div></header>`;
}
function appointmentCard(a, mode) {
  const otherName = mode === 'doctor' ? a.patientName : a.doctorName;
  const primaryLabel = mode === 'doctor' ? 'Patient' : 'Doctor';
  const secondaryName = mode === 'receptionist' ? `${a.patientName}${a.followUpOf ? ' · Revisit' : ''} · ${doctorSpecialty(a.doctorId, a.specialty)}` : mode === 'patient' ? doctorSpecialty(a.doctorId, a.specialty) : a.followUpOf ? `Revisit · ${doctorSpecialty(a.doctorId, a.specialty)}` : `Visit summary ready · ${doctorSpecialty(a.doctorId, a.specialty)}`;
  const patientCanManage = mode === 'patient' && a.scheduledAt && new Date(a.scheduledAt) > new Date() && ['confirmed', 'rescheduled'].includes(a.status) && a.visitStatus !== 'completed';
  const firstComeSlot = mode === 'receptionist' && a.status === 'requested' ? findOpenTimeSuggestions(a, a.preferredTime)[0] : null;
  const action = patientCanManage ? `<div class="actions"><button class="secondary" data-patient-reschedule="${esc(a.id)}">Reschedule</button><button class="secondary patient-cancel" data-patient-cancel="${esc(a.id)}">Cancel</button></div>` : mode === 'receptionist' && a.status === 'requested' ? `<div class="actions"><button class="secondary" data-book="${esc(a.id)}">Book time</button></div>` : mode === 'receptionist' && a.scheduledAt && ['confirmed', 'rescheduled'].includes(a.status) && a.visitStatus !== 'completed' ? `<div class="actions"><button class="secondary" data-delay="${esc(a.id)}">Notify delay</button></div>` : mode === 'doctor' && a.scheduledAt && ['confirmed', 'rescheduled'].includes(a.status) && a.visitStatus !== 'completed' ? `<div class="actions"><button class="secondary" data-save-visit-status="${esc(a.id)}">Mark completed</button></div>` : '';
  const delayInfo = a.delayMinutes ? `<div class="delay-alert">Reception update: about ${esc(a.delayMinutes)} minutes behind</div>` : '';
  const noteContent = mode === 'receptionist' ? `<div class="summary-box">Private to patient and doctor</div>` : `<div class="summary-box"><strong>Original note</strong><br>${esc(a.originalMessage || a.summary)}</div>${a.summary ? `<div class="summary-box approved-summary"><strong>Patient-reviewed summary</strong><br>${esc(a.summary)}</div>` : ''}${delayInfo}`;
  return `<article class="appointment"><div><div class="icon-label">${primaryLabel}</div><div class="${mode === 'doctor' ? 'patient-name' : 'doctor-name'}">${esc(otherName)}</div><div class="summary-line">${esc(secondaryName)}</div></div><div><div class="icon-label">Appointment</div><div class="appointment-meta">${esc(fmtDate(a.scheduledAt || a.preferredTime))}</div>${firstComeSlot ? `<div class="field-hint">Next by arrival order: ${esc(fmtDate(firstComeSlot.toISOString()))}</div>` : ''}<div style="margin-top:7px">${statusText(a.status)}${a.scheduledAt ? `<div class="visit-status-line"><span class="icon-label">Visit status</span>${visitStatusMarkup(a.visitStatus || 'waiting')}</div>` : ''}</div></div><div><div class="icon-label">${mode === 'receptionist' ? 'Care note' : 'Visit notes'}</div>${noteContent}</div>${action}</article>`;
}
function visitStatusMarkup(status) {
  const label = status === 'completed' ? 'Completed' : 'Waiting';
  return `<span class="status visit-${status === 'completed' ? 'completed' : 'waiting'}">${esc(i18n.translateText(label))}</span>`;
}
function notificationMarkup(n) {
  return `<div class="notice ${n.read ? 'read' : 'unread'}"><span class="notice-dot"></span><div class="notice-text">${esc(n.message)}<div class="notice-time">${esc(fmtDate(n.createdAt))}</div></div>${n.read ? '' : `<button class="mark-read" data-read="${esc(n.id)}">Mark read</button>`}</div>`;
}
function updateNotificationWidget(notifications) {
  dashboardData.notifications = notifications || [];
  const button = document.querySelector('#notification-button');
  const popover = document.querySelector('#notification-popover');
  if (!button || !popover) return;
  const unread = dashboardData.notifications.filter(item => !item.read).length;
  button.setAttribute('aria-label', `Notifications${unread ? `, ${unread} unread` : ''}`);
  button.querySelector('.notification-badge')?.remove();
  if (unread) button.insertAdjacentHTML('beforeend', `<span class="notification-badge">${unread > 9 ? '9+' : unread}</span>`);
  popover.innerHTML = `<div class="popover-heading"><strong>Notifications</strong><span>${unread} unread</span></div>${dashboardData.notifications.length ? `<div class="notification-list">${dashboardData.notifications.map(notificationMarkup).join('')}</div>` : `<div class="notification-empty"><strong>You’re all caught up</strong><p>Appointment confirmations and updates from reception will appear here.</p></div>`}`;
  i18n.apply(popover);
  bindNotificationReadButtons(popover);
}
async function refreshNotificationWidget() {
  if (!currentUser || document.hidden) return;
  try { const result = await api('/api/notifications'); updateNotificationWidget(result.notifications); } catch {}
}
function bindNotificationReadButtons(container) {
  container.querySelectorAll('[data-read]').forEach(button => button.addEventListener('click', async () => {
    const wasOpen = !document.querySelector('#notification-popover')?.hidden;
    button.disabled = true;
    try {
      await api(`/api/notifications/${button.dataset.read}/read`, { method: 'POST', body: '{}' });
      await refreshNotificationWidget();
      const menu = document.querySelector('#notification-popover');
      const bell = document.querySelector('#notification-button');
      if (wasOpen && menu && bell) { menu.hidden = false; bell.setAttribute('aria-expanded', 'true'); }
    } catch { button.disabled = false; }
  }));
}
function statsMarkup(role, appts) {
  const confirmed = appts.filter(a => a.status === 'confirmed' || a.status === 'rescheduled').length;
  const requested = appts.filter(a => a.status === 'requested').length;
  const team = dashboardData.staff || [];
  const values = role === 'owner' ? [['Doctors', team.filter(person => person.role === 'doctor').length], ['Receptionists', team.filter(person => person.role === 'receptionist').length], ['Clinic appointments', appts.length]] : role === 'receptionist' ? [['Total appointments', appts.length], ['Needs scheduling', requested], ['Booked or updated', confirmed]] : role === 'doctor' ? [['On your schedule', confirmed], ['Patient requests', requested], ['Patient summaries', appts.filter(a => a.summary).length]] : [['My appointments', appts.length], ['Confirmed visits', confirmed], ['Notifications', dashboardData.notifications.filter(n => !n.read).length]];
  return `<div class="stats">${values.map(([label, value]) => `<div class="stat-card"><div class="stat-label">${label}</div><div class="stat-value">${value}</div></div>`).join('')}</div>`;
}
function ownerVerificationMarkup() {
  const clinic = dashboardData.clinic || {};
  const review = clinic.aiReview || {};
  const decision = clinic.adminDecision || {};
  const status = decision.status || clinic.verificationStatus || 'pending';
  const statusLabel = { pending: 'Waiting for CarePath review', verified: 'Clinic verified', rejected: 'Not approved', needs_more_info: 'More information requested' }[status] || 'Waiting for review';
  const checkLabel = { pending: 'Review in progress', verified: 'Approved', rejected: 'Not approved', needs_more_info: 'More information requested' }[status] || 'Review in progress';
  const findings = status === 'verified' ? [] : Array.isArray(review.findings) ? review.findings : [];
  const sources = status === 'verified' ? [] : Array.isArray(review.sources) ? review.sources : [];
  const summary = status === 'verified' ? 'Your clinic registration has been approved.' : review.summary || 'Your clinic details are queued for review.';
  return `<section class="panel clinic-review-panel"><div class="panel-top"><div><div class="icon-label">CLINIC VERIFICATION</div><h2>${esc(statusLabel)}</h2></div><span class="status ${status === 'verified' ? 'confirmed' : status === 'rejected' ? 'requested' : 'pending'}">${esc(checkLabel)}</span></div><p>${esc(summary)}</p>${findings.length ? `<ul class="clinic-review-findings">${findings.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}${sources.length ? `<div class="clinic-review-sources"><strong>Official sources checked</strong>${sources.map(source => `<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a>`).join('')}</div>` : ''}${decision.notes ? `<div class="summary-box"><strong>CarePath note</strong><br>${esc(decision.notes)}</div>` : ''}</section>`;
}
function ownerTeamMarkup() {
  const staff = dashboardData.staff || [];
  const doctors = staff.filter(person => person.role === 'doctor');
  const receptionists = staff.filter(person => person.role === 'receptionist');
  const doctorCards = doctors.length ? doctors.map(person => `<article class="owner-staff-card"><div class="owner-staff-avatar" aria-hidden="true">${esc(person.name.replace(/^dr\.?\s*/i, '').split(/\s+/).map(part => part[0] || '').slice(0, 2).join('').toUpperCase())}</div><div class="owner-staff-info"><strong>${esc(person.name)}</strong><span>${esc(person.specialty || 'Specialty not set')}</span></div><button type="button" class="staff-remove-button" data-remove-staff="${esc(person.id)}" data-staff-name="${esc(person.name)}" data-staff-role="doctor">Remove</button></article>`).join('') : `<div class="owner-team-empty">No doctors have been added yet.</div>`;
  const receptionistCards = receptionists.length ? receptionists.map(person => `<article class="owner-staff-card"><div class="owner-staff-avatar receptionist-avatar" aria-hidden="true">${esc(person.name.split(/\s+/).map(part => part[0] || '').slice(0, 2).join('').toUpperCase())}</div><div class="owner-staff-info"><strong>${esc(person.name)}</strong><span>${esc(person.email)}</span></div><button type="button" class="staff-remove-button" data-remove-staff="${esc(person.id)}" data-staff-name="${esc(person.name)}" data-staff-role="receptionist">Remove</button></article>`).join('') : `<div class="owner-team-empty">No receptionists have been added yet.</div>`;
  return `<section class="panel owner-team-panel"><div class="panel-top"><div><div class="icon-label">CLINIC MANAGEMENT</div><h2>Your clinic team</h2><p class="panel-note">Manage the people who provide and coordinate care at ${esc(dashboardData.clinic?.name || 'your clinic')}.</p></div><div class="clinic-admin-buttons">${receptionistAddDoctorMarkup()}${addReceptionistButtonMarkup()}</div></div><div class="owner-team-grid"><section class="owner-team-group"><div class="owner-team-heading"><h3>Doctors</h3><span>${doctors.length}</span></div>${doctorCards}</section><section class="owner-team-group"><div class="owner-team-heading"><h3>Receptionists</h3><span>${receptionists.length}</span></div>${receptionistCards}</section></div></section>`;
}
function patientOverviewMarkup(appts) {
  const now = new Date();
  const upcoming = appts.filter(a => a.scheduledAt && new Date(a.scheduledAt) >= now && a.visitStatus !== 'completed' && ['confirmed', 'rescheduled'].includes(a.status)).sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))[0];
  const pending = appts.filter(a => a.status === 'requested').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
  const lastVisit = appts.filter(a => a.scheduledAt && (a.visitStatus === 'completed' || new Date(a.scheduledAt) < now) && ['confirmed', 'rescheduled'].includes(a.status)).sort((a, b) => new Date(b.scheduledAt) - new Date(a.scheduledAt))[0];
  const activeRevisit = lastVisit && appts.find(a => a.followUpOf === lastVisit.id && (a.status === 'requested' || (['confirmed', 'rescheduled'].includes(a.status) && a.visitStatus !== 'completed')));
  if (!upcoming && !pending && !lastVisit) return `<section class="patient-welcome"><div class="patient-welcome-copy"><div class="icon-label">YOUR CARE, MADE SIMPLE</div><h2>Ready to book your visit?</h2><p>Share a short note with your doctor. Reception will check the timetable and confirm a time with you.</p></div><button class="primary" data-open-booking>Request an appointment <span aria-hidden="true">→</span></button></section>`;
  return `<section class="patient-overview">${upcoming ? `<article class="patient-visit-card"><div class="overview-card-heading"><div><div class="icon-label">YOUR NEXT VISIT</div><h2>${esc(fmtDate(upcoming.scheduledAt))}</h2></div>${statusText(upcoming.status)}</div><div class="visit-doctor">${esc(upcoming.doctorName)} <span>· ${esc(doctorSpecialty(upcoming.doctorId, upcoming.specialty))}</span></div><div class="visit-note">${upcoming.delayMinutes ? `Reception says the clinic is running about ${esc(upcoming.delayMinutes)} minutes behind. Check your notifications for details.` : 'Your doctor has your note and is ready for your visit.'}</div></article>` : ''}${pending ? `<article class="patient-request-card"><div class="icon-label">${pending.followUpOf ? 'REVISIT REQUEST' : 'APPOINTMENT REQUEST'}</div><h2>${pending.followUpOf ? 'Reception is arranging your revisit' : 'Reception is reviewing your request'}</h2><p>${pending.preferredTime ? `You preferred ${esc(fmtDate(pending.preferredTime))}.` : 'You haven’t chosen a preferred time.'} We’ll let you know when a visit time is confirmed.</p>${statusText(pending.status)}</article>` : ''}${lastVisit ? `<article class="patient-request-card revisit-card"><div class="overview-card-heading"><div><div class="icon-label">PREVIOUS VISIT</div><h2>${esc(fmtDate(lastVisit.scheduledAt))}</h2></div>${visitStatusMarkup(lastVisit.visitStatus || 'waiting')}</div><div class="visit-doctor">${esc(lastVisit.doctorName)} <span>· ${esc(doctorSpecialty(lastVisit.doctorId, lastVisit.specialty))}</span></div><p>Need to check in after your treatment? Request a revisit using the details from this visit.</p>${activeRevisit ? `<span class="status ${activeRevisit.status === 'requested' ? 'requested' : 'confirmed'}">${activeRevisit.status === 'requested' ? 'Revisit requested' : 'Revisit booked'}</span>` : lastVisit.visitStatus === 'completed' ? `<button class="secondary revisit-button" data-revisit="${esc(lastVisit.id)}">Request a revisit</button>` : `<span class="visit-waiting-note">Your doctor will update this visit when it’s complete.</span>`}</article>` : ''}</section><div class="patient-overview-actions"><button class="secondary" data-open-booking>Request another appointment</button></div>`;
}
function localDayKey(value) {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function slotsPastCount(day, startTime, endTime) {
  const now = new Date();
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  const total = Math.max(0, (end - start) / 30);
  if (day < localDayKey(now)) return total;
  if (day > localDayKey(now)) return 0;
  return Math.min(total, Math.max(0, Math.ceil((now.getHours() * 60 + now.getMinutes() - start) / 30)));
}
function timeToMinutes(value) { const [hours, minutes] = String(value || '09:00').split(':').map(Number); return hours * 60 + minutes; }
function walkInScheduledTime(item, schedule) {
  if (item.scheduledAt && Number.isFinite(new Date(item.scheduledAt).getTime())) return new Date(item.scheduledAt);
  if (!item.startedAt || !['in_service', 'completed'].includes(item.status)) return null;
  const started = new Date(item.startedAt);
  if (!Number.isFinite(started.getTime())) return null;
  const open = timeToMinutes(schedule.startTime);
  const startedMinutes = started.getHours() * 60 + started.getMinutes();
  const sinceOpen = Math.max(0, startedMinutes - open);
  const nearest = open + Math.round(sinceOpen / 30) * 30;
  const fallback = new Date(started); fallback.setHours(0, nearest, 0, 0);
  return fallback;
}
function receptionistScheduleMarkup(appts) {
  const doctor = dashboardData.doctors.find(item => item.id === timetableDoctorId) || dashboardData.doctors[0];
  if (!doctor) return `<section class="panel schedule-panel"><div class="panel-top"><div><div class="icon-label">DOCTOR TIMETABLE</div><h2>No doctors are available</h2></div></div><div class="empty-state"><strong>No doctors have been added yet</strong>Ask your clinic owner to add a doctor before scheduling appointments.</div></section>`;
  timetableDoctorId = doctor.id;
  const schedule = dashboardData.schedules?.[doctor.id] || { days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '17:00' };
  const workingDays = schedule.days || [1, 2, 3, 4, 5];
  const selectedDay = new Date(`${scheduleDate}T12:00:00`).getDay();
  const isWorkingDay = workingDays.includes(selectedDay);
  const dayAppointments = appts.filter(a => a.doctorId === doctor.id && a.scheduledAt && ['confirmed', 'rescheduled'].includes(a.status) && localDayKey(a.scheduledAt) === scheduleDate);
  const assignedItems = [...doctorPriorityAssignments(doctor.id).values()];
  const totalSlots = Math.max(0, (timeToMinutes(schedule.endTime) - timeToMinutes(schedule.startTime)) / 30);
  const slots = Array.from({ length: totalSlots }, (_, index) => {
    const minutes = timeToMinutes(schedule.startTime) + index * 30;
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;
    const label = new Intl.DateTimeFormat(i18n.locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(2000, 0, 1, hour, minute));
    const booking = dayAppointments.find(a => { const time = new Date(a.scheduledAt); return time.getHours() === hour && time.getMinutes() === minute; });
    const queueHold = assignedItems.find(item => localDayKey(item.slot) === scheduleDate && item.slot.getHours() === hour && item.slot.getMinutes() === minute);
    const completedWalkIn = dashboardData.walkInQueue.find(item => {
      if (item.doctorId !== doctor.id || item.status !== 'completed') return false;
      const slot = walkInScheduledTime(item, schedule);
      return slot && localDayKey(slot) === scheduleDate && slot.getHours() === hour && slot.getMinutes() === minute;
    });
    const slotTime = new Date(`${scheduleDate}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
    const past = slotTime < new Date();
    return `<div class="schedule-slot ${booking || completedWalkIn || queueHold ? (completedWalkIn && !booking ? 'walk-in-completed' : queueHold && !booking ? 'priority-reserved' : 'occupied') : !isWorkingDay || past ? 'past' : 'open'}"><time>${label}</time>${booking ? `<div class="slot-content"><strong>${esc(booking.patientName)}</strong><span>${esc(booking.status)}</span></div>` : completedWalkIn ? `<div class="slot-content"><strong>Walk-in · ${esc(completedWalkIn.patientName)}</strong><span>Completed</span></div>` : queueHold ? `<div class="slot-content"><strong>${esc(queueHold.kind === 'walk-in' ? `${queueHold.status === 'in_service' ? 'In service' : 'Walk-in'} · ${queueHold.patientName}` : `Pending · ${dashboardData.appointments.find(a => a.id === queueHold.id)?.patientName || 'Patient'}`)}</strong><span>Arrival order</span></div>` : `<div class="slot-content"><strong>${!isWorkingDay ? 'Doctor unavailable' : past ? 'Time passed' : 'Available'}</strong><span>${!isWorkingDay || past ? '—' : '30 min'}</span></div>`}</div>`;
  }).join('');
  const occupied = dayAppointments.length;
  const futureBooked = dayAppointments.filter(a => new Date(a.scheduledAt) >= new Date()).length;
  const priorityCount = assignedItems.filter(item => localDayKey(item.slot) === scheduleDate).length;
  const walkInVisits = dashboardData.walkInQueue.filter(item => {
    if (item.doctorId !== doctor.id || item.status !== 'completed') return false;
    const slot = walkInScheduledTime(item, schedule);
    return slot && localDayKey(slot) === scheduleDate;
  }).length;
  const available = isWorkingDay ? Math.max(0, totalSlots - slotsPastCount(scheduleDate, schedule.startTime, schedule.endTime) - futureBooked - priorityCount - walkInVisits) : 0;
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const doctorOptions = dashboardData.doctors.map(item => `<option value="${esc(item.id)}" ${item.id === doctor.id ? 'selected' : ''}>${esc(item.name)} · ${esc(item.specialty || 'Specialty not set')}</option>`).join('');
  return `<section class="panel schedule-panel"><div class="panel-top"><div><div class="icon-label">DOCTOR TIMETABLE</div><h2>${esc(doctor.name)} · ${esc(doctor.specialty || 'Specialty not set')}</h2><div class="panel-note" style="margin-top:5px">30-minute appointments · ${esc(schedule.startTime)}–${esc(schedule.endTime)}</div></div><div class="schedule-controls"><label class="schedule-date-label">Doctor<select id="timetable-doctor">${doctorOptions}</select></label><label class="schedule-date-label">Schedule date<input id="schedule-date" type="date" value="${scheduleDate}"></label><button type="button" class="secondary" id="notify-next-three">Notify next 3</button></div></div><div class="schedule-hours-editor"><div><strong>Weekly availability for ${esc(doctor.name)}</strong><span>Changes are saved per doctor.</span></div><div class="schedule-day-list">${weekdays.map((day, index) => `<label><input type="checkbox" data-workday="${index}" ${workingDays.includes(index) ? 'checked' : ''}>${day}</label>`).join('')}<label class="hours-input">Opens<input type="time" id="schedule-start" value="${esc(schedule.startTime)}" step="1800"></label><label class="hours-input">Closes<input type="time" id="schedule-end" value="${esc(schedule.endTime)}" step="1800"></label><button type="button" class="secondary" id="save-schedule">Save timetable</button></div></div><div class="schedule-summary"><span><i class="key-dot busy-dot"></i>${occupied} booked</span>${walkInVisits ? `<span><i class="key-dot walk-in-dot"></i>${walkInVisits} walk-in visits</span>` : ''}${priorityCount ? `<span><i class="key-dot priority-dot"></i>${priorityCount} in arrival queue</span>` : ''}<span><i class="key-dot available-dot"></i>${available} open</span></div><div class="schedule-grid">${slots}</div></section>`;
}
function receptionistRequestsMarkup(appts) {
  const requests = appts.filter(appointment => appointment.status === 'requested').sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  return `<section class="panel"><div class="panel-top"><div><div class="icon-label">CENTRAL REQUEST QUEUE</div><h2>Waiting for confirmation</h2></div><span class="panel-note">${requests.length} unconfirmed</span></div>${requests.length ? requests.map(appointment => appointmentCard(appointment, 'receptionist')).join('') : `<div class="empty-state"><strong>No requests waiting</strong>New appointment and revisit requests from all doctors will appear here until confirmed.</div>`}</section>`;
}
function receptionistAddDoctorMarkup() {
  return `<button type="button" class="secondary doctor-add-trigger" id="open-add-doctor"><span aria-hidden="true">＋</span> Add doctor</button>`;
}
function addReceptionistButtonMarkup() {
  return `<button type="button" class="secondary doctor-add-trigger" id="open-add-receptionist"><span aria-hidden="true">＋</span> Add receptionist</button>`;
}
function openAddDoctorModal() {
  if (document.querySelector('#add-doctor-modal')) return;
  app.insertAdjacentHTML('beforeend', `<div class="modal-backdrop" id="add-doctor-modal"><section class="modal-card doctor-modal" role="dialog" aria-modal="true" aria-labelledby="add-doctor-title"><div class="panel-top"><div><div class="icon-label">DOCTOR ACCESS</div><h2 id="add-doctor-title">Add a doctor</h2></div><button type="button" class="quiet modal-close" id="close-add-doctor" aria-label="Close">✕</button></div><p class="helper">Create the doctor’s account with the name and password they’ll use to sign in.</p><form id="add-doctor-form" class="doctor-form"><div class="field"><label for="new-doctor-name">Doctor name</label><input id="new-doctor-name" name="name" type="text" minlength="2" maxlength="100" autocomplete="off" required></div><div class="field"><label for="new-doctor-specialty">Specialty</label><input id="new-doctor-specialty" name="specialty" type="text" maxlength="80" placeholder="e.g. Cardiologist" required></div><div class="field"><label for="new-doctor-password">Set sign-in password</label><input id="new-doctor-password" name="password" type="password" minlength="8" maxlength="128" autocomplete="new-password" required></div><p class="field-hint">No email address is needed. Only doctors added by your clinic owner can sign in.</p><button class="primary wide" type="submit">Add doctor account</button></form></section></div>`);
  const modal = document.querySelector('#add-doctor-modal');
  const close = () => { modal.remove(); document.removeEventListener('keydown', onKeydown); document.querySelector('#open-add-doctor')?.focus(); };
  const onKeydown = event => { if (event.key === 'Escape') close(); };
  document.querySelector('#close-add-doctor').addEventListener('click', close);
  modal.addEventListener('click', event => { if (event.target === modal) close(); });
  document.addEventListener('keydown', onKeydown);
  document.querySelector('#new-doctor-name').focus();
  document.querySelector('#add-doctor-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const button = event.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const result = await api('/api/doctors', { method: 'POST', body: JSON.stringify({ name: form.get('name'), specialty: form.get('specialty'), password: form.get('password') }) });
      timetableDoctorId = result.doctor.id;
      close();
      await loadDashboard();
      toast('Doctor account added. Share the name and password with the doctor.');
    } catch (error) { button.disabled = false; toast(error.message); }
  });
}
function openAddReceptionistModal() {
  if (document.querySelector('#add-receptionist-modal')) return;
  app.insertAdjacentHTML('beforeend', `<div class="modal-backdrop" id="add-receptionist-modal"><section class="modal-card doctor-modal" role="dialog" aria-modal="true" aria-labelledby="add-receptionist-title"><div class="panel-top"><div><div class="icon-label">CLINIC TEAM</div><h2 id="add-receptionist-title">Add a receptionist</h2></div><button type="button" class="quiet modal-close" id="close-add-receptionist" aria-label="Close">✕</button></div><p class="helper">Create a sign-in for a receptionist at ${esc(dashboardData.clinic?.name || 'your clinic')}.</p><form id="add-receptionist-form" class="doctor-form"><div class="field"><label for="new-receptionist-name">Full name</label><input id="new-receptionist-name" name="name" type="text" minlength="2" maxlength="100" required></div><div class="field"><label for="new-receptionist-email">Email address</label><input id="new-receptionist-email" name="email" type="email" maxlength="254" autocomplete="email" required></div><div class="field"><label for="new-receptionist-password">Set sign-in password</label><input id="new-receptionist-password" name="password" type="password" minlength="8" maxlength="128" autocomplete="new-password" required></div><button class="primary wide" type="submit">Create receptionist account</button></form></section></div>`);
  const modal = document.querySelector('#add-receptionist-modal');
  const close = () => { modal.remove(); document.removeEventListener('keydown', onKeydown); document.querySelector('#open-add-receptionist')?.focus(); };
  const onKeydown = event => { if (event.key === 'Escape') close(); };
  document.querySelector('#close-add-receptionist').addEventListener('click', close);
  modal.addEventListener('click', event => { if (event.target === modal) close(); });
  document.addEventListener('keydown', onKeydown);
  document.querySelector('#new-receptionist-name').focus();
  document.querySelector('#add-receptionist-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const button = event.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await api('/api/receptionists', { method: 'POST', body: JSON.stringify({ name: form.get('name'), email: form.get('email'), password: form.get('password') }) });
      close();
      await loadDashboard();
      toast('Receptionist account created. Share the email and password with them.');
    } catch (error) { button.disabled = false; toast(error.message); }
  });
}
function receptionistDoctorBookingsMarkup(appts) {
  const doctor = dashboardData.doctors.find(item => item.id === timetableDoctorId) || dashboardData.doctors[0];
  if (!doctor) return '';
  const bookings = appts.filter(appointment => appointment.doctorId === doctor.id && appointment.scheduledAt && ['confirmed', 'rescheduled'].includes(appointment.status)).sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  return `<section class="panel"><div class="panel-top"><div><h2>${esc(doctor.name)} · ${esc(doctor.specialty || 'Specialty not set')}</h2></div><span class="panel-note">${bookings.length} booked</span></div>${bookings.length ? bookings.map(appointment => appointmentCard(appointment, 'receptionist')).join('') : `<div class="empty-state"><strong>No confirmed appointments for this doctor</strong>Booked visits for other doctors appear when you switch the timetable above.</div>`}</section>`;
}
function walkInEstimateMap(doctorId, dateKey) {
  const doctor = dashboardData.doctors.find(item => item.id === doctorId);
  const schedule = dashboardData.schedules?.[doctorId] || { days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '17:00' };
  const bookings = dashboardData.appointments.filter(item => item.doctorId === doctorId && item.scheduledAt && ['confirmed', 'rescheduled'].includes(item.status) && item.visitStatus !== 'completed');
  const activeQueue = (dashboardData.walkInQueue || []).filter(item => item.doctorId === doctorId && item.queueDate === dateKey && ['waiting', 'in_service'].includes(item.status)).sort((a, b) => a.queueNumber - b.queueNumber);
  const estimates = new Map();
  activeQueue.filter(item => item.status === 'in_service').forEach(item => estimates.set(item.id, 'In service now'));
  const now = new Date();
  const startDay = new Date(`${dateKey}T12:00:00`);
  const openSlots = [];
  for (let dayOffset = 0; dayOffset < 14 && openSlots.length < activeQueue.length + 1; dayOffset += 1) {
    const day = new Date(startDay); day.setDate(day.getDate() + dayOffset);
    if (!(schedule.days || []).includes(day.getDay())) continue;
    const key = localDayKey(day);
    for (let minutes = timeToMinutes(schedule.startTime); minutes + 30 <= timeToMinutes(schedule.endTime); minutes += 30) {
      const slot = new Date(`${key}T${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
      if (slot < now) continue;
      const booked = bookings.some(item => Math.abs(new Date(item.scheduledAt) - slot) < 30 * 60 * 1000);
      if (!booked) openSlots.push(slot);
    }
  }
  for (const item of doctorPriorityAssignments(doctorId).values()) {
    if (item.kind === 'walk-in' && item.status === 'waiting' && item.slot) estimates.set(item.id, new Intl.DateTimeFormat(i18n.locale, { weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(item.slot));
  }
  return { doctor, schedule, activeQueue, estimates, openCount: openSlots.length };
}
function receptionistWalkInQueueMarkup() {
  const now = new Date();
  const dateKey = localDayKey(now);
  const { doctor, activeQueue, estimates, openCount } = walkInEstimateMap(timetableDoctorId, dateKey);
  if (!doctor) return '';
  const rows = activeQueue.length ? activeQueue.map(item => `<article class="walk-in-row"><div class="walk-in-number">#${item.queueNumber}</div><div class="walk-in-person"><strong>${esc(item.patientName)}</strong><span>${item.status === 'in_service' ? 'With doctor' : `Estimated: ${esc(estimates.get(item.id) || 'Checking…')}`}</span></div><div class="walk-in-actions">${item.status === 'waiting' ? `<button class="secondary" data-queue-action="in_service" data-queue-id="${esc(item.id)}">Start visit</button><button class="quiet" data-queue-action="cancelled" data-queue-id="${esc(item.id)}">Remove</button>` : `<button class="secondary" data-queue-action="completed" data-queue-id="${esc(item.id)}">Complete</button>`}</div></article>`).join('') : `<div class="empty-state"><strong>No walk-ins waiting</strong>Add a patient to see their queue number and the next open time for ${esc(doctor.name)}.</div>`;
  const waitingCount = activeQueue.filter(item => item.status === 'waiting').length;
  return `<section class="panel walk-in-panel"><div class="panel-top"><div><div class="icon-label">WALK-IN QUEUE</div><h2>${esc(doctor.name)} · ${esc(doctor.specialty || 'Specialty not set')}</h2><p class="panel-note">${waitingCount} waiting · ${openCount} open timetable slots on or after this date</p></div><span class="panel-note">${esc(dateKey)}</span></div><form id="walk-in-form" class="walk-in-form"><div class="field"><label for="walk-in-name">Patient name</label><input id="walk-in-name" name="patientName" maxlength="100" minlength="2" placeholder="Enter walk-in patient’s name" required></div><button class="primary" type="submit">Add to queue</button></form><div class="walk-in-list">${rows}</div><p class="field-hint">Online requests and walk-ins are assigned in arrival order. Estimates use this doctor’s open 30-minute slots.</p></section>`;
}
function renderDashboard() {
  currentView = 'dashboard';
  const role = currentUser.role;
  const label = { patient: 'your visit', receptionist: 'today’s schedule', owner: 'your clinic', doctor: 'your clinic' }[role];
  const appts = dashboardData.appointments;
  const clinicStaff = role === 'receptionist';
  app.innerHTML = `${renderHeader(true)}<section class="dashboard"><div class="welcome-row"><div><div class="eyebrow" style="color:var(--green)">Good to see you, ${esc(currentUser.name.split(' ')[0])}</div><h1>${role === 'owner' && dashboardData.clinic ? esc(dashboardData.clinic.name) : `Let’s take care of ${label}.`}</h1><p>${role === 'patient' ? 'Your care journey, all in one place.' : role === 'owner' ? 'Manage your clinic team and staff access.' : role === 'receptionist' ? 'Review the doctor’s timetable, then confirm a patient at an open time.' : 'Your upcoming appointments and patient notes.'}</p></div><div class="date-label">${new Intl.DateTimeFormat(i18n.locale, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())}</div></div>
    ${statsMarkup(role, appts)}
    ${role === 'patient' ? patientOverviewMarkup(appts) : ''}
    ${role === 'owner' ? ownerVerificationMarkup() : ''}
    ${role === 'owner' ? ownerTeamMarkup() : ''}
    ${clinicStaff ? receptionistRequestsMarkup(appts) : ''}
    ${clinicStaff ? receptionistScheduleMarkup(appts) : ''}
    ${clinicStaff ? receptionistWalkInQueueMarkup() : ''}
    ${clinicStaff ? receptionistDoctorBookingsMarkup(appts) : ['owner', 'patient'].includes(role) ? (role === 'patient' ? `<section class="panel"><div class="panel-top"><h2>My appointments</h2><span class="panel-note">${appts.length} total</span></div>${appts.length ? appts.map(a => appointmentCard(a, role)).join('') : `<div class="empty-state"><strong>Your next step starts here</strong>Request an appointment and share a short note for your doctor.</div>`}</section>` : '') : `<section class="panel"><div class="panel-top"><h2>Patient appointments</h2><span class="panel-note">${appts.length} total</span></div>${appts.length ? appts.map(a => appointmentCard(a, role)).join('') : `<div class="empty-state"><strong>No appointments yet</strong>New patient appointment requests will appear here.</div>`}</section>`}
    <p class="helper" style="text-align:center;margin-top:22px">CarePath · Thoughtful care, better connected.</p></section>`;
  i18n.apply(app);
  bindLanguagePicker('#header-language');
  document.querySelector('#logout').addEventListener('click', signOut);
  document.querySelector('#open-add-doctor')?.addEventListener('click', openAddDoctorModal);
  document.querySelector('#open-add-receptionist')?.addEventListener('click', openAddReceptionistModal);
  document.querySelectorAll('[data-remove-staff]').forEach(button => button.addEventListener('click', async () => {
    const name = button.dataset.staffName;
    const role = button.dataset.staffRole;
    const roleLabel = role === 'doctor' ? 'doctor' : 'receptionist';
    if (!window.confirm(`Remove ${name} from your clinic team? Their sign-in will be deleted. Completed appointment records will be kept.`)) return;
    button.disabled = true;
    try {
      await api(`/api/team/${encodeURIComponent(button.dataset.removeStaff)}`, { method: 'DELETE' });
      await loadDashboard();
      toast(`${name} was removed from your clinic team.`);
    } catch (error) { button.disabled = false; toast(error.message); }
  }));
  document.querySelector('#notification-button')?.addEventListener('click', event => { event.stopPropagation(); const menu = document.querySelector('#notification-popover'); menu.hidden = !menu.hidden; event.currentTarget.setAttribute('aria-expanded', String(!menu.hidden)); });
  if (!notificationOutsideHandlerBound) {
    document.addEventListener('click', event => { const wrap = document.querySelector('.notification-menu-wrap'); if (wrap && !wrap.contains(event.target)) { const menu = wrap.querySelector('.notification-popover'); const button = wrap.querySelector('#notification-button'); menu.hidden = true; button.setAttribute('aria-expanded', 'false'); } });
    notificationOutsideHandlerBound = true;
  }
  document.querySelectorAll('[data-save-visit-status]').forEach(button => button.addEventListener('click', async () => { const card = button.closest('.appointment'); const visitStatus = 'completed'; button.disabled = true; try { const result = await api(`/api/appointments/${button.dataset.saveVisitStatus}/visit-status`, { method: 'POST', body: JSON.stringify({ visitStatus }) }); await loadDashboard(); toast(result.changed ? 'Visit status updated; patient notified.' : 'Visit status saved.'); } catch (error) { button.disabled = false; toast(error.message); } }));
  document.querySelectorAll('[data-book]').forEach(button => button.addEventListener('click', () => openBooking(button.dataset.book)));
  document.querySelectorAll('[data-patient-reschedule]').forEach(button => button.addEventListener('click', () => openPatientReschedule(button.dataset.patientReschedule)));
  document.querySelectorAll('[data-patient-cancel]').forEach(button => button.addEventListener('click', () => cancelPatientAppointment(button.dataset.patientCancel)));
  document.querySelectorAll('[data-delay]').forEach(button => button.addEventListener('click', () => openDelay(button.dataset.delay)));
  document.querySelector('#schedule-date')?.addEventListener('change', event => { if (event.target.value) { scheduleDate = event.target.value; renderDashboard(); } });
  document.querySelector('#timetable-doctor')?.addEventListener('change', event => { timetableDoctorId = event.target.value; renderDashboard(); });
  document.querySelector('#notify-next-three')?.addEventListener('click', () => openDelay('', true));
  document.querySelector('#walk-in-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const button = event.currentTarget.querySelector('button[type="submit"]'); button.disabled = true;
    try { await api('/api/walk-in-queue', { method: 'POST', body: JSON.stringify({ patientName: form.get('patientName'), doctorId: timetableDoctorId, queueDate: localDayKey(new Date()) }) }); await loadDashboard(); toast('Walk-in added to the doctor’s queue.'); }
    catch (error) { button.disabled = false; toast(error.message); }
  });
  document.querySelectorAll('[data-queue-action]').forEach(button => button.addEventListener('click', async () => {
    button.disabled = true;
    try { await api(`/api/walk-in-queue/${encodeURIComponent(button.dataset.queueId)}/status`, { method: 'POST', body: JSON.stringify({ status: button.dataset.queueAction }) }); await loadDashboard(); }
    catch (error) { button.disabled = false; toast(error.message); }
  }));
  document.querySelector('#save-schedule')?.addEventListener('click', async event => {
    const button = event.currentTarget; button.disabled = true;
    const days = [...document.querySelectorAll('[data-workday]:checked')].map(input => Number(input.dataset.workday));
    try { await api('/api/schedules', { method: 'POST', body: JSON.stringify({ doctorId: timetableDoctorId, days, startTime: document.querySelector('#schedule-start').value, endTime: document.querySelector('#schedule-end').value }) }); await loadDashboard(); toast('Doctor timetable saved.'); }
    catch (error) { button.disabled = false; toast(error.message); }
  });
  document.querySelectorAll('[data-open-booking]').forEach(button => button.addEventListener('click', renderPatientBooking));
  document.querySelectorAll('[data-revisit]').forEach(button => button.addEventListener('click', () => openRevisit(button.dataset.revisit)));
  bindNotificationReadButtons(document.querySelector('#notification-popover'));

}
function nextHalfHourLocal() {
  const next = new Date();
  const currentMinutes = next.getMinutes() + (next.getSeconds() + next.getMilliseconds() / 1000) / 60;
  next.setMinutes(Math.ceil(currentMinutes / 30) * 30, 0, 0);
  return new Date(next.getTime() - next.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function validateClinicPreferenceInput(input, doctorIdOverride = '') {
  if (!input.value) { input.setCustomValidity(''); return false; }
  const date = new Date(input.value);
  const minutes = date.getHours() * 60 + date.getMinutes();
  const selectedDoctor = doctorIdOverride || document.querySelector('#doctorId')?.value;
  if (!selectedDoctor) { input.setCustomValidity(i18n.translateText('Choose a clinic and doctor first.')); return false; }
  const schedule = dashboardData.schedules?.[selectedDoctor] || { days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '17:00' };
  const validTime = Number.isFinite(date.getTime()) && minutes >= timeToMinutes(schedule.startTime) && minutes + 30 <= timeToMinutes(schedule.endTime) && date.getMinutes() % 30 === 0;
  const validDay = (schedule.days || []).includes(date.getDay());
  const valid = validTime && validDay;
  const reason = !validDay ? 'This doctor is not available on that day. Choose another preferred date.' : `Choose a 30-minute time between ${schedule.startTime} and ${schedule.endTime}.`;
  input.setCustomValidity(valid ? '' : i18n.translateText(reason));
  return valid;
}
function patientRequestForm() {
  const minimum = nextHalfHourLocal();
  const clinicOptions = (dashboardData.clinics || []).map(clinic => `<option value="${esc(clinic.id)}" ${selectedBookingClinicId === clinic.id ? 'selected' : ''}>${esc(clinic.name)}${clinic.district ? ` · ${esc(clinic.district)}` : ''}${clinic.state ? `, ${esc(clinic.state)}` : ''}</option>`).join('');
  const selectedDoctors = dashboardData.doctors.filter(doctor => doctor.clinicId === selectedBookingClinicId);
  return `<section class="panel"><div class="panel-top"><h2>Appointment details</h2><span class="panel-note">Fields marked * are required</span></div><form id="request-form" class="request-grid"><div class="field full"><label for="clinicId">Clinic <span class="required-mark">*</span></label><select id="clinicId" name="clinicId" required><option value="">${clinicOptions ? 'Select a clinic' : 'No verified clinics available'}</option>${clinicOptions}</select></div><div class="field full"><label for="doctorId">Doctor and specialty <span class="required-mark">*</span></label><select id="doctorId" name="doctorId" ${selectedDoctors.length ? '' : 'disabled'} required><option value="">${selectedBookingClinicId ? 'Select a doctor' : 'Choose a clinic first'}</option>${selectedDoctors.map(doctor => `<option value="${esc(doctor.id)}">${esc(doctor.name)} · ${esc(doctor.specialty || 'Specialty not set')}</option>`).join('')}</select></div><div class="field"><label for="patientName">Patient full name <span class="required-mark">*</span></label><input id="patientName" name="patientName" type="text" autocomplete="name" maxlength="100" placeholder="Enter your full name" required></div><div class="field"><label for="preferredTime">Preferred date and time <span class="required-mark">*</span></label><input type="datetime-local" id="preferredTime" name="preferredTime" min="${minimum}" step="1800" required><div class="field-hint" id="schedule-hint">Choose a clinic and doctor to see the timetable.</div></div><div class="field full"><label for="originalMessage">Your message <span class="required-mark">*</span></label><textarea id="originalMessage" name="originalMessage" maxlength="1200" required placeholder="Describe what is bothering you and when it started…"></textarea><div class="field-hint">Your original wording will stay visible to you and your doctor.</div></div><div class="field full draft-summary-control"><div><label>Create a draft summary <span class="optional">(Optional)</span></label><p>Use the button to prepare a draft, or send your original message without one.</p></div><button class="secondary" id="generate-summary" type="button">Create draft</button></div><div class="field full"><label for="approvedSummary">Summary for your doctor <span class="optional">(Optional)</span></label><textarea id="approvedSummary" name="approvedSummary" maxlength="500" placeholder="Write a short summary if you want to share one…"></textarea><div class="helper booking-summary-helper">If you add a summary, approve it before sharing. Your original message can be sent on its own.<span id="summary-count">0 / 500</span></div></div><label class="summary-approval full"><input id="summaryApproved" name="summaryApproved" type="checkbox"><span>I reviewed this summary and approve sharing it with my doctor.</span></label><div class="form-actions full"><button class="primary" type="submit">Send request to reception</button></div></form></section>`;
}
function localDateTimeValue(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function setBookingScheduleHint(doctorId) {
  const hint = document.querySelector('#schedule-hint');
  if (!hint) return;
  const schedule = dashboardData.schedules?.[doctorId];
  if (!doctorId || !schedule) { hint.textContent = i18n.translateText(doctorId ? 'Timetable unavailable; clinic hours are 9:00–17:00, Monday–Friday.' : 'Choose a doctor to see their available days and clinic hours.'); return; }
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].filter((_, day) => (schedule.days || []).includes(day)).join(', ');
  hint.textContent = `Available ${days || 'no days'} · ${schedule.startTime}–${schedule.endTime}.`;
}
async function fetchBookingClinicDoctors(clinicId, doctorSelect) {
  const requestId = ++clinicDoctorsRequestId;
  dashboardData.doctors = [];
  doctorSelect.disabled = true;
  doctorSelect.innerHTML = `<option value="">${clinicId ? 'Loading doctors…' : 'Choose a clinic first'}</option>`;
  i18n.apply(doctorSelect);
  setBookingScheduleHint('');
  if (!clinicId) return;
  try {
    const result = await api(`/api/clinics/${encodeURIComponent(clinicId)}/doctors`);
    if (requestId !== clinicDoctorsRequestId || document.querySelector('#clinicId')?.value !== clinicId) return;
    dashboardData.doctors = result.doctors || [];
    dashboardData.schedules = { ...dashboardData.schedules, ...(result.schedules || {}) };
    doctorSelect.innerHTML = `<option value="">${dashboardData.doctors.length ? 'Select a doctor' : 'No doctors listed at this clinic'}</option>${dashboardData.doctors.map(doctor => `<option value="${esc(doctor.id)}">${esc(doctor.name)} · ${esc(doctor.specialty || 'Specialty not set')}</option>`).join('')}`;
    doctorSelect.disabled = dashboardData.doctors.length === 0;
    i18n.apply(doctorSelect);
  } catch (error) {
    if (requestId === clinicDoctorsRequestId) {
      doctorSelect.innerHTML = '<option value="">Could not load doctors</option>';
      i18n.apply(doctorSelect);
      toast(error.message);
    }
  }
}
function doctorPriorityQueue(doctorId) {
  const appointments = dashboardData.appointments
    .filter(item => item.doctorId === doctorId && item.status === 'requested' && item.createdAt && item.preferredTime)
    .map(item => ({ kind: 'appointment', id: item.id, createdAt: item.createdAt, desired: item.preferredTime }));
  const walkIns = (dashboardData.walkInQueue || [])
    .filter(item => item.doctorId === doctorId && ['waiting', 'in_service'].includes(item.status) && item.createdAt && item.queueDate >= localDayKey(new Date()))
    .map(item => ({ kind: 'walk-in', id: item.id, status: item.status, patientName: item.patientName, createdAt: item.createdAt, desired: `${item.queueDate}T00:00:00`, scheduledAt: item.scheduledAt }));
  return [...appointments, ...walkIns].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt) || String(a.id).localeCompare(String(b.id)));
}
function doctorPriorityAssignments(doctorId) {
  if (priorityAssignmentCache.has(doctorId)) return priorityAssignmentCache.get(doctorId);
  const schedule = dashboardData.schedules?.[doctorId] || { days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '17:00' };
  const booked = dashboardData.appointments.filter(item => item.doctorId === doctorId && item.scheduledAt && ['confirmed', 'rescheduled'].includes(item.status)).map(item => new Date(item.scheduledAt).getTime());
  const reserved = [...booked];
  const assignments = new Map();
  for (const item of doctorPriorityQueue(doctorId)) {
    const savedSlot = item.kind === 'walk-in' && item.scheduledAt ? new Date(item.scheduledAt) : null;
    const slot = savedSlot && Number.isFinite(savedSlot.getTime()) ? savedSlot : nextPrioritySlot(item.desired, schedule, reserved);
    if (!slot) continue;
    reserved.push(slot.getTime());
    assignments.set(item.id, { ...item, slot });
  }
  priorityAssignmentCache.set(doctorId, assignments);
  return assignments;
}
function nextPrioritySlot(value, schedule, reserved) {
  const startDate = new Date(value);
  if (!Number.isFinite(startDate.getTime())) return null;
  const startDay = new Date(startDate); startDay.setHours(0, 0, 0, 0);
  const open = timeToMinutes(schedule.startTime);
  const close = timeToMinutes(schedule.endTime);
  const requested = startDate.getHours() * 60 + startDate.getMinutes();
  for (let dayOffset = 0; dayOffset < 180; dayOffset += 1) {
    const day = new Date(startDay); day.setDate(day.getDate() + dayOffset);
    if (!(schedule.days || [1, 2, 3, 4, 5]).includes(day.getDay())) continue;
    const first = dayOffset === 0 ? open + Math.ceil(Math.max(0, requested - open) / 30) * 30 : open;
    for (let minutes = first; minutes + 30 <= close; minutes += 30) {
      const slot = new Date(day); slot.setHours(0, minutes, 0, 0);
      if (slot <= new Date()) continue;
      if (reserved.some(time => Math.abs(time - slot.getTime()) < 30 * 60 * 1000)) continue;
      return slot;
    }
  }
  return null;
}
function findOpenTimeSuggestions(appointment) {
  const target = doctorPriorityAssignments(appointment.doctorId).get(appointment.id);
  const next = target?.slot;
  return next ? [next] : [];
}
function openBooking(id) {
  const appointment = dashboardData.appointments.find(a => a.id === id); if (!appointment) return;
  const isReschedule = Boolean(appointment.scheduledAt);
  const isFollowUp = Boolean(appointment.followUpOf);
  const minimum = nextHalfHourLocal();
  const suggestions = findOpenTimeSuggestions(appointment);
  const value = isReschedule ? localDateTimeValue(new Date(appointment.scheduledAt)) : (suggestions[0] ? localDateTimeValue(suggestions[0]) : appointment.preferredTime || `${scheduleDate}T09:00`);
  const schedule = dashboardData.schedules?.[appointment.doctorId] || { startTime: '09:00', endTime: '17:00' };
  const suggestionsMarkup = suggestions.length ? `<div class="slot-suggestions"><div><strong>Next slot by arrival order</strong><span>Earlier requests and walk-ins keep their place in line</span></div><div class="slot-suggestion-list"><button type="button" class="secondary slot-suggestion" data-suggest-time="${localDateTimeValue(suggestions[0])}">${esc(fmtDate(suggestions[0].toISOString()))}</button></div></div>` : `<div class="slot-suggestions empty-suggestions">No open times found in the next 180 days for this doctor. Check their timetable or choose another date.</div>`;
  app.insertAdjacentHTML('beforeend', `<div class="modal-backdrop" id="modal"><section class="modal-card"><div class="panel-top"><h2>${isReschedule ? 'Change appointment time' : isFollowUp ? 'Confirm revisit' : 'Confirm appointment'}</h2><button class="quiet" id="close-modal" aria-label="Close">✕</button></div><p class="helper"><strong>${esc(appointment.patientName)}</strong> · ${esc(appointment.doctorName)} · ${esc(doctorSpecialty(appointment.doctorId, appointment.specialty))}</p><p class="helper">The next open 30-minute slot is assigned in arrival order, including walk-ins.</p>${suggestionsMarkup}<form id="booking-form"><div class="field"><label for="scheduledAt">${isReschedule ? 'New appointment time' : isFollowUp ? 'Revisit appointment time' : 'Appointment time'}</label><input id="scheduledAt" name="scheduledAt" type="datetime-local" step="1800" min="${minimum}" value="${value}" required></div><button class="primary wide">${isReschedule ? 'Confirm new time' : isFollowUp ? 'Confirm revisit' : 'Confirm booking'}</button></form></section></div>`);
  document.querySelector('#close-modal').addEventListener('click', () => document.querySelector('#modal').remove());
  document.querySelectorAll('[data-suggest-time]').forEach(button => button.addEventListener('click', () => { document.querySelector('#scheduledAt').value = button.dataset.suggestTime; }));
  document.querySelector('#modal').addEventListener('click', event => { if (event.target.id === 'modal') event.target.remove(); });
  document.querySelector('#booking-form').addEventListener('submit', async event => { event.preventDefault(); const when = new FormData(event.currentTarget).get('scheduledAt'); try { await api(`/api/appointments/${id}/${isReschedule ? 'reschedule' : 'book'}`, { method: 'POST', body: JSON.stringify({ scheduledAt: new Date(when).toISOString() }) }); document.querySelector('#modal').remove(); toast(isReschedule ? 'Appointment updated and patient notified.' : isFollowUp ? 'Revisit booked and patient notified.' : 'Appointment booked and patient notified.'); await loadDashboard(); } catch (error) { toast(error.message); } });
}
function openPatientReschedule(id) {
  const appointment = dashboardData.appointments.find(item => item.id === id);
  if (!appointment || !appointment.scheduledAt || !['confirmed', 'rescheduled'].includes(appointment.status) || new Date(appointment.scheduledAt) <= new Date()) return;
  const minimum = nextHalfHourLocal();
  const schedule = dashboardData.schedules?.[appointment.doctorId] || { days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '17:00' };
  const availableDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].filter((_, day) => (schedule.days || []).includes(day)).join(', ');
  app.insertAdjacentHTML('beforeend', `<div class="modal-backdrop" id="patient-reschedule-modal"><section class="modal-card"><div class="panel-top"><h2>Reschedule appointment</h2><button class="quiet" id="close-patient-reschedule" aria-label="Close">✕</button></div><p class="helper"><strong>${esc(appointment.doctorName)}</strong> · Current time: ${esc(fmtDate(appointment.scheduledAt))}</p><form id="patient-reschedule-form"><div class="field"><label for="patient-reschedule-time">New appointment time</label><input id="patient-reschedule-time" name="scheduledAt" type="datetime-local" min="${minimum}" step="1800" required><div class="field-hint">Available ${esc(availableDays || 'no days')} · ${esc(schedule.startTime)}–${esc(schedule.endTime)}. The selected slot will be checked before saving.</div></div><button class="primary wide" type="submit">Save new time</button></form></section></div>`);
  const modal = document.querySelector('#patient-reschedule-modal');
  document.querySelector('#close-patient-reschedule').addEventListener('click', () => modal.remove());
  modal.addEventListener('click', event => { if (event.target === modal) modal.remove(); });
  document.querySelector('#patient-reschedule-form').addEventListener('submit', async event => {
    event.preventDefault();
    const timeInput = event.currentTarget.querySelector('#patient-reschedule-time');
    if (!validateClinicPreferenceInput(timeInput, appointment.doctorId)) { timeInput.reportValidity(); return; }
    const button = event.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await api(`/api/appointments/${encodeURIComponent(id)}/patient-reschedule`, { method: 'POST', body: JSON.stringify({ scheduledAt: new Date(timeInput.value).toISOString() }) });
      modal.remove();
      await loadDashboard();
      toast('Appointment rescheduled. The clinic and doctor have been notified.');
    } catch (error) { button.disabled = false; toast(error.message); }
  });
}
async function cancelPatientAppointment(id) {
  const appointment = dashboardData.appointments.find(item => item.id === id);
  if (!appointment || !window.confirm(`Cancel your appointment with ${appointment.doctorName} on ${fmtDate(appointment.scheduledAt)}?`)) return;
  try {
    await api(`/api/appointments/${encodeURIComponent(id)}/cancel`, { method: 'POST', body: '{}' });
    await loadDashboard();
    toast('Appointment cancelled. The clinic and doctor have been notified.');
  } catch (error) { toast(error.message); }
}
function openRevisit(id) {
  const appointment = dashboardData.appointments.find(a => a.id === id);
  if (!appointment || !appointment.scheduledAt || new Date(appointment.scheduledAt) >= new Date()) return;
  const minimum = nextHalfHourLocal();
  const schedule = dashboardData.schedules?.[appointment.doctorId] || { startTime: '09:00', endTime: '17:00' };
  app.insertAdjacentHTML('beforeend', `<div class="modal-backdrop" id="revisit-modal"><section class="modal-card"><div class="panel-top"><h2>Request a revisit</h2><button class="quiet" id="close-revisit" aria-label="Close">✕</button></div><p class="helper">Your doctor and previous visit details will carry over, so you only need to choose a preferred time.</p><p class="helper"><strong>${esc(appointment.doctorName)}</strong> · Previous visit ${esc(fmtDate(appointment.scheduledAt))}</p><form id="revisit-form"><div class="field"><label for="revisitTime">Preferred date and time</label><input id="revisitTime" name="preferredTime" type="datetime-local" min="${minimum}" step="1800" required><div class="field-hint">Clinic hours are 9:00 AM–5:00 PM; the last appointment starts at 4:30 PM.</div></div><div class="field"><label for="revisitUpdate">Anything new to tell the doctor? <span class="optional">Optional</span></label><textarea id="revisitUpdate" name="message" maxlength="1200" placeholder="Add a short update since your last visit…"></textarea></div><button class="primary wide" type="submit">Send revisit request</button></form></section></div>`);
  document.querySelector('#revisit-form button[type="submit"]')?.insertAdjacentHTML('beforebegin', '<label class="summary-approval full"><input type="checkbox" name="emailReminderOptIn" value="true"><span>Email me a reminder before a confirmed visit <span class="optional">(Optional)</span></span></label>');
  const daysLabel = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].filter((_, day) => (schedule.days || []).includes(day)).join(', ');
  document.querySelector('#revisit-form .field-hint').textContent = `Available ${daysLabel || 'no days'} · ${schedule.startTime}–${schedule.endTime}.`;
  document.querySelector('#close-revisit').addEventListener('click', () => document.querySelector('#revisit-modal').remove());
  document.querySelector('#revisit-modal').addEventListener('click', event => { if (event.target.id === 'revisit-modal') event.target.remove(); });
  document.querySelector('#revisit-form').addEventListener('submit', async event => { event.preventDefault(); const timeInput = event.currentTarget.querySelector('#revisitTime'); if (!validateClinicPreferenceInput(timeInput, appointment.doctorId)) { timeInput.reportValidity(); return; } const form = new FormData(event.currentTarget); try { await api(`/api/appointments/${id}/revisit`, { method: 'POST', body: JSON.stringify({ preferredTime: form.get('preferredTime'), message: form.get('message'), emailReminderOptIn: form.get('emailReminderOptIn') === 'true' }) }); document.querySelector('#revisit-modal').remove(); toast('Revisit request sent to reception.'); await loadDashboard(); } catch (error) { toast(error.message); } });
}
function bindPatientRequestForm() {
  const form = document.querySelector('#request-form');
  const clinicSelect = form?.querySelector('#clinicId');
  const doctorSelect = form?.querySelector('#doctorId');
  const patientNameInput = form?.querySelector('#patientName');
  const reminderOptIn = document.createElement('label');
  reminderOptIn.className = 'summary-approval full';
  reminderOptIn.innerHTML = '<input type="checkbox" name="emailReminderOptIn" value="true"><span>Email me a reminder before a confirmed appointment <span class="optional">(Optional)</span></span>';
  form?.querySelector('#originalMessage')?.closest('.field')?.after(reminderOptIn);
  if (patientNameInput && currentUser?.name) {
    patientNameInput.value = currentUser.name;
    const hint = document.createElement('div');
    hint.className = 'field-hint';
    hint.textContent = 'This name will appear on your appointment request. You can change it if you’re booking for someone else.';
    patientNameInput.parentElement.append(hint);
  }
  const summary = document.querySelector('#approvedSummary');
  const generate = document.querySelector('#generate-summary');
  summary?.addEventListener('input', event => { const count = document.querySelector('#summary-count'); if (count) count.textContent = `${event.target.value.length} / 500`; document.querySelector('#summaryApproved').required = Boolean(event.target.value.trim()); });
  generate?.addEventListener('click', async () => {
    const originalMessage = document.querySelector('#originalMessage').value.trim();
    if (!originalMessage) { toast('Write your message first.'); return; }
    generate.disabled = true; generate.textContent = 'Creating draft…';
    try {
      const result = await api('/api/summarize', { method: 'POST', body: JSON.stringify({ originalMessage, language: i18n.lang }) });
      summary.value = result.summary;
      document.querySelector('#summary-count').textContent = `${result.summary.length} / 500`;
      document.querySelector('#summaryApproved').checked = false;
      document.querySelector('#summaryApproved').required = Boolean(summary.value.trim());
      toast('Draft ready. Review and approve it before sending.');
    } catch (error) { toast(error.message); }
    finally { generate.disabled = false; generate.textContent = 'Create draft'; }
  });
  const preferredTimeInput = form?.querySelector('#preferredTime');
  clinicSelect?.addEventListener('change', async event => {
    selectedBookingClinicId = event.target.value;
    if (preferredTimeInput) preferredTimeInput.setCustomValidity('');
    await fetchBookingClinicDoctors(selectedBookingClinicId, doctorSelect);
  });
  preferredTimeInput?.addEventListener('input', () => validateClinicPreferenceInput(preferredTimeInput));
  doctorSelect?.addEventListener('change', event => {
    setBookingScheduleHint(event.target.value);
    if (preferredTimeInput?.value) validateClinicPreferenceInput(preferredTimeInput);
  });
  if (selectedBookingClinicId) fetchBookingClinicDoctors(selectedBookingClinicId, doctorSelect);
  if (form) form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!validateClinicPreferenceInput(preferredTimeInput)) { preferredTimeInput.reportValidity(); return; }
    const body = Object.fromEntries(new FormData(form));
    body.summaryApproved = document.querySelector('#summaryApproved').checked;
    const submit = form.querySelector('button[type="submit"]'); submit.disabled = true;
    try {
      await api('/api/appointments', { method: 'POST', body: JSON.stringify(body) });
      await loadDashboard(); toast('Appointment request sent to reception.');
    } catch (error) { submit.disabled = false; toast(error.message); }
  });
}
function renderPatientBooking() {
  currentView = 'patient-booking';
  app.innerHTML = `${renderHeader()}<main class="booking-page"><div class="booking-back"><button class="quiet" id="booking-back">← My appointments</button><span>Appointment request</span></div><section class="booking-intro"><div class="eyebrow" style="color:var(--green)">A GOOD FIRST STEP</div><h1>Tell us how we can help.</h1><p>Share a preferred time and a short note. Reception will check the doctor’s timetable and confirm your appointment.</p></section><div class="booking-layout"><div>${patientRequestForm()}</div><aside class="booking-sidecard"><div class="booking-side-icon">✳</div><div class="icon-label">WHAT HAPPENS NEXT</div><h2>Your care team gets ready before you arrive.</h2><div class="booking-steps"><div><span>1</span><p><strong>You send a request</strong><br>Include a preferred time and a short summary.</p></div><div><span>2</span><p><strong>Reception checks availability</strong><br>They match your request to the doctor’s schedule.</p></div><div><span>3</span><p><strong>You receive confirmation</strong><br>If the time changes, reception will let you know.</p></div></div></aside></div><p class="helper booking-footer">Your preferred time is a request. Reception confirms the appointment after checking availability.</p></main>`;
  i18n.apply(app);
  bindLanguagePicker('#header-language');
  document.querySelector('#logout').addEventListener('click', signOut);
  document.querySelector('#booking-back').addEventListener('click', renderDashboard);
  bindPatientRequestForm();
}
function openDelay(id, notifyNextThree = false) {
  const appointment = dashboardData.appointments.find(a => a.id === id);
  const doctor = notifyNextThree ? dashboardData.doctors.find(item => item.id === timetableDoctorId) : null;
  const recipients = notifyNextThree ? dashboardData.appointments.filter(item => item.doctorId === doctor?.id && item.scheduledAt && new Date(item.scheduledAt) > new Date() && ['confirmed', 'rescheduled'].includes(item.status) && item.visitStatus !== 'completed').sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt)).slice(0, 3) : [];
  if (notifyNextThree ? !doctor || !recipients.length : !appointment || !appointment.scheduledAt) { toast(notifyNextThree ? 'There are no upcoming appointments for this doctor.' : 'Appointment not found.'); return; }
  const heading = notifyNextThree ? 'Notify the next 3 patients' : 'Notify patient of a delay';
  const targetSummary = notifyNextThree ? `<p class="helper"><strong>${esc(doctor.name)}</strong> · Upcoming patients to notify:</p><div class="delay-recipient-list">${recipients.map(item => `<div><strong>${esc(item.patientName)}</strong><span>${esc(fmtDate(item.scheduledAt))}</span></div>`).join('')}</div>` : `<p class="helper"><strong>${esc(appointment.patientName)}</strong> · Scheduled for ${esc(fmtDate(appointment.scheduledAt))}</p>`;
  app.insertAdjacentHTML('beforeend', `<div class="modal-backdrop" id="delay-modal"><section class="modal-card"><div class="panel-top"><h2>${heading}</h2><button class="quiet" id="close-delay" aria-label="Close">✕</button></div>${targetSummary}<p class="helper">If an earlier visit runs over, send an updated estimate. This won’t change booked appointment times.</p><form id="delay-form"><div class="field"><label for="delayMinutes">Estimated delay</label><select id="delayMinutes" name="delayMinutes" required><option value="5">About 5 minutes</option><option value="10">About 10 minutes</option><option value="15" selected>About 15 minutes</option><option value="20">About 20 minutes</option><option value="30">About 30 minutes</option><option value="45">About 45 minutes</option><option value="60">About 1 hour</option></select></div><div class="field"><label for="delayMessage">Message from reception <span class="optional">Optional</span></label><textarea id="delayMessage" name="message" maxlength="200" placeholder="Add a short note for the patient…"></textarea></div><button class="primary wide" type="submit">${notifyNextThree ? 'Send delay updates' : 'Send delay update'}</button></form></section></div>`);
  document.querySelector('#close-delay').addEventListener('click', () => document.querySelector('#delay-modal').remove());
  document.querySelector('#delay-modal').addEventListener('click', event => { if (event.target.id === 'delay-modal') event.target.remove(); });
  document.querySelector('#delay-form').addEventListener('submit', async event => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    try {
      const payload = { delayMinutes: Number(form.get('delayMinutes')), message: form.get('message') };
      const result = await api(notifyNextThree ? '/api/appointments/delay-next-three' : `/api/appointments/${id}/delay`, { method: 'POST', body: JSON.stringify(notifyNextThree ? { ...payload, doctorId: doctor.id } : payload) });
      document.querySelector('#delay-modal').remove(); await loadDashboard(); toast(notifyNextThree ? `Delay update sent to ${result.count} patient${result.count === 1 ? '' : 's'}.` : 'Delay update sent to the patient.');
    } catch (error) { toast(error.message); }
  });
}
async function loadDashboard() { dashboardData = await api('/api/dashboard'); priorityAssignmentCache.clear(); renderDashboard(); }
async function refreshStaffDashboard() {
  if (!currentUser || !['receptionist', 'doctor'].includes(currentUser.role) || currentView !== 'dashboard' || document.hidden) return;
  if (document.querySelector('.modal-backdrop') || document.querySelector('#notification-popover:not([hidden])')) return;
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
  try {
    const latest = await api('/api/dashboard');
    if (JSON.stringify([latest.appointments || [], latest.walkInQueue || []]) !== JSON.stringify([dashboardData.appointments || [], dashboardData.walkInQueue || []])) {
      dashboardData = latest;
      priorityAssignmentCache.clear();
      renderDashboard();
    }
  } catch {}
}
async function signOut() { await api('/api/logout', { method: 'POST', body: '{}' }); currentUser = null; renderLogin(); }
setInterval(refreshNotificationWidget, 12000);
setInterval(refreshStaffDashboard, 12000);
let toastTimer;
function toast(message) { document.querySelector('.toast')?.remove(); const el = document.createElement('div'); el.className = 'toast'; el.textContent = i18n.translateText(message); document.body.append(el); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), 3200); }
function renderOpening() {
  app.innerHTML = `<section class="opening-screen" aria-label="Opening CarePath"><div class="opening-halo opening-halo-one"></div><div class="opening-halo opening-halo-two"></div><div class="opening-content"><div class="opening-mark"><span>+</span><i></i></div><div class="opening-wordmark">CarePath</div><div class="opening-tagline">Care feels better when it’s connected.</div><div class="opening-progress"><span></span></div></div><div class="opening-footer">Appointments <span>·</span> Care <span>·</span> Connection</div></section>`;
  i18n.apply(app);
}
(async function init() {
  renderOpening();
  const session = api('/api/me').catch(() => null);
  const pause = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : 1550;
  await new Promise(resolve => setTimeout(resolve, pause));
  const result = await session;
  if (result?.user?.role === 'admin') { window.location.replace('http://localhost:4400/'); return; }
  if (result?.user) {
    currentUser = result.user;
    try { await loadDashboard(); }
    catch (error) { currentUser = null; renderLogin(error.message); }
  } else renderLogin();
})();
