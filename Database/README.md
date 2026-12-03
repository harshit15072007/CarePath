# Local data store

The prototype uses `data.json`, created automatically on first run. It stores demo accounts, appointments, and notifications. This is a simple local JSON store, not a production database. Do not put real patient information in this prototype.

The same file also stores hashed demo sign-in sessions with an eight-hour expiry, so the local app can restore a session after refresh or server restart.
