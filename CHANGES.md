# HeritageHub fixes

## 1. Speed
- `src/lib/images.ts`: photo links now point straight at the Wikimedia CDN at the size the screen needs (320 to 1280 px, `srcset`) instead of the slow `Special:FilePath` redirect that returned a ~1400 px original.
- `src/components/media.tsx`: top-of-page photos load first (`priority`), others lazy-load; the SVG illustration is removed from the page once the real photo is shown.
- `src/app/api/destinations/route.ts`: public list is cached 20 s (`src/lib/destinations-cache.ts`), concurrent requests share one build; browsers/CDN may cache 20 s.
- `layout.tsx`: preconnect to the photo host.

## 2. Original photos
- `src/lib/site-photos.ts`: destinations with fewer than 6 photos get the verified, credited photos of their heritage-directory entry (3,156-site catalogue, 1,770 with photos).

## 3. Parking only when the site is open
- `src/lib/parking-hours.ts` + `reserveParking`: arrival must be inside opening hours; today's time cannot be in the past; and the booking itself is allowed only while the site is open (IST). Set `PARKING_BOOK_ONLY_WHEN_OPEN=false` to allow advance booking at any hour (arrival still must be in hours).
- Parking page shows only valid arrival times and a "closed right now" notice.

## 4. UPI QR with exact amount
- Set `PLATFORM_UPI_ID` (your UPI ID) and `PLATFORM_UPI_NAME` in `.env.local`.
- `GET /api/pay/checkout-qr`: QR built on the server from the booking total (or the parking first-hour fee), never from the browser. No demo QR is ever shown to visitors: without a valid UPI ID it returns an error.
- Checkout (tickets) and parking prepay show the QR; the visitor enters the UTR, stored as the payment reference.
- Tests: `tests/parking-hours.test.ts`.

## 5. Gallery, credits, linked parking, offline tickets, closing alerts
- **3D gallery** (`src/components/gallery3d.tsx`): CSS 3D ring of all real photos, default tab on destination pages (needs 3+ photos). Illustrated scene and flat photo view remain as tabs.
- **Photo credits**: photographer and licence shown under the front photo (3D gallery and photo view), linked to the source page (`src/lib/site-photos.ts`).
- **Parking from a ticket**: "Reserve parking" on a ticket pre-fills destination, date, booking and an arrival 30 min before the slot (or the closest time inside opening hours).
- **Offline tickets**: confirmed tickets are saved on the visitor's device when opened; `/dashboard/tickets` shows them with no signal; cleared on sign-out. The page itself must have been opened once online (service worker `hh-staff-v2`).
- **Closing alerts**: `GET /api/cron/closing-alerts` (header `Authorization: Bearer $CRON_SECRET`, every 10 to 15 min) notifies + SMSes visitors whose parking is booked today when the site closes within the hour. Once per reservation.
- **Automatic UPI confirmation**: set `PAYMENT_PROVIDER=razorpay`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. Checkout then uses Razorpay (UPI included) and confirms payments by signature/webhook; the manual QR+UTR form is only used when Razorpay is off.
- Not built: true 3D monument models (no model files available).

## 6. Interactive 3D model (web search)
- `src/lib/models3d.ts` maps a destination slug to a freely licensed Sketchfab model; `src/components/model3d.tsx` shows it (loads only after a tap) with the required credit, plus the site's real photos underneath. CSP `frame-src` now allows sketchfab.com.
- Verified and added: **Taj Mahal** ("3D Taj mahal" by Mihir / hacked909, CC Attribution). It is an artist's reconstruction, not a scan.
- No freely licensed model was found for Red Fort, Agra Fort, Amber Fort, Qutub Minar, Vittala Temple or National Museum (results were paid CGTrader listings, old SketchUp files or Google Arts pages). Those sites keep the 3D photo gallery. To add a model later, add one row to `MODELS_3D`.

