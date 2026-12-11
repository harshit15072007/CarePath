const express = require('express');
const path = require('node:path');
const crypto = require('node:crypto');
const connectDB = require('./db/db');
const { User, Appointment, DoctorSchedule, Notification, Session } = require('./db/models');

const ROOT = path.join(__dirname, '..');
const FRONTEND = path.join(ROOT, 'frontend');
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

function sessionKey(token) { return crypto.createHash('sha256').update(token).digest('hex'); }
function safeUser(user) {
  const { _id, id, passwordHash, salt, ...rest } = user;
  return { id: id || _id, ...rest };
}
function plainDocument(document) {
  const value = document.toObject ? document.toObject() : document;
  const { _id, ...rest } = value;
  return { id: _id, ...rest };
}
function setSessionCookie(res, token, maxAge = 28800) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `hospital_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`);
}
function send(res, status, body) { return res.status(status).set('Cache-Control', 'no-store').json(body); }
function timeMinutes(value) {
  const [hours, minutes] = String(value || '').split(':').map(Number);
  return hours * 60 + minutes;
}
function doctorSchedule(doctorId, schedules) {
  return schedules.get(doctorId) || { days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '17:00' };
}
function validatePatientPreferredTime(value, schedule) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Choose a valid preferred date and time.';
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes < timeMinutes(schedule.startTime) || minutes + 30 > timeMinutes(schedule.endTime) || date.getMinutes() % 30 !== 0 || date.getSeconds() !== 0) return `Choose a 30-minute slot between ${schedule.startTime} and ${schedule.endTime}.`;
  if (!schedule.days.includes(date.getDay())) return 'This doctor is not available on that day. Choose another preferred date.';
  return null;
}
async function validateScheduleSlot(value, appointmentId, doctorId, schedules) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Choose a valid appointment time.';
  if (date.getTime() <= Date.now()) return 'Choose a future appointment time.';
  const schedule = doctorSchedule(doctorId, schedules);
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes < timeMinutes(schedule.startTime) || minutes + 30 > timeMinutes(schedule.endTime) || date.getMinutes() % 30 !== 0 || date.getSeconds() !== 0) return `Choose an open 30-minute slot between ${schedule.startTime} and ${schedule.endTime}.`;
  if (!schedule.days.includes(date.getDay())) return 'This doctor is not available on that day. Choose another date.';
  const overlapping = await Appointment.find({
    _id: { $ne: appointmentId }, doctorId, scheduledAt: { $exists: true, $nin: ['', null] }, status: { $in: ['confirmed', 'rescheduled'] }
  }).select('scheduledAt').lean();
  if (overlapping.some(item => Math.abs(new Date(item.scheduledAt).getTime() - date.getTime()) < 30 * 60 * 1000)) return 'That slot is already booked. Choose an open time from the doctor timetable.';
  return null;
}
async function addNotice(userId, message, appointmentId) {
  await Notification.create({ _id: crypto.randomUUID(), userId, message, appointmentId, createdAt: new Date().toISOString(), read: false });
}

async function ensureDemoData() {
  for (const demoUser of demoUsers) {
    let user = await User.findById(demoUser.id);
    if (!user) user = await User.create({ ...demoUser, _id: demoUser.id });
    const oldSpecialties = ['Cardiology', 'Pediatrics', 'Dermatology', 'Orthopedics', 'Neurology'];
    if (demoUser.specialty && (!user.specialty || oldSpecialties.includes(user.specialty))) {
      user.specialty = demoUser.specialty;
      await user.save();
    }
  }
  for (const doctor of demoUsers.filter(user => user.role === 'doctor')) {
    await DoctorSchedule.updateOne({ _id: doctor.id }, { $setOnInsert: { _id: doctor.id, ...defaultSchedules[doctor.id] } }, { upsert: true });
  }
}

