# CarePath hospital appointment app

A small no-SQL prototype for coordinating hospital appointments. It follows the `backend/`, `Database/`, and `frontend/` folder layout from your AI Merchant Assistant example. Appointment and notification data is stored in a local JSON file.

## Run locally

1. Install Node.js if it is not already installed.
2. From this folder, run `npm start`.
3. Open [http://localhost:4000](http://localhost:4000).
4. Choose a role and use its demo account:

| Role | Email | Password |
| --- | --- | --- |
| Patient | `patient@care.test` | `Patient123!` |
| Receptionist | `reception@care.test` | `Reception123!` |
| Cardiologist · Dr. Meera Iyer | `doctor@care.test` | `Doctor123!` |
| Pediatrician · Dr. Arjun Nair | `arjun@care.test` | `Arjun123!` |
| Dermatologist · Dr. Sana Kapoor | `sana@care.test` | `Sana123!` |
| Orthopedist · Dr. Kabir Malhotra | `kabir@care.test` | `Kabir123!` |
| Neurologist · Dr. Ananya Rao | `ananya@care.test` | `Ananya123!` |

Patients can also choose **Create a patient account** on the sign-in screen to register with their own email and password. Receptionist and doctor access remains limited to the supplied demo accounts.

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

## Prototype limits

This is a local demonstration, not a production-ready medical system. It has demo receptionist and doctor accounts; patients can create their own accounts. Sign-in sessions are stored as hashed, expiring records in the local JSON file, so refreshing the page or restarting the local server keeps you signed in for up to eight hours. The JSON file is not designed for simultaneous writes, multiple clinics, deployment, or real patient records. Doctor availability supports weekly open/closed days, configurable clinic hours, and 30-minute slots. Use fictional data only.