## 7. Admin tools, self-hosted photos, no-show release
- **Online UPI payments** (`/admin/upi-payments`, `src/app/api/admin/upi-payments`): lists visitor UPI QR payments (UTR, amount, booking or parking, visitor). Verify marks it checked. Reject cancels the ticket or parking, frees the seats or space, refunds nothing, tells the visitor, and is audit-logged; a ticket already used at the gate cannot be rejected. Operators see only their own sites. The older "UPI reconciliation" page (bank statement CSV, counter payments) is unchanged.
- **3D models admin** (`/admin/models3d`, admins only): paste a Sketchfab address, choose the site, enter creator and licence (commercial-use licences only), preview, save. Overrides the built-in Taj Mahal default; Remove restores it.
- **Self-hosted photos**: `npm run photos:download` (options `--slugs=a,b`, `--all`, `--dry`) copies photos to `public/site-photos` at 320/640/1280 px and records them in `src/data/local-photos.json`; the site then serves your copy and falls back to Wikimedia for the rest. Run it on a computer with internet access, set `PLATFORM_CONTACT_EMAIL` first, then deploy the folder and JSON.
- **No-show release**: the closing-alerts cron now also, after a site closes, marks today's unarrived parking reservations as no-shows, frees the space, and notifies the visitor (prepayment is forfeited, as before for past dates).
- New tests: `tests/new-things.test.ts`, `tests/parking-hours.test.ts` (both added to `npm test`).

## 8. Speed and ticket email
- **Speed**: Hindi font no longer preloaded; below-the-fold chart data on the home page loads only when scrolled near; hovering/touching a destination card pre-loads its data so the page opens filled in; self-hosted photos get a 1-year cache; DB connection pool sized; the payment request no longer waits for email and SMS one after the other. `npm run serve` runs the fast production build. **Running `npm run dev` is slow by design (compiles each page on first visit); use `npm run serve` to judge speed.**
- **Ticket email**: checkout now asks "Which email should we send your ticket to?" (pre-filled, editable, required). The ticket and QR are emailed there when payment succeeds. Each ticket shows where it was sent and has "Send to another email" (limit 5 per 10 min). The result is stored on the booking (`ticketEmail`). Only the ticket owner can change the address.
- **Email delivery**: added SMTP support (`SMTP_HOST/PORT/USER/PASS/FROM`, e.g. Gmail App Password) beside Resend. **Your `.env.local` had no email provider set, so no email was being sent at all.** Set one of the two.

## Ticket redesign, local guide dashboard, National Museum slide
- Ticket: new design (maroon arch panel, cream paper, skyline, perforated stub with QR). The photo is a real photo: our own copy, then the stored Wikimedia photos, then the lead photo from the place's Wikipedia article. The illustration only shows if every source fails.
- Local guides now have their own sign-in (role `guide`) and dashboard at /guide. Only the guide a visitor chose can accept or decline (server checks the request belongs to the signed-in guide). Operators and admins see requests but cannot answer them. Admin > Local guides creates the guide's sign-in. Demo: guide@heritagehub.test / Guide@123 (re-run `npm run seed`).
- Login page slideshow: National Museum now shows a real photo (several sources, Wikipedia fallback). You can also drop your own file at public/site-photos/national-museum-delhi.jpg.

## Phone links, QR that opens the ticket, real photo on the PDF, WhatsApp guidelines
- **Why the email buttons only worked on the laptop**: `APP_URL` was `http://localhost:3000`, and "localhost" means "this computer" on whichever device opens it. Every link (Open my ticket, Manage booking, SMS, reminders) pointed at your laptop. **Set `APP_URL=https://your-real-site` in `.env.local` / the Vercel project settings and restart.** New `src/lib/app-url.ts` is now the single place links are built: it uses `APP_URL` when it is public, otherwise Vercel's own address, and the server logs a warning (and Admin > System status shows one) when links would not open on a phone.
- **QR now opens the ticket**: the QR holds `https://your-site/ticket/HH1.<ref>.<signature>` instead of plain text. A phone camera opens the ticket page; gate scanners (staff scan page, devices, offline sync, lookup) read the signed code out of the address (`src/lib/scan-code.ts`). QR codes already issued as plain `HH1.…` text keep working at the gate.
- **"Ticket verified" screen** (`src/components/ticket-verified.tsx`): maroon/gold card with the site's real photo, Visitor, Ticket type, Site, Tickets and Scan status, like the design you sent. A cancelled or tampered link shows a red "Ticket not valid" card. Opening the page never checks anyone in; only gate staff can.
- **Real photo on the PDF ticket**: the arch on the PDF now holds the site's real photo (our copy, then the verified directory photos, then the Wikipedia lead photo). The drawn illustration is only used if every source fails.
- **WhatsApp guidelines**: "Get my guidelines on WhatsApp" is now on the ticket page, the signed-in ticket and the email, and always works. With no business number configured it opens WhatsApp with the whole guide typed in; press send once to keep it. The public page never puts the visitor's phone number in the link. The day-of message and the free reply flow now use the same full, numbered guidelines and the ticket link.
- **Guidelines**: every site now gets a complete list (ID and QR, entry window, security, clothing, conduct, photography, access) plus rules for its kind of site (fort, temple, museum, archaeological, monument) and for the seven demo sites. Anything a manager types is kept; the old generic seeded lines are not repeated.
- Tests: `tests/ticket-link.test.ts` (added to `npm test`).