async function authenticated(req, res, roles) {
  const cookie = (req.headers.cookie || '').split(';').map(value => value.trim()).find(value => value.startsWith('hospital_session='));
  const token = cookie?.slice('hospital_session='.length);
  if (!token) { send(res, 401, { error: 'Please sign in again.' }); return null; }
  const key = sessionKey(token);
  const session = await Session.findOne({ _id: key, expiresAt: { $gt: new Date() } }).lean();
  if (!session) { send(res, 401, { error: 'Please sign in again.' }); return null; }
  const user = await User.findById(session.userId).lean();
  if (!user) { send(res, 401, { error: 'Please sign in again.' }); return null; }
  if (roles && !roles.includes(user.role)) { send(res, 403, { error: 'This account does not have access to that action.' }); return null; }
  return safeUser(user);
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.post('/api/login', async (req, res, next) => {
  try {
    const role = String(req.body.role || '');
    const identity = role === 'doctor' ? String(req.body.name || '').trim().replace(/^dr\.?\s*/i, '') : String(req.body.email || '').trim().toLowerCase();
    const identityFilter = role === 'doctor'
      ? { name: new RegExp(`^(?:dr\\.?\\s*)?${identity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
      : { email: identity };
    const user = identity.length <= 254 ? await User.findOne({ ...identityFilter, role }).lean() : null;
    const password = String(req.body.password || '');
    const expectedHash = user && Buffer.from(user.passwordHash, 'hex');
    const attempt = user && crypto.scryptSync(password, user.salt || user._id, 64);
    const legacyAttempt = user && user.salt ? crypto.scryptSync(password, user._id, 64) : attempt;
    const matches = user && expectedHash?.length === 64 && (crypto.timingSafeEqual(attempt, expectedHash) || crypto.timingSafeEqual(legacyAttempt, expectedHash));
    if (!matches) return send(res, 401, { error: 'Those sign-in details do not match this role.' });
    const token = crypto.randomBytes(32).toString('hex');
    await Session.create({ _id: sessionKey(token), userId: user._id, expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000) });
    setSessionCookie(res, token);
    return send(res, 200, { user: safeUser(user) });
  } catch (error) { return next(error); }
});

app.post('/api/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (name.length < 2 || name.length > 100) return send(res, 400, { error: 'Enter your name (2–100 characters).' });
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: 'Enter a valid email address.' });
    if (password.length < 8 || password.length > 128) return send(res, 400, { error: 'Choose a password between 8 and 128 characters.' });
    if (await User.exists({ email })) return send(res, 409, { error: 'An account with this email already exists. Sign in instead.' });
    const id = crypto.randomUUID();
    const salt = crypto.randomBytes(16).toString('hex');
    const user = await User.create({ _id: id, name, email, role: 'patient', salt, passwordHash: crypto.scryptSync(password, salt, 64).toString('hex') });
    const token = crypto.randomBytes(32).toString('hex');
    await Session.create({ _id: sessionKey(token), userId: id, expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000) });
    setSessionCookie(res, token);
    return send(res, 201, { user: safeUser(user.toObject()) });
  } catch (error) {
    if (error.code === 11000) return send(res, 409, { error: 'An account with this email already exists. Sign in instead.' });
    return next(error);
  }
});

app.post('/api/doctors', async (req, res, next) => {
  try {
    const receptionist = await authenticated(req, res, ['receptionist']); if (!receptionist) return;
    const name = String(req.body.name || '').trim();
    const specialty = String(req.body.specialty || '').trim();
    const password = String(req.body.password || '');
    if (name.length < 2 || name.length > 100) return send(res, 400, { error: 'Enter the doctor’s full name (2–100 characters).' });
    if (!specialty || specialty.length > 80) return send(res, 400, { error: 'Enter a specialty (up to 80 characters).' });
    if (password.length < 8 || password.length > 128) return send(res, 400, { error: 'Set a password between 8 and 128 characters for the doctor.' });
    const namePattern = new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    if (await User.exists({ role: 'doctor', name: namePattern })) return send(res, 409, { error: 'A doctor with that name already exists.' });
    const id = crypto.randomUUID();
    const salt = crypto.randomBytes(16).toString('hex');
    const user = await User.create({
      _id: id, name, specialty, role: 'doctor', email: `doctor-${id}@carepath.invalid`, salt,
      passwordHash: crypto.scryptSync(password, salt, 64).toString('hex')
    });
    await DoctorSchedule.create({ _id: id, ...defaultSchedules.d1 });
    return send(res, 201, { doctor: safeUser(user.toObject()) });
  } catch (error) {
    if (error.code === 11000) return send(res, 409, { error: 'A doctor account with those details already exists.' });
    return next(error);
  }
});

app.post('/api/summarize', async (req, res) => {
  const user = await authenticated(req, res, ['patient']); if (!user) return;
  const originalMessage = String(req.body.originalMessage || '').trim();
  const outputLanguage = req.body.language === 'hi' ? 'Hindi' : 'English';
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
        ], max_tokens: 180, stream: false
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
});

app.post('/api/logout', async (req, res, next) => {
  try {
    const cookie = (req.headers.cookie || '').split(';').map(value => value.trim()).find(value => value.startsWith('hospital_session='));
    if (cookie) await Session.deleteOne({ _id: sessionKey(cookie.slice('hospital_session='.length)) });
    setSessionCookie(res, '', 0);
    return send(res, 200, { ok: true });
  } catch (error) { return next(error); }
});

app.get('/api/me', async (req, res, next) => {
  try {
    const user = await authenticated(req, res); if (!user) return;
    return send(res, 200, { user });
  } catch (error) { return next(error); }
});

app.get('/api/dashboard', async (req, res, next) => {
  try {
    const user = await authenticated(req, res, ['patient', 'receptionist', 'doctor']); if (!user) return;
    const filter = user.role === 'patient' ? { patientId: user.id } : user.role === 'doctor' ? { doctorId: user.id } : {};
    const [appointmentDocs, notifications, doctors, schedulesList] = await Promise.all([
      Appointment.find(filter).sort({ createdAt: -1 }).lean(),
      Notification.find({ userId: user.id }).sort({ createdAt: -1 }).lean(),
      User.find({ role: 'doctor' }).sort({ name: 1 }).lean(),
      DoctorSchedule.find({}).lean()
    ]);
    const appointments = appointmentDocs.map(item => {
      const value = plainDocument(item);
      if (user.role === 'receptionist') { delete value.originalMessage; delete value.summary; }
      return value;
    });
    return send(res, 200, {
      appointments,
      notifications: notifications.map(plainDocument),
      doctors: doctors.map(safeUser),
      schedules: Object.fromEntries(schedulesList.map(item => [item._id, { days: item.days, startTime: item.startTime, endTime: item.endTime }]))
    });
  } catch (error) { return next(error); }
});

app.post('/api/schedules', async (req, res, next) => {
  try {
    const user = await authenticated(req, res, ['receptionist']); if (!user) return;
    const doctorId = String(req.body.doctorId || '');
    const doctor = await User.findOne({ _id: doctorId, role: 'doctor' }).lean();
    const days = [...new Set((Array.isArray(req.body.days) ? req.body.days : []).map(Number))].sort((a, b) => a - b);
    const startTime = String(req.body.startTime || '');
    const endTime = String(req.body.endTime || '');
    if (!doctor) return send(res, 400, { error: 'Choose a valid doctor.' });
    if (days.some(day => !Number.isInteger(day) || day < 0 || day > 6)) return send(res, 400, { error: 'Choose valid days of the week.' });
    if (!/^([01]\d|2[0-3]):(00|30)$/.test(startTime) || !/^([01]\d|2[0-3]):(00|30)$/.test(endTime) || timeMinutes(endTime) - timeMinutes(startTime) < 30) return send(res, 400, { error: 'Choose clinic hours in 30-minute increments, with at least one appointment slot.' });
    const bookings = await Appointment.find({ doctorId, scheduledAt: { $exists: true, $nin: ['', null] }, status: { $in: ['confirmed', 'rescheduled'] } }).select('scheduledAt').lean();
    if (bookings.some(item => !days.includes(new Date(item.scheduledAt).getDay()))) return send(res, 409, { error: 'A booked appointment falls on a day you are closing. Reschedule it first.' });
    if (bookings.some(item => {
      const date = new Date(item.scheduledAt); const minutes = date.getHours() * 60 + date.getMinutes();
      return minutes < timeMinutes(startTime) || minutes + 30 > timeMinutes(endTime);
    })) return send(res, 409, { error: 'A booked appointment falls outside these clinic hours. Reschedule it first.' });
    await DoctorSchedule.updateOne({ _id: doctorId }, { $set: { days, startTime, endTime } }, { upsert: true });
    return send(res, 200, { schedules: { [doctorId]: { days, startTime, endTime } } });
  } catch (error) { return next(error); }
});

app.post('/api/appointments', async (req, res, next) => {
  try {
    const user = await authenticated(req, res, ['patient']); if (!user) return;
    const patientName = String(req.body.patientName || '').trim();
    const preferredTime = String(req.body.preferredTime || '').trim();
    const originalMessage = String(req.body.originalMessage || '').trim();
    const summary = String(req.body.approvedSummary || '').trim();
    const doctor = await User.findOne({ _id: String(req.body.doctorId || ''), role: 'doctor' }).lean();
    if (!patientName || patientName.length > 100) return send(res, 400, { error: 'Enter the patient’s full name (up to 100 characters).' });
    if (!preferredTime || !Number.isFinite(new Date(preferredTime).getTime()) || new Date(preferredTime).getTime() <= Date.now()) return send(res, 400, { error: 'Choose a valid future preferred date and time.' });
    if (!doctor) return send(res, 400, { error: 'Choose a doctor.' });
    const schedule = doctorSchedule(doctor._id, new Map([[doctor._id, await DoctorSchedule.findById(doctor._id).lean()]]));
    const clinicTimeError = validatePatientPreferredTime(preferredTime, schedule);
    if (clinicTimeError) return send(res, 400, { error: clinicTimeError });
    if (!originalMessage || originalMessage.length > 1200) return send(res, 400, { error: 'Add your original message (up to 1,200 characters).' });
    if (!summary || summary.length > 500) return send(res, 400, { error: 'Add a summary of up to 500 characters.' });
    if (req.body.summaryApproved !== true) return send(res, 400, { error: 'Review and approve the summary before sending your request.' });
    const appointment = await Appointment.create({ _id: crypto.randomUUID(), patientId: user.id, patientName, doctorId: doctor._id, doctorName: doctor.name, specialty: doctor.specialty, originalMessage, summary, preferredTime, scheduledAt: '', status: 'requested', createdAt: new Date().toISOString() });
    await addNotice('r1', `${patientName} requested an appointment.`, appointment._id);
    return send(res, 201, { appointment: plainDocument(appointment) });
  } catch (error) { return next(error); }
});

app.post('/api/appointments/:id/revisit', async (req, res, next) => {
  try {
    const user = await authenticated(req, res, ['patient']); if (!user) return;
    const previous = await Appointment.findOne({ _id: req.params.id, patientId: user.id });
    if (!previous) return send(res, 404, { error: 'Previous visit not found.' });
    if (!previous.scheduledAt || !['confirmed', 'rescheduled'].includes(previous.status) || previous.visitStatus !== 'completed') return send(res, 400, { error: 'You can request a revisit after your doctor marks the visit completed.' });
    if (await Appointment.exists({ followUpOf: previous._id, status: { $in: ['requested', 'confirmed', 'rescheduled'] } })) return send(res, 409, { error: 'A revisit request is already active for this visit.' });
    const preferredTime = String(req.body.preferredTime || '').trim();
    const update = String(req.body.message || '').trim();
    if (!preferredTime || !Number.isFinite(new Date(preferredTime).getTime()) || new Date(preferredTime).getTime() <= Date.now()) return send(res, 400, { error: 'Choose a valid future preferred date and time.' });
    const scheduleDoc = await DoctorSchedule.findById(previous.doctorId).lean();
    const schedule = scheduleDoc || { days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '17:00' };
    const clinicTimeError = validatePatientPreferredTime(preferredTime, schedule);
    if (clinicTimeError) return send(res, 400, { error: clinicTimeError });
    if (update.length > 1200) return send(res, 400, { error: 'Keep the update under 1,200 characters.' });
    const appointment = await Appointment.create({
      _id: crypto.randomUUID(), patientId: user.id, patientName: previous.patientName, doctorId: previous.doctorId,
      doctorName: previous.doctorName, specialty: previous.specialty, originalMessage: update ? `${previous.originalMessage}\n\nPatient update since last visit: ${update}` : previous.originalMessage,
      summary: previous.summary, preferredTime, scheduledAt: '', status: 'requested', createdAt: new Date().toISOString(), visitType: 'follow-up', followUpOf: previous._id
    });
    await Promise.all([
      addNotice('r1', `${previous.patientName} requested a revisit with ${previous.doctorName}.`, appointment._id),
      addNotice(previous.doctorId, `${previous.patientName} requested a revisit after their previous appointment.`, appointment._id)
    ]);
    return send(res, 201, { appointment: plainDocument(appointment) });
  } catch (error) { return next(error); }
});

app.post('/api/appointments/:id/visit-status', async (req, res, next) => {
  try {
    const user = await authenticated(req, res, ['doctor']); if (!user) return;
    const appointment = await Appointment.findOne({ _id: req.params.id, doctorId: user.id });
    if (!appointment) return send(res, 404, { error: 'Appointment not found.' });
    if (!appointment.scheduledAt || !['confirmed', 'rescheduled'].includes(appointment.status)) return send(res, 400, { error: 'Only a booked appointment can have a visit status.' });
    if (req.body.visitStatus !== 'completed') return send(res, 400, { error: 'The visit can only be marked completed.' });
    const changed = appointment.visitStatus !== 'completed';
    appointment.visitStatus = 'completed';
    await appointment.save();
    if (changed) await addNotice(appointment.patientId, `${user.name} marked your visit completed.`, appointment._id);
    return send(res, 200, { appointment: plainDocument(appointment), changed });
  } catch (error) { return next(error); }
});

async function saveAppointmentBooking(req, res, next, isReschedule) {
  try {
    const user = await authenticated(req, res, ['receptionist']); if (!user) return;
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return send(res, 404, { error: 'Appointment not found.' });
    if (!req.body.scheduledAt) return send(res, 400, { error: isReschedule ? 'Choose a new appointment time.' : 'Choose an appointment time.' });
    const scheduleDoc = await DoctorSchedule.findById(appointment.doctorId).lean();
    const schedules = new Map(scheduleDoc ? [[appointment.doctorId, scheduleDoc]] : []);
    const slotError = await validateScheduleSlot(req.body.scheduledAt, appointment._id, appointment.doctorId, schedules);
    if (slotError) return send(res, 409, { error: slotError });
    appointment.scheduledAt = new Date(req.body.scheduledAt).toISOString();
    appointment.status = isReschedule ? 'rescheduled' : 'confirmed';
    appointment.visitStatus = isReschedule ? 'waiting' : (appointment.visitStatus || 'waiting');
    await appointment.save();
    const time = new Date(appointment.scheduledAt).toLocaleString();
    const patientMessage = isReschedule ? `Your appointment time has changed. New time: ${time}. Please contact reception if this does not work for you.` : `Your appointment is booked for ${time}.`;
    const doctorMessage = isReschedule ? `Updated appointment: ${appointment.patientName} at ${time}.` : `New appointment: ${appointment.patientName} at ${time}.`;
    await Promise.all([
      addNotice(appointment.patientId, patientMessage, appointment._id),
      addNotice(appointment.doctorId, doctorMessage, appointment._id)
    ]);
    return send(res, 200, { appointment: plainDocument(appointment) });
  } catch (error) { return next(error); }
}
app.post('/api/appointments/:id/book', (req, res, next) => saveAppointmentBooking(req, res, next, false));
app.post('/api/appointments/:id/reschedule', (req, res, next) => saveAppointmentBooking(req, res, next, true));

app.post('/api/appointments/:id/delay', async (req, res, next) => {
  try {
    const user = await authenticated(req, res, ['receptionist']); if (!user) return;
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return send(res, 404, { error: 'Appointment not found.' });
    if (!appointment.scheduledAt || !['confirmed', 'rescheduled'].includes(appointment.status) || appointment.visitStatus === 'completed') return send(res, 400, { error: 'Only an active booked appointment can receive a delay update.' });
    const delayMinutes = Number(req.body.delayMinutes);
    const message = String(req.body.message || '').trim();
    if (!Number.isInteger(delayMinutes) || delayMinutes < 5 || delayMinutes > 240) return send(res, 400, { error: 'Choose a delay between 5 and 240 minutes.' });
    if (message.length > 200) return send(res, 400, { error: 'Keep the message under 200 characters.' });
    appointment.delayMinutes = delayMinutes;
    appointment.delayUpdatedAt = new Date().toISOString();
    await appointment.save();
    const extra = message ? ` Reception says: ${message}` : '';
    await Promise.all([
      addNotice(appointment.patientId, `Your appointment is expected to start about ${delayMinutes} minutes later than planned. Your original booked time is unchanged.${extra}`, appointment._id),
      addNotice(appointment.doctorId, `${user.name} notified ${appointment.patientName} that the clinic is running about ${delayMinutes} minutes behind.`, appointment._id)
    ]);
    return send(res, 200, { appointment: plainDocument(appointment) });
  } catch (error) { return next(error); }
});

app.post('/api/notifications/:id/read', async (req, res, next) => {
  try {
    const user = await authenticated(req, res, ['patient', 'doctor', 'receptionist']); if (!user) return;
    await Notification.updateOne({ _id: req.params.id, userId: user.id }, { $set: { read: true } });
    return send(res, 200, { ok: true });
  } catch (error) { return next(error); }
});

app.use('/api', (req, res) => send(res, 404, { error: 'Not found' }));
app.use(express.static(FRONTEND, { index: 'index.html', fallthrough: true }));
app.use((req, res) => res.status(404).type('text/plain').send('Not found'));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) return send(res, 400, { error: 'Invalid JSON request.' });
  console.error('Request failed:', error.name || 'Error');
  return send(res, 500, { error: 'Something went wrong. Please try again.' });
});

async function start() {
  await connectDB();
  await Promise.all([User.init(), Appointment.init(), DoctorSchedule.init(), Notification.init(), Session.init()]);
  await ensureDemoData();
  app.listen(PORT, () => console.log(`Server is running at http://localhost:${PORT}`));
}
start().catch(error => {
  console.error('CarePath could not start:', error.message);
  process.exit(1);
});
