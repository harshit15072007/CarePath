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
| Doctor | `doctor@care.test` | `Doctor123!` |

Patients can also choose **Create a patient account** on the sign-in screen to register with their own email and password. Receptionist and doctor access remains limited to the supplied demo accounts.

## Included flow

- Patients submit their original note, generate or write a short summary, review it, and approve it before sending.
- Receptionists see requests, book a time, and reschedule when plans change.
- Receptionists can set the doctor's weekly working days; patient preferences, timetable availability, and booking validation honor those days.
- The patient and doctor see appointment updates in their own accounts.
- Doctors can review the original note and patient-approved summary before the visit. Receptionists receive scheduling details without the health notes.
- Sign-in is role-specific and the server checks the role on each protected action.

## AI summary setup

Copy `.env.example` to `.env` and add an OpenRouter API key to enable AI draft summaries. The app sends a patient note to the configured AI service only after the patient checks the consent box and selects **Create AI draft**. Patients can edit or write a summary manually and must approve it before submitting. API usage may incur charges.

## Prototype limits

This is a local demonstration, not a production-ready medical system. It has demo receptionist and doctor accounts; patients can create their own accounts. Sign-in sessions are stored as hashed, expiring records in the local JSON file, so refreshing the page or restarting the local server keeps you signed in for up to eight hours. The JSON file is not designed for simultaneous writes, multiple clinics, deployment, or real patient records. Doctor availability currently supports weekly open/closed days, with fixed clinic hours (9:00 AM–5:00 PM) and 30-minute slots. Use fictional data only.