## Staff-only "Ticket Verified", rating prompt, late arrivals, new welcome page
- **"Ticket Verified / Entry Granted" card is now staff-only.** Visitors, and anyone else who scans the QR with a phone camera or opens the link, see only the actual ticket (`/ticket/[code]`). The card shows when (a) a signed-in staff member, operator or admin opens that link (with an "Open in gate scanner" button), and (b) in the staff scanner (`/staff/scan`) for a valid ticket, switching to "ENTRY GRANTED / Checked In" right after staff record the entry. Opening the page never records an entry. Files: `ticket-verified.tsx`, `(public)/ticket/[code]/page.tsx`, `staff/scan/page.tsx`, `api/tickets/verify/route.ts` (now also returns site photos).
- **Rating request after the visit.** About `RATING_AFTER_MINUTES` (default 90) after gate staff checked a visitor in (or 5 min after check-out) they get an SMS + email with a link to `/rate/[code]`, a one-tap, phone-first rating page (big stars, quick tags, optional comment, no sign-in; works only for a booking that was really checked in). Sent once per booking, skipped if they already rated that site. The dashboard also shows a one-tap "How was your visit?" card. Files: `lib/visit-rating.ts`, `api/rate/[code]`, `(public)/rate/[code]`, `lib/reviews.ts`.
- **Visitors who do not arrive on time.** (1) `LATE_NUDGE_MINUTES` (default 10) after the slot starts: SMS + email "you can still enter until X", with the free once-only slot move. (2) After the entry window closes: the seats are released (as before) and the visitor is told what happened and what to do (ask gate staff, rebook, contact support). (3) The visitor dashboard shows a live "Running late" / "You missed your slot" alert. (4) A visitor who has not entered may now move once, free, to a slot that has not started yet even after their own slot began. Files: `lib/late-arrivals.ts`, `lib/arrival.ts`, `api/me/alerts`.
- **Cron:** nothing new to schedule. `GET /api/cron/no-shows` (every 15 min) now also runs the late-arrival messages and the rating requests; Admin > System status lists them as "late-arrivals" and "visit-ratings".
- **New first page after sign-in** (`components/welcome-hero.tsx`, `(tourist)/dashboard`): full-width photo slideshow of popular sites, time-of-day greeting, live countdown to today's visit, six large shortcut tiles, one-tap rating card, "Popular heritage sites" swipe row, and a "Did you know?" fact.
- **Every device:** explicit viewport (`viewport-fit=cover`, theme colour), larger touch targets, wrapped layouts from 320 px phones up. 
- Not run here: this environment had no network, so `npm install`, `npm run typecheck`, `npm test` and `npm run build` were not executed (only a syntax check of the changed files). Please run `npm run typecheck && npm test` once before deploying.

## Visual refresh and animation (whole site)
- **Design system** (`tailwind.config.ts`, `globals.css`, `components/ui.tsx`): new gold and maroon colours; warm layered background; gradient buttons with a light sweep on hover and a press effect; softer rounded inputs and cards that lift on hover; frosted-glass surfaces; moving gradient text; ornament divider; staggered fade-in for groups of elements. Because every page uses these shared pieces, the whole site picks up the new look.
- **Motion:** each page glides in on navigation (`app/template.tsx`); gold scroll-progress bar at the top (`scroll-progress.tsx`); numbers count up when they scroll into view (`counter.tsx`); floating cards, drifting colour glows and slow "Ken Burns" zoom on hero and sign-in photos. All motion is switched off for people who set "reduce motion" on their device.
- **Navigation and footer** (`shell.tsx`): frosted-glass header that shrinks on scroll, animated underline on links, new logo mark, animated mobile menu; richer footer with a wave edge and ornament; gradient sidebars for visitor, staff, admin and guide areas.
- **Home page, sign-in and welcome page:** animated hero (pulsing arch outlines, floating crowd cards, live-dot badge), count-up facts, glass sign-in card with moving gradient headline.
- Not run here: no network, so the new styles were not built or viewed in a browser. Run `npm run typecheck && npm run build`, then check the home page, sign-in and dashboard on a phone and a laptop.

