const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const connectDB = require('./db/db.js');

const ROOT = path.join(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'Database', 'data.json');
const FRONTEND = path.join(ROOT, 'frontend');
function loadLocalEnvironment() {
  const envFile = path.join(ROOT, '.env');
  if (!fs.existsSync(envFile)) return;
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const split = trimmed.indexOf('='); if (split < 1) continue;
    const key = trimmed.slice(0, split).trim();
    let value = trimmed.slice(split + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}
loadLocalEnvironment();
const PORT = Number(process.env.PORT || 4000);

const demoUsers = [
  { id: 'p1', name: 'Aarav Sharma', role: 'patient', email: 'patient@care.test', password: 'Patient123!' },
  { id: 'r1', name: 'Riya Kapoor', role: 'receptionist', email: 'reception@care.test', password: 'Reception123!' },
  { id: 'd1', name: 'Dr. Meera Iyer', specialty: 'Cardiologist', role: 'doctor', email: 'doctor@care.test', password: 'Doctor123!' },
  { id: 'd2', name: 'Dr. Arjun Nair', specialty: 'Pediatrician', role: 'doctor', email: 'arjun@care.test', password: 'Arjun123!' },
  { id: 'd3', name: 'Dr. Sana Kapoor', specialty: 'Dermatologist', role: 'doctor', email: 'sana@care.test', password: 'Sana123!' },
  { id: 'd4', name: 'Dr. Kabir Malhotra', specialty: 'Orthopedist', role: 'doctor', email: 'kabir@care.test', password: 'Kabir123!' },
  { id: 'd5', name: 'Dr. Ananya Rao', specialty: 'Neurologist', role: 'doctor', email: 'ananya@care.test', password: 'Ananya123!' }
].map(({ password, ...user }) => ({
  ...user,
  salt: crypto.randomBytes(16).toString('hex'),
  passwordHash: crypto.scryptSync(password, user.id, 64).toString('hex')
}));
const defaultSchedules = {
  d1: { days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '17:00' },
  d2: { days: [1, 2, 3, 4, 5, 6], startTime: '10:00', endTime: '18:00' },
  d3: { days: [1, 3, 5], startTime: '08:30', endTime: '16:30' },
  d4: { days: [2, 3, 4, 5, 6], startTime: '09:30', endTime: '17:30' },
  d5: { days: [1, 2, 4, 6], startTime: '08:00', endTime: '16:00' }
};

function loadData() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    const initial = {
      users: demoUsers,
      appointments: [],
      schedules: structuredClone(defaultSchedules),
      notifications: Object.fromEntries(demoUsers.map(user => [user.id, []])),
      sessions: {}
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}
let data = loadData();
data.sessions ||= {};
for (const demoAccount of demoUsers) {
  const existing = data.users.find(user => user.id === demoAccount.id);
  if (!existing) data.users.push(demoAccount);
  else if (demoAccount.specialty && (!existing.specialty || ['Cardiology', 'Pediatrics', 'Dermatology', 'Orthopedics', 'Neurology'].includes(existing.specialty))) existing.specialty = demoAccount.specialty;
}
data.schedules ||= {};
for (const doctor of demoUsers.filter(user => user.role === 'doctor')) {
  const saved = data.schedules[doctor.id];
  data.schedules[doctor.id] = Array.isArray(saved)
    ? { ...defaultSchedules[doctor.id], days: saved }
    : { ...defaultSchedules[doctor.id], ...(saved || {}) };
}
for (const doctor of data.users.filter(user => user.role === 'doctor')) {
  if (!data.schedules[doctor.id]) data.schedules[doctor.id] = { days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '17:00' };
}
data.notifications ||= {};
for (const account of data.users) data.notifications[account.id] ||= [];
function save() { fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }
for (const [key, session] of Object.entries(data.sessions)) {
  if (session.expiresAt <= Date.now() || !data.users.some(user => user.id === session.userId)) delete data.sessions[key];
}
function safeUser(user) { const { passwordHash, salt, ...safe } = user; return safe; }
function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 100_000) reject(new Error('Request too large')); });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('Invalid JSON')); } });
    req.on('error', reject);
  });
}
function sessionKey(token) { return crypto.createHash('sha256').update(token).digest('hex'); }
function authenticated(req) {
  const token = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith('hospital_session='))?.slice('hospital_session='.length);
  if (!token) return null;
  const key = sessionKey(token);
  const session = data.sessions[key];
  if (!session) return null;
  if (session.expiresAt <= Date.now()) { delete data.sessions[key]; save(); return null; }
  const user = data.users.find(item => item.id === session.userId);
  return user ? safeUser(user) : null;
}

