# CarePath hospital appointment app

A MongoDB-backed prototype for coordinating hospital appointments. It follows the `backend/`, `Database/`, and `frontend/` folder layout from your AI Merchant Assistant example.

## Run locally

1. Install Node.js and make a MongoDB database available.
2. Set `MONGODB_URI` in your existing `.env` file.
3. From this folder, run `npm start`.
4. Open [http://localhost:4000](http://localhost:4000).
5. Choose a role and sign in. Patient and doctor demo accounts are available:

| Role | Sign-in name/email | Password |
| --- | --- | --- |
| Patient | `patient@care.test` | `Patient123!` |
| Receptionist | `reception@care.test` | `Reception123!` |
| Cardiologist · Dr. Meera Iyer | `Dr. Meera Iyer` | `Doctor123!` |
| Pediatrician · Dr. Arjun Nair | `Dr. Arjun Nair` | `Doctor123!` |
| Dermatologist · Dr. Sana Kapoor | `Dr. Sana Kapoor` | `Doctor123!` |
| Orthopedist · Dr. Kabir Malhotra | `Dr. Kabir Malhotra` | `Doctor123!` |
| Neurologist · Dr. Ananya Rao | `Dr. Ananya Rao` | `Doctor123!` |

Patients can create an account with their own email and password. A clinic owner chooses **Set up a clinic**, creates the clinic and owner account, and then signs in using the Owner role. The owner can add doctors and create receptionist accounts for that clinic. Doctors sign in with their registered name and password; receptionists use their email and password. Local demo credentials auto-fill on localhost when `CAREPATH_DEMO_CREDENTIALS=true`; demo staff accounts are disabled in production.

## Included flow

- Patients submit their original note, write a short summary, review it, and approve it before sending.
- Receptionists see requests, book a time, and reschedule when plans change.
- Receptionists can set the doctor's weekly working days; patient preferences, timetable availability, and booking validation honor those days.
- Each doctor has an independent timetable, including working days and clinic hours. Reception can switch between doctors in the timetable view, and patient booking requests display each doctor's specialty.
- The patient and doctor see appointment updates in their own accounts.
- Doctors can review the original note and patient-approved summary before the visit. Receptionists receive scheduling details without the health notes.
- Sign-in is role-specific and the server checks the role on each protected action.
- The first sign-in screen separates patient access from clinic-team access; owners, receptionists, and doctors choose their role inside the clinic section.
- Clinics, owners, staff, doctor schedules, appointments, and reception notifications are scoped to their clinic.

## Patient summaries

Patients can write a short summary or choose **Create AI draft**. Clicking that button sends the note to OpenRouter for processing; review and approve the draft before sharing it with the doctor. To enable AI drafts, add an OpenRouter API key to `.env`. API use may incur charges.

## MongoDB storage

Clinics, accounts, appointments, schedules, notifications, and sessions are stored in MongoDB collections. The application does not read or write `Database/data.json`. Local development seeds demo patient and doctor accounts. The receptionist demo account is enabled only when local demo autofill is configured; all seeded accounts are disabled when `NODE_ENV=production`. Existing records that exist only in a JSON file are not imported automatically.

## Clinic verification

New clinic sign-ups submit their registration details and a PDF certificate. The certificate and details are sent to OpenRouter for preliminary document analysis and official-source web search; uploaded certificates are stored in MongoDB and are only returned to an authenticated CarePath administrator. The AI report is advisory and the clinic remains unavailable to patients until an administrator approves it. Configure `CAREPATH_ADMIN_EMAIL` and `CAREPATH_ADMIN_PASSWORD` in the existing `.env` file (password must be at least 12 characters) to provision the platform administrator. The separate local admin portal is at [http://localhost:4000/admin/](http://localhost:4000/admin/); it is not linked from the public CarePath sign-in page. In production, host this portal on a separate admin-only domain with access controls. Clinic verification uses OpenRouter and its PDF/web-search services, which may incur API costs. Government registry coverage varies by state, so the AI can report that it could not verify an establishment online.

## Prototype limits

This is a local demonstration, not a production-ready medical system. Clinic owners create their own account and clinic, then create staff accounts. Owner sign-up is open and does not yet verify email addresses; production deployment should add email verification and operational controls before relying on newly created clinics. Sign-in sessions are stored as hashed, expiring records in MongoDB and remain available for up to eight hours. Doctor availability supports weekly open/closed days, configurable clinic hours, and 30-minute slots. Use fictional data only.