## Booking page scrolling
- The page no longer slides sideways: `html`/`body` clip horizontal overflow, images/SVG/canvas never exceed their box, and the booking and checkout grids use `minmax(0, 1fr)` so long content cannot widen the page.
- Only the page scrolls on the booking page: the time-slot list no longer has its own scrollbar (it shows all slots, in two columns on tablets), and the booking panel is no longer "sticky", so it can never get stuck taller than the screen.

## Cancellation reason always reaches the visitor
- Every way a site can cancel a booking now saves who cancelled and the reason: the normal cancel button, closures, "UPI payment not found" rejections (these two paths used to save no reason, or showed "You cancelled this booking"), and pending bookings ended by a manager.
- The visitor sees it on the ticket, the My bookings list, the cancellation e-mail and SMS, the public ticket link, and as a red alert on the dashboard for 7 days. Staff and operators must still type a reason of at least 5 characters before a site cancellation is accepted.

## Payments list shows cancelled tickets
- In Payments and receipts, the Status column now says "cancelled" for a cancelled ticket (it used to keep showing "verifying" or "paid"), with a line under it saying whether you or the site cancelled it and the reason. A refund still shows under the amount.
- A booking cancelled while its payment was still being verified is now marked as not paid, so it no longer stays at "verifying".

## Cinematic redesign, round 2 (bolder, photo-led, animated)
- **Home page:** full-screen photographic hero. Real site photos cross-fade every 6 s with a slow zoom, the background drifts slower than the page as you scroll (parallax), golden dust floats, and the headline uses a moving gold gradient. Glass search bar, glass city chips, floating live-crowd cards, scroll cue. Below it, a never-ending strip of real photos (pauses on hover; each links to the site). Section headings now have a gold label and a self-drawing underline.
- **Destination cards:** image-first cards. The photo fills the card and zooms on hover, a light follows the mouse, the description slides up, and the arrow button spins. On touch screens the description is always shown.
- **Destinations page:** dark header band with drifting colour glows.
- **Signed-in pages:** warm gradient glow behind every page, a gold underline that draws under every page title, stat cards with gradient icon tiles that tilt on hover.
- New files: `components/cinematic.tsx` (hero backdrop, photo strip, section title). Motion is turned off for people who set "reduce motion".
- Not run here (no network): run `npm run typecheck && npm run build` and look at the home page, destinations and dashboard on a phone and laptop.

## Cinematic redesign, round 3 (every area)
- **Sign-in, register, forgot and reset password** (`auth-shell.tsx`): full-screen photo background of real heritage sites, golden dust, a promise with three icon points on the left, an ivory card with the form on the right (works on phones too).
- **Destination page:** full-width photo header with the site name over it, a slow zoom, rating, a "Book a time slot" button that scrolls to the booking panel, and Save. The gallery and 3D views follow below.
- **Booking:** animated 4-step progress bar (Choose a slot, Your details, Payment, Your ticket) at the top of checkout.
- **Inner pages:** About, Contact, Plan a visit, Season passes, Staff home and Admin home now start with a banner (`PageHero`) with drifting glows and a self-drawing underline. Staff uses terracotta, admin uses forest green.
- **All signed-in pages** (tickets, bookings, payments, staff, admin, operator, guide): content glides in block by block, table rows light up on hover.
- Not run here (no network): run `npm run typecheck && npm run build`, then look at login, a destination page, checkout and the dashboards on a phone and a laptop.

## Ticket layout overlap fixed
- On medium screens (about 640 to 1000 px, like a small tablet or a narrow window) the middle of the ticket is narrow, so the Date, Entry Time and Visitors cells ran into each other and "Visitors" was cut off. Now the three details stack as a tidy list at that width, show as three columns with the icon above the text on phones and wide screens, and long dates wrap inside their own cell. The place name, "Valid for One-time Entry", "Admits n visitors" and the reference are centred and wrap cleanly.

