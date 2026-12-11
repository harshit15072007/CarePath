# CarePath hospital appointment app

A MongoDB-backed prototype for coordinating hospital appointments. It follows the `backend/`, `Database/`, and `frontend/` folder layout from your AI Merchant Assistant example.

## Run locally

1. Install Node.js and make a MongoDB database available.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` to your MongoDB connection string.
3. From this folder, run `npm start`.
4. Open [http://localhost:4000](http://localhost:4000).
5. Choose a role and use its demo account:

| Role | Sign-in name/email | Password |
| --- | --- | --- |
| Patient | `patient@care.test` | `Patient123!` |
| Receptionist | `reception@care.test` | `Reception123!` |
| Cardiologist · Dr. Meera Iyer | `Dr. Meera Iyer` | `Doctor123!` |
| Pediatrician · Dr. Arjun Nair | `Dr. Arjun Nair` | `Arjun123!` |
| Dermatologist · Dr. Sana Kapoor | `Dr. Sana Kapoor` | `Sana123!` |
| Orthopedist · Dr. Kabir Malhotra | `Dr. Kabir Malhotra` | `Kabir123!` |
| Neurologist · Dr. Ananya Rao | `Dr. Ananya Rao` | `Ananya123!` |

Patients can also choose **Create a patient account** on the sign-in screen to register with their own email and password. Doctors sign in with their registered name and password. Receptionists can add doctors from their dashboard by entering the doctor's name, specialty, and a password to share with them; doctor self-registration is not available.

## Included flow

- Patients submit their original note, write a short summary, review it, and approve it before sending.
- Receptionists see requests, book a time, and reschedule when plans change.
- Receptionists can set the doctor's weekly working days; patient preferences, timetable availability, and booking validation honor those days.
- Each doctor has an independent timetable, including working days and clinic hours. Reception can switch between doctors in the timetable view, and patient booking requests display each doctor's specialty.
- The patient and doctor see appointment updates in their own accounts.
- Doctors can review the original note and patient-approved summary before the visit. Receptionists receive scheduling details without the health notes.
- Sign-in is role-specific and the server checks the role on each protected action.

## Patient summaries

Patients can write a short summary or choose **Create AI draft**. Clicking that button sends the note to OpenRouter for processing; review and approve the draft before sharing it with the doctor. To enable AI drafts, add an OpenRouter API key to `.env`. API use may incur charges.

## MongoDB storage

Accounts, appointments, schedules, notifications, and sessions are stored in MongoDB collections. The application does not read or write `Database/data.json`. Demo accounts and default schedules are created in MongoDB when the app starts. Existing records that exist only in a JSON file are not imported automatically.

## Prototype limits

This is a local demonstration, not a production-ready medical system. It has demo receptionist and doctor accounts; patients can create their own accounts. Sign-in sessions are stored as hashed, expiring records in MongoDB and remain available for up to eight hours. Doctor availability supports weekly open/closed days, configurable clinic hours, and 30-minute slots. Use fictional data only.
