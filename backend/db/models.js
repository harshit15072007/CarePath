const mongoose = require('mongoose');

const { Schema } = mongoose;

const userSchema = new Schema({
  _id: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, index: true },
  role: { type: String, enum: ['patient', 'owner', 'receptionist', 'doctor', 'admin'], required: true, index: true },
  clinicId: { type: String, index: true },
  active: { type: Boolean, default: true },
  specialty: String,
  salt: String,
  passwordHash: { type: String, required: true }
}, { versionKey: false });

const appointmentSchema = new Schema({
  _id: { type: String, required: true },
  patientId: { type: String, required: true, index: true },
  patientName: { type: String, required: true },
  doctorId: { type: String, required: true, index: true },
  clinicId: { type: String, index: true },
  doctorName: { type: String, required: true },
  specialty: String,
  originalMessage: String,
  summary: String,
  preferredTime: String,
  scheduledAt: String,
  status: { type: String, required: true, index: true },
  createdAt: String,
  visitStatus: String,
  visitType: String,
  followUpOf: String,
  delayMinutes: Number,
  delayUpdatedAt: String,
  emailReminderOptIn: { type: Boolean, default: false },
  reminderSentAt: String,
  cancelledAt: String
}, { strict: false, versionKey: false });

const scheduleSchema = new Schema({
  _id: { type: String, required: true },
  days: { type: [Number], default: [1, 2, 3, 4, 5] },
  startTime: { type: String, default: '09:00' },
  endTime: { type: String, default: '17:00' }
}, { versionKey: false });

const walkInQueueSchema = new Schema({
  _id: { type: String, required: true },
  clinicId: { type: String, required: true, index: true },
  doctorId: { type: String, required: true, index: true },
  doctorName: { type: String, required: true },
  patientName: { type: String, required: true },
  queueDate: { type: String, required: true, index: true },
  queueNumber: { type: Number, required: true },
  scheduledAt: String,
  status: { type: String, enum: ['waiting', 'in_service', 'completed', 'cancelled'], default: 'waiting', index: true },
  createdAt: { type: String, required: true },
  startedAt: String,
  completedAt: String
}, { versionKey: false });

const notificationSchema = new Schema({
  _id: { type: String, required: true },
  userId: { type: String, required: true, index: true },
  message: { type: String, required: true },
  appointmentId: String,
  createdAt: { type: String, required: true, index: true },
  read: { type: Boolean, default: false }
}, { versionKey: false });

const sessionSchema = new Schema({
  _id: { type: String, required: true },
  userId: { type: String, required: true, index: true },
  expiresAt: { type: Date, required: true, expires: 0 }
}, { versionKey: false });

const clinicSchema = new Schema({
  _id: { type: String, required: true },
  name: { type: String, required: true },
  ownerId: { type: String, required: true, index: true },
  createdAt: { type: String, required: true },
  facilityType: String,
  address: String,
  state: String,
  district: String,
  registrationType: String,
  registrationNumber: String,
  issuingAuthority: String,
  registrationExpiry: String,
  verificationStatus: { type: String, default: 'pending' },
  certificateName: String,
  certificateData: String,
  aiReview: {
    status: String,
    registryStatus: String,
    recommendation: String,
    summary: String,
    findings: [String],
    documentFields: Schema.Types.Mixed,
    sources: [Schema.Types.Mixed],
    reviewedAt: String,
    model: String
  },
  adminDecision: {
    status: String,
    notes: String,
    decidedAt: String,
    decidedBy: String
  }
}, { versionKey: false });

module.exports = {
  User: mongoose.models.CarePathUser || mongoose.model('CarePathUser', userSchema),
  Appointment: mongoose.models.CarePathAppointment || mongoose.model('CarePathAppointment', appointmentSchema),
  DoctorSchedule: mongoose.models.CarePathDoctorSchedule || mongoose.model('CarePathDoctorSchedule', scheduleSchema),
  WalkInQueue: mongoose.models.CarePathWalkInQueue || mongoose.model('CarePathWalkInQueue', walkInQueueSchema),
  Notification: mongoose.models.CarePathNotification || mongoose.model('CarePathNotification', notificationSchema),
  Session: mongoose.models.CarePathSession || mongoose.model('CarePathSession', sessionSchema),
  Clinic: mongoose.models.CarePathClinic || mongoose.model('CarePathClinic', clinicSchema)
};