## Dashboards for every user and the remaining pages (landing and login untouched)
- **Dashboard chrome for tourist, staff, operator/admin and guide** (`shell.tsx`): every inner page now opens with a banner (area colour, big icon, "Good morning, Name", page name, today's date, drifting glows). Menu items have icon tiles that grow on hover, the profile avatar has a gold ring, tables have a tinted header, striped rows and a gold hover.
- **Home pages:** guide home now has the banner header (staff and admin home got theirs earlier, tourist home has the welcome slideshow).
- **Public feature pages:** Crowd status, Group and school visits and Heritage directory now start with the banner header, like About, Contact, Plan a visit and Season passes.
- The landing page and the login, register and password pages were not changed in this round.

## Final polish before deployment
- **Install and share:** web app manifest (installable on a phone's home screen, with shortcuts), app icons, favicon, a 1200x630 social preview picture (`public/og.png`) and full Open Graph / Twitter metadata, so a pasted link shows a proper card.
- **Search engines:** `robots.txt` (keeps private areas out) and a `sitemap.xml` that lists every public page and every bookable site.
- **Polished states:** animated 404 page, friendlier error page and a loading screen with a pulsing mark and shimmering blocks, all in the new style.
- **Deploy checklist:** `DEPLOY_CHECKLIST.md` (steps, environment variables, cron jobs, a 6-point phone test). `.env.example` has the new `RATING_AFTER_MINUTES` and `LATE_NUDGE_MINUTES`.
- Checks run here: a syntax check of all 384 source files and a check that every `@/` import resolves to a real export. Not run (no network): `npm install`, typecheck, tests, build.

## Reviews: one per visit, and the new review page
- **Submit once, no editing.** A visitor can review a site one time. The server refuses a second review (409, nothing is overwritten), including from a second tab or a double tap, and the database already has a unique index per visitor and site. After submitting, the page shows the same review locked with "Submitted on ... can't be changed". Only people who really visited (checked in at the gate, or a completed booking) can review. Files: `lib/reviews.ts` (`createReview`), `api/reviews`, `api/rate/[code]`.
- **New review page** (`components/review-form.tsx`), as in the design: ornate maroon-and-gold frame, "Share Your Experience" banner, "You visited ... on ...", the site photo in an arch, five gold stars with a word (Poor to Excellent), "Write a review (optional)" with a 500-character counter, four optional ratings (Management, Cleanliness, Information, Facilities), and a "Submit Review" button. Because it can't be undone, Submit asks "Yes, submit" once. It is used on both the phone link (`/rate/[code]`) and the signed-in My reviews page, and is single-column on phones.
- **Dashboard:** the stars on "How was your visit?" now open the review page with that rating filled in (a single tap no longer saves anything). Submitted reviews are listed below, locked.
- Comment limit is now 500 characters. The four aspect ratings are stored with the review (`aspects`).
- Not run here (no network): typecheck, tests and build.

## Destinations shows every heritage site; admin can open/close any site
- `/destinations` now lists bookable sites first, then ALL heritage sites (UNESCO + ASI) below with search, type and state filters and "Load more".
- New admin page **Heritage sites** (`/admin/heritage`): search/filter every site, **Close site** (with a reason) or **Reopen**.
  - Directory-only site: shown as "Closed" with the reason on every page.
  - Site with online booking: also stops new bookings, removes slots and refuses gate entry (`Destination.closedAll`). Existing bookings are kept; use "Close a site" to cancel and refund them.
- API: `PATCH /api/admin/heritage/[slug]` `{ closed, reason }`; `/api/heritage` gained `status=open|closed` and `unbooked=1`.

## Admin dashboard: "Open tickets for a UNESCO site"
- New section on `/admin` (`src/components/open-tickets.tsx`, admins only). Lists UNESCO sites that do not sell tickets yet, with search.
- **Open tickets** (one click) opens the booking form already filled in: name, place, map position, description, photos (with credits), hours, slot length, capacity, cancellation policy and Indian / foreign / child ticket categories.
- Every field stays editable. Hours, prices and capacity are suggested starting values, not official figures, so the existing "I have checked the official source" box must be ticked before **Open online booking** is enabled.
- Saving uses the existing `POST /api/destinations` flow: the site becomes bookable and leaves the list.
