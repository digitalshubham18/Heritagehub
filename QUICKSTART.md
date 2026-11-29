# HeritageHub: quick start

1. `npm install`
2. Open `.env.local` and set: `MONGODB_URI`, `AUTH_SECRET`, `TICKET_SECRET`, and for payments **`PLATFORM_UPI_ID`** (your UPI ID) and `PLATFORM_UPI_NAME`.
   Optional: `CRON_SECRET` (needed by the scheduled jobs), `PARKING_BOOK_ONLY_WHEN_OPEN` (true by default), `PLATFORM_CONTACT_EMAIL` (for the photo download).
3. `npm run seed` (first time only, loads demo sites), then `npm run dev` and open http://localhost:3000
4. **For speed, use production mode:** `npm run serve` (builds, then starts). `npm run dev` compiles each page the first time you open it, so every first click is slow by design; production mode does not.
5. **Ticket emails:** set either `RESEND_API_KEY` + `EMAIL_FROM` (verified domain), or the `SMTP_*` values (a Gmail App Password works, no domain needed). With neither, no email is sent.

Scheduled jobs (call with header `Authorization: Bearer <CRON_SECRET>`): `/api/cron/closing-alerts` every 10 to 15 minutes (closing reminders and no-show release).

Optional: `npm run photos:download` once, on a computer with internet, to host the photos yourself.

Admin pages added: Online UPI payments (`/admin/upi-payments`), 3D models (`/admin/models3d`). See `CHANGES.md` for everything that changed.