function requireRole(req, res, roles) {
  const user = authenticated(req);
  if (!user) { send(res, 401, { error: 'Please sign in again.' }); return null; }
  if (!roles.includes(user.role)) { send(res, 403, { error: 'This account does not have access to that action.' }); return null; }
  return user;
}
function addNotice(userId, message, appointmentId) {
  data.notifications[userId] ||= [];
  data.notifications[userId].unshift({ id: crypto.randomUUID(), message, appointmentId, createdAt: new Date().toISOString(), read: false });
}

function doctorSchedule(doctorId) {
  return data.schedules[doctorId] || { days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '17:00' };
}
function validatePatientPreferredTime(value, doctorId) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Choose a valid preferred date and time.';
  const minutes = date.getHours() * 60 + date.getMinutes();
  const schedule = doctorSchedule(doctorId);
  const start = timeMinutes(schedule.startTime);
  const end = timeMinutes(schedule.endTime);
  if (minutes < start || minutes + 30 > end || date.getMinutes() % 30 !== 0 || date.getSeconds() !== 0) return `Choose a 30-minute slot between ${schedule.startTime} and ${schedule.endTime}.`;
  return null;
}
function timeMinutes(value) { const [hours, minutes] = String(value || '').split(':').map(Number); return hours * 60 + minutes; }
function validateScheduleSlot(value, appointmentId, doctorId = 'd1') {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Choose a valid appointment time.';
  if (date.getTime() <= Date.now()) return 'Choose a future appointment time.';
  const minutes = date.getHours() * 60 + date.getMinutes();
  const schedule = doctorSchedule(doctorId);
  if (minutes < timeMinutes(schedule.startTime) || minutes + 30 > timeMinutes(schedule.endTime) || date.getMinutes() % 30 !== 0 || date.getSeconds() !== 0) return `Choose an open 30-minute slot between ${schedule.startTime} and ${schedule.endTime}.`;
  if (!schedule.days.includes(date.getDay())) return 'This doctor is not available on that day. Choose another date.';
  const conflict = data.appointments.find(a => a.id !== appointmentId && a.doctorId === doctorId && a.scheduledAt && Math.abs(new Date(a.scheduledAt).getTime() - date.getTime()) < 30 * 60 * 1000);
  if (conflict) return 'That slot is already booked. Choose an open time from the doctor timetable.';
  return null;
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (req.method === 'POST' && url.pathname === '/api/login') {
      const body = await readBody(req);
      const user = data.users.find(u => u.email.toLowerCase() === String(body.email || '').trim().toLowerCase() && u.role === body.role);
      const password = String(body.password || '');
      const expectedHash = user && Buffer.from(user.passwordHash, 'hex');
      const attempt = user && crypto.scryptSync(password, user.salt || user.id, 64);
      const legacyAttempt = user && user.salt ? crypto.scryptSync(password, user.id, 64) : attempt;
      const matches = user && expectedHash?.length === 64 && (crypto.timingSafeEqual(attempt, expectedHash) || crypto.timingSafeEqual(legacyAttempt, expectedHash));
      if (!matches) return send(res, 401, { error: 'Those sign-in details do not match this role.' });
      const token = crypto.randomBytes(32).toString('hex'); data.sessions[sessionKey(token)] = { userId: user.id, expiresAt: Date.now() + 8 * 60 * 60 * 1000 }; save();
      res.writeHead(200, { 'Content-Type': 'application/json', 'Set-Cookie': `hospital_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800` });
      return res.end(JSON.stringify({ user: safeUser(user) }));
    }
    if (req.method === 'POST' && url.pathname === '/api/register') {
      const body = await readBody(req);
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (name.length < 2 || name.length > 100) return send(res, 400, { error: 'Enter your name (2–100 characters).' });
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: 'Enter a valid email address.' });
      if (password.length < 8 || password.length > 128) return send(res, 400, { error: 'Choose a password between 8 and 128 characters.' });
      if (data.users.some(user => user.email.toLowerCase() === email)) return send(res, 409, { error: 'An account with this email already exists. Sign in instead.' });
      const user = { id: crypto.randomUUID(), name, email, role: 'patient' };
      user.salt = crypto.randomBytes(16).toString('hex');
      user.passwordHash = crypto.scryptSync(password, user.salt, 64).toString('hex');
      data.users.push(user); data.notifications[user.id] = [];
      const token = crypto.randomBytes(32).toString('hex');
      data.sessions[sessionKey(token)] = { userId: user.id, expiresAt: Date.now() + 8 * 60 * 60 * 1000 };
      save();
      res.writeHead(201, { 'Content-Type': 'application/json', 'Set-Cookie': `hospital_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800` });
      return res.end(JSON.stringify({ user: safeUser(user) }));
    }
    if (req.method === 'POST' && url.pathname === '/api/summarize') {
      const user = requireRole(req, res, ['patient']); if (!user) return;
      const body = await readBody(req);
      const originalMessage = String(body.originalMessage || '').trim();
      const outputLanguage = body.language === 'hi' ? 'Hindi' : 'English';
      if (!originalMessage || originalMessage.length > 1200) return send(res, 400, { error: 'Write a message of up to 1,200 characters first.' });
      if (!process.env.OPENROUTER_API_KEY) return send(res, 503, { error: 'OpenRouter is not configured. You can still write the summary yourself.' });
      try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: process.env.OPENROUTER_MODEL || 'openai/gpt-6.2-sol',
            messages: [
              { role: 'system', content: `Create a short, plain-language summary of only the facts stated by the patient. Write it in ${outputLanguage}. Do not diagnose, infer causes or urgency, recommend treatment, or add information. Preserve uncertainty. Return only the summary, at most 90 words.` },
              { role: 'user', content: originalMessage }
            ],
            max_tokens: 180,
            stream: false
          }),
          signal: AbortSignal.timeout(25000)
        });
        const payload = await response.json();
        if (!response.ok) return send(res, 502, { error: 'OpenRouter could not create a draft. Check the API key, model, and account credits.' });
        const content = payload.choices?.[0]?.message?.content;
        const summary = (Array.isArray(content) ? content.map(item => item.text || '').join('\n') : String(content || '')).trim();
        if (!summary || summary.length > 500) return send(res, 502, { error: 'OpenRouter returned an empty or overly long draft. Please write the summary yourself.' });
        return send(res, 200, { summary });
      } catch (error) {
        console.error('OpenRouter summary request failed:', error.name || 'Error');
        return send(res, 502, { error: 'Could not reach OpenRouter. Check your internet connection and try again.' });
      }
    }
    if (req.method === 'POST' && url.pathname === '/api/logout') {
      const token = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith('hospital_session='))?.slice('hospital_session='.length);
      if (token) { delete data.sessions[sessionKey(token)]; save(); }
      res.writeHead(200, { 'Content-Type': 'application/json', 'Set-Cookie': 'hospital_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' }); return res.end('{"ok":true}');
    }
    if (req.method === 'GET' && url.pathname === '/api/me') {
      const user = authenticated(req); return user ? send(res, 200, { user }) : send(res, 401, { error: 'Not signed in' });
    }
    if (req.method === 'GET' && url.pathname === '/api/dashboard') {
      const user = requireRole(req, res, ['patient', 'receptionist', 'doctor']); if (!user) return;
      let appointments = data.appointments;
      if (user.role === 'patient') appointments = appointments.filter(a => a.patientId === user.id);
      if (user.role === 'doctor') appointments = appointments.filter(a => a.doctorId === user.id);
      if (user.role === 'receptionist') appointments = appointments.map(({ originalMessage, summary, ...appointment }) => appointment);
      return send(res, 200, { appointments, notifications: data.notifications[user.id] || [], doctors: data.users.filter(u => u.role === 'doctor').map(safeUser), schedules: data.schedules });
    }
    if (req.method === 'POST' && url.pathname === '/api/schedules') {
      const user = requireRole(req, res, ['receptionist']); if (!user) return;
      const body = await readBody(req);
      const doctor = data.users.find(item => item.id === String(body.doctorId || '') && item.role === 'doctor');
      const days = [...new Set((Array.isArray(body.days) ? body.days : []).map(Number))].sort((a, b) => a - b);
      const startTime = String(body.startTime || '');
      const endTime = String(body.endTime || '');
      if (!doctor) return send(res, 400, { error: 'Choose a valid doctor.' });
      if (days.some(day => !Number.isInteger(day) || day < 0 || day > 6)) return send(res, 400, { error: 'Choose valid days of the week.' });
      if (!/^([01]\d|2[0-3]):(00|30)$/.test(startTime) || !/^([01]\d|2[0-3]):(00|30)$/.test(endTime) || timeMinutes(endTime) - timeMinutes(startTime) < 30) return send(res, 400, { error: 'Choose clinic hours in 30-minute increments, with at least one appointment slot.' });
      const bookings = data.appointments.filter(a => a.doctorId === doctor.id && a.scheduledAt && ['confirmed', 'rescheduled'].includes(a.status)).map(a => new Date(a.scheduledAt));
      if (bookings.some(date => !days.includes(date.getDay()))) return send(res, 409, { error: 'A booked appointment falls on a day you are closing. Reschedule it first.' });
      if (bookings.some(date => date.getHours() * 60 + date.getMinutes() < timeMinutes(startTime) || date.getHours() * 60 + date.getMinutes() + 30 > timeMinutes(endTime))) return send(res, 409, { error: 'A booked appointment falls outside these clinic hours. Reschedule it first.' });
      data.schedules[doctor.id] = { days, startTime, endTime }; save();
      return send(res, 200, { schedules: data.schedules });
    }
    if (req.method === 'POST' && url.pathname === '/api/appointments') {
      const user = requireRole(req, res, ['patient']); if (!user) return;
      const body = await readBody(req);
      const patientName = String(body.patientName || '').trim();
      const preferredTime = String(body.preferredTime || '').trim();
      const originalMessage = String(body.originalMessage || '').trim();
      const summary = String(body.approvedSummary || '').trim();
      const doctor = data.users.find(item => item.id === String(body.doctorId || '') && item.role === 'doctor');
      if (!patientName || patientName.length > 100) return send(res, 400, { error: 'Enter the patient’s full name (up to 100 characters).' });
      if (!preferredTime || !Number.isFinite(new Date(preferredTime).getTime()) || new Date(preferredTime).getTime() <= Date.now()) return send(res, 400, { error: 'Choose a valid future preferred date and time.' });
      if (!doctor) return send(res, 400, { error: 'Choose a doctor.' });
      const clinicTimeError = validatePatientPreferredTime(preferredTime, doctor.id);
      if (clinicTimeError) return send(res, 400, { error: clinicTimeError });
      if (!doctorSchedule(doctor.id).days.includes(new Date(preferredTime).getDay())) return send(res, 400, { error: 'This doctor is not available on that day. Choose another preferred date.' });
      if (!originalMessage || originalMessage.length > 1200) return send(res, 400, { error: 'Add your original message (up to 1,200 characters).' });
      if (!summary || summary.length > 500) return send(res, 400, { error: 'Add a summary of up to 500 characters.' });
      if (body.summaryApproved !== true) return send(res, 400, { error: 'Review and approve the summary before sending your request.' });
      const appointment = { id: crypto.randomUUID(), patientId: user.id, patientName, doctorId: doctor.id, doctorName: doctor.name, specialty: doctor.specialty, originalMessage, summary, preferredTime, scheduledAt: '', status: 'requested', createdAt: new Date().toISOString() };
      data.appointments.unshift(appointment); addNotice('r1', `${patientName} requested an appointment.`, appointment.id); save();
      return send(res, 201, { appointment });
    }
    const revisitMatch = url.pathname.match(/^\/api\/appointments\/([^/]+)\/revisit$/);
    if (req.method === 'POST' && revisitMatch) {
      const user = requireRole(req, res, ['patient']); if (!user) return;
      const previous = data.appointments.find(a => a.id === revisitMatch[1] && a.patientId === user.id);
      if (!previous) return send(res, 404, { error: 'Previous visit not found.' });
      if (!previous.scheduledAt || !['confirmed', 'rescheduled'].includes(previous.status) || previous.visitStatus !== 'completed') return send(res, 400, { error: 'You can request a revisit after your doctor marks the visit completed.' });
      const existingRevisit = data.appointments.find(a => a.followUpOf === previous.id && ['requested', 'confirmed', 'rescheduled'].includes(a.status));
      if (existingRevisit) return send(res, 409, { error: 'A revisit request is already active for this visit.' });
      const body = await readBody(req);
      const preferredTime = String(body.preferredTime || '').trim();
      const update = String(body.message || '').trim();
      if (!preferredTime || !Number.isFinite(new Date(preferredTime).getTime()) || new Date(preferredTime).getTime() <= Date.now()) return send(res, 400, { error: 'Choose a valid future preferred date and time.' });
      const clinicTimeError = validatePatientPreferredTime(preferredTime, previous.doctorId);
      if (clinicTimeError) return send(res, 400, { error: clinicTimeError });
      if (!doctorSchedule(previous.doctorId).days.includes(new Date(preferredTime).getDay())) return send(res, 400, { error: 'This doctor is not available on that day. Choose another preferred date.' });
      if (update.length > 1200) return send(res, 400, { error: 'Keep the update under 1,200 characters.' });
      const appointment = { id: crypto.randomUUID(), patientId: user.id, patientName: previous.patientName, doctorId: previous.doctorId, doctorName: previous.doctorName, specialty: previous.specialty || data.users.find(item => item.id === previous.doctorId)?.specialty, originalMessage: update ? previous.originalMessage + '\n\nPatient update since last visit: ' + update : previous.originalMessage, summary: previous.summary, preferredTime, scheduledAt: '', status: 'requested', createdAt: new Date().toISOString(), visitType: 'follow-up', followUpOf: previous.id };
      data.appointments.unshift(appointment);
      addNotice('r1', `${previous.patientName} requested a revisit with ${previous.doctorName}.`, appointment.id);
      addNotice(previous.doctorId, `${previous.patientName} requested a revisit after their previous appointment.`, appointment.id);
      save();
      return send(res, 201, { appointment });
    }
    const visitStatusMatch = url.pathname.match(/^\/api\/appointments\/([^/]+)\/visit-status$/);
    if (req.method === 'POST' && visitStatusMatch) {
      const user = requireRole(req, res, ['doctor']); if (!user) return;
      const appointment = data.appointments.find(a => a.id === visitStatusMatch[1] && a.doctorId === user.id);
      if (!appointment) return send(res, 404, { error: 'Appointment not found.' });
      if (!appointment.scheduledAt || !['confirmed', 'rescheduled'].includes(appointment.status)) return send(res, 400, { error: 'Only a booked appointment can have a visit status.' });
      const body = await readBody(req);
      const visitStatus = String(body.visitStatus || '');
      if (visitStatus !== 'completed') return send(res, 400, { error: 'The visit can only be marked completed.' });
      const changed = appointment.visitStatus !== visitStatus;
      appointment.visitStatus = visitStatus;
      if (changed) addNotice(appointment.patientId, `${user.name} marked your visit completed.`, appointment.id);
      save();
      return send(res, 200, { appointment, changed });
    }
    const bookingMatch = url.pathname.match(/^\/api\/appointments\/([^/]+)\/book$/);
    if (req.method === 'POST' && bookingMatch) {
      const user = requireRole(req, res, ['receptionist']); if (!user) return;
      const appointment = data.appointments.find(a => a.id === bookingMatch[1]); const body = await readBody(req);
      if (!appointment) return send(res, 404, { error: 'Appointment not found.' });
      if (!body.scheduledAt) return send(res, 400, { error: 'Choose an appointment time.' });
      const slotError = validateScheduleSlot(body.scheduledAt, appointment.id, appointment.doctorId); if (slotError) return send(res, 409, { error: slotError });
      appointment.scheduledAt = new Date(body.scheduledAt).toISOString(); appointment.status = 'confirmed'; appointment.visitStatus ||= 'waiting';
      addNotice(appointment.patientId, `Your appointment is booked for ${new Date(appointment.scheduledAt).toLocaleString()}.`, appointment.id);
      addNotice(appointment.doctorId, `New appointment: ${appointment.patientName} at ${new Date(appointment.scheduledAt).toLocaleString()}.`, appointment.id); save();
      return send(res, 200, { appointment });
    }
    const rescheduleMatch = url.pathname.match(/^\/api\/appointments\/([^/]+)\/reschedule$/);
    if (req.method === 'POST' && rescheduleMatch) {
      const user = requireRole(req, res, ['receptionist']); if (!user) return;
      const appointment = data.appointments.find(a => a.id === rescheduleMatch[1]); const body = await readBody(req);
      if (!appointment) return send(res, 404, { error: 'Appointment not found.' });
      if (!body.scheduledAt) return send(res, 400, { error: 'Choose a new appointment time.' });
      const slotError = validateScheduleSlot(body.scheduledAt, appointment.id, appointment.doctorId); if (slotError) return send(res, 409, { error: slotError });
      appointment.scheduledAt = new Date(body.scheduledAt).toISOString(); appointment.status = 'rescheduled'; appointment.visitStatus = 'waiting';
      addNotice(appointment.patientId, `Your appointment time has changed. New time: ${new Date(appointment.scheduledAt).toLocaleString()}. Please contact reception if this does not work for you.`, appointment.id);
      addNotice(appointment.doctorId, `Updated appointment: ${appointment.patientName} at ${new Date(appointment.scheduledAt).toLocaleString()}.`, appointment.id); save();
      return send(res, 200, { appointment });
    }
    const delayMatch = url.pathname.match(/^\/api\/appointments\/([^/]+)\/delay$/);
    if (req.method === 'POST' && delayMatch) {
      const user = requireRole(req, res, ['receptionist']); if (!user) return;
      const appointment = data.appointments.find(a => a.id === delayMatch[1]);
      if (!appointment) return send(res, 404, { error: 'Appointment not found.' });
      if (!appointment.scheduledAt || !['confirmed', 'rescheduled'].includes(appointment.status)) return send(res, 400, { error: 'Only a booked appointment can receive a delay update.' });
      const body = await readBody(req);
      const delayMinutes = Number(body.delayMinutes);
      const message = String(body.message || '').trim();
      if (!Number.isInteger(delayMinutes) || delayMinutes < 5 || delayMinutes > 240) return send(res, 400, { error: 'Choose a delay between 5 and 240 minutes.' });
      if (message.length > 200) return send(res, 400, { error: 'Keep the message under 200 characters.' });
      appointment.delayMinutes = delayMinutes;
      appointment.delayUpdatedAt = new Date().toISOString();
      const extra = message ? ` Reception says: ${message}` : '';
      addNotice(appointment.patientId, `Your appointment is expected to start about ${delayMinutes} minutes later than planned. Your original booked time is unchanged.${extra}`, appointment.id);
      addNotice(appointment.doctorId, `${user.name} notified ${appointment.patientName} that the clinic is running about ${delayMinutes} minutes behind.`, appointment.id);
      save();
      return send(res, 200, { appointment });
    }
    const noticeMatch = url.pathname.match(/^\/api\/notifications\/([^/]+)\/read$/);
    if (req.method === 'POST' && noticeMatch) {
      const user = requireRole(req, res, ['patient', 'doctor', 'receptionist']); if (!user) return;
      const notice = (data.notifications[user.id] || []).find(n => n.id === noticeMatch[1]); if (notice) notice.read = true; save(); return send(res, 200, { ok: true });
    }
    if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'Not found' });
    const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const file = path.resolve(FRONTEND, requested);
    if (!file.startsWith(FRONTEND + path.sep) && file !== path.join(FRONTEND, 'index.html')) return send(res, 403, { error: 'Forbidden' });
    fs.readFile(file, (error, contents) => {
      if (error) { res.writeHead(404); return res.end('Not found'); }
      const type = file.endsWith('.css') ? 'text/css' : file.endsWith('.js') ? 'text/javascript' : 'text/html';
      res.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` }); res.end(contents);
    });
  } catch (error) { console.error(error); send(res, 500, { error: 'Something went wrong. Please try again.' }); }
});

server.listen(PORT, () => console.log(`Server is running at http://localhost:${PORT}`));

connectDB();
