# FitPro Booking System

A mobile web app for **FitPro Personal Trainers**, a home personal-training company in Amman, Jordan.

**The problem:** clients book through WhatsApp and the secretary, which is slow and causes double bookings.
**The fix:** clients book a free time directly in the app, the secretary books for clients who call, and the
database makes double booking impossible.

- Opens in any phone browser, with nothing to download (NFR-05)
- Has real sign-up and log-in, and one shared database for all users
- Comes in English and Arabic, with right-to-left layout for Arabic (NFR-04)
- Uses Jordanian dinars (JOD). Payment methods are Cash or CliQ

| | |
|---|---|
| Live app | `https://YOUR-PROJECT.vercel.app` (you get this link in Step 4 below) |
| Roles | Client, Trainer, Secretary, Manager |
| Tech | React + Vite (screens), Supabase (log-in + PostgreSQL database), Vercel (free hosting) |

---

## Test accounts

These accounts are created by `supabase/setup.sql`.

| Role | Email | Password |
|---|---|---|
| Client (Sara) | `sara@fitpro-demo.com` | `Client#2026` |
| Trainer (Ahmad) | `ahmad@fitpro-demo.com` | `Trainer#2026` |
| Secretary | `secretary@fitpro-demo.com` | `Secretary#2026` |
| Manager | `manager@fitpro-demo.com` | `Manager#2026` |
| Extra client, no package (Omar) | `omar@fitpro-demo.com` | `Client#2026` |
| Trainer (Mohammad Ali) | `mohammad@fitpro-demo.com` | `Trainer#2026` |
| Trainer (Khaled Hasan) | `khaled@fitpro-demo.com` | `Trainer#2026` |

The extra client Omar is only there so the demo can show a client **without** a package (FR-14) and an
**expired** package (FR-15).

## Sample data

All dates count from **the day you run the setup file**, so they always lie in the future during a demo:

- Trainer Ahmad has available times on the **next Sunday** at 4, 5 and 6 PM.
- Trainer Mohammad Ali has free times tomorrow (9 and 10 AM) and the day after (6 PM). Trainer Khaled Hasan
  has free times tomorrow (5 PM), the day after (7 PM) and in 3 days (11 AM).
- Sara booked Ahmad at 5 PM on that Sunday, so **5 PM is not available** (only 4 PM and 6 PM are shown).
- Sara has a package of **8 sessions with 5 remaining**. Its purchase date is 20 days before setup.
- Ahmad has a **Booked session for Sara that started earlier today**, so you can test *End session* and *Record payment* right away.
- Omar has **one ended session with no payment recorded**, which shows FR-08. He also has one ended session that was paid in cash (12 JOD) and an expired package, so he can test **Buy a package**.

**Refresh the demo before presenting.** The sample dates are fixed on the day you run the setup. If a week or
more has passed, or you have already used the sample sessions, open the Supabase **SQL Editor** and run:

```sql
select public.seed_demo_data();
```

This puts the sample data back, dated from today, and resets the test-account passwords. Accounts that other
people created are kept.

---

## How it is deployed (one-time setup, about 20 minutes)

You need three free accounts: **GitHub** (you already have one), **Supabase** and **Vercel**. You don't need to
install anything to deploy.

### Step 1: Create the Supabase project (database + log-in)

1. Go to <https://supabase.com>, click **Start your project** and sign in with GitHub.
2. Click **New project**:
   - Name: `fitpro-booking`
   - Database password: click **Generate a password** and keep it somewhere safe. The app doesn't need it.
   - Region: pick one close to Jordan, for example *Central EU (Frankfurt)*.
   - Click **Create new project** and wait about 2 minutes.

### Step 2: Create the tables, rules, sample data and test accounts

1. In the left menu, open **SQL Editor** and click **New query** (or the **+** button).
2. Open the file [`supabase/setup.sql`](supabase/setup.sql) from this repository on GitHub, click the
   **Copy raw file** button, and paste everything into the editor.
3. Click **Run**. Supabase may warn about a "destructive operation", because the file resets the demo data.
   Click **Run this query**.
4. The result should be one row called `seed_demo_data`. If you ran an older version of this file before, just run
   the new one: it upgrades the tables to the final ERD and keeps existing sessions, each linked to a time. To check, open **Table Editor** and you should see
   the tables `users`, `available_times`, `sessions`, `packages`, `payments`, `notifications` and `app_settings`.

### Step 3: Two settings and two keys

1. **Turn off e-mail confirmation**, so a new user can log in right after signing up:
   **Authentication → Sign In / Providers → Email** → switch off **Confirm email** → **Save**.
   (In older dashboards this is under *Authentication → Providers → Email*.)
   On the same screen, set **Minimum password length** to **8** and **Password requirements** to
   **Letters and digits** → **Save**. (The database only receives an encrypted password, so this rule is
   enforced by Supabase Auth. The sign-up screen checks it too.)
2. **Copy the two values the app needs.** Click the **Connect** button at the top of the project, or go to
   **Project Settings → API Keys**. Copy:
   - the **Project URL**, which looks like `https://abcdefghij.supabase.co`
   - the **anon public** key (under *Legacy API keys*) **or** the **Publishable key** (`sb_publishable_…`).
     Either one works.

   These two values are safe to put in a website. The database security rules protect the data. Never copy
   the `service_role` or **Secret** key anywhere.

### Step 4: Put the app online with Vercel

1. Go to <https://vercel.com> and click **Sign Up**, then **Continue with GitHub**.
2. Click **Add New… → Project**. If `fitpro-booking` isn't listed, click **Adjust GitHub App Permissions**,
   allow access to the `fitpro-booking` repository, and come back.
3. Click **Import** next to `fitpro-booking`. Vercel detects **Vite** by itself, so leave the build settings
   as they are.
4. Open **Environment Variables** and add two of them:

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | your Project URL from Step 3 |
   | `VITE_SUPABASE_ANON_KEY` | your anon public key (or publishable key) from Step 3 |

5. Click **Deploy**. After about a minute you get a public link like `https://fitpro-booking-xxxx.vercel.app`.
   Open it on your phone.
6. Optional: on the phone, use **Add to Home Screen** (Safari → Share, or Chrome → menu) so the app opens
   like an app.

From now on, every change pushed to the `main` branch on GitHub is put online by Vercel automatically.
If you change an Environment Variable later, go to **Deployments → ⋯ → Redeploy**.

### Things to know about the free plans

- **A free Supabase project is paused after about 7 days with no activity.** Before your presentation, log in
  to supabase.com and click **Restore project** if you see it. Then run `select public.seed_demo_data();`
  to refresh the sample dates.
- The session price used by FR-14 is stored in one place: **Table Editor → `app_settings` →
  `session_price_jod`** (**12 JOD**). The price comes from the **Lab 03 interview** (Lab 02 had assumed
  15 JOD). Change it there if needed. No code change is needed.

---

## How to run it on your own computer (optional)

1. Install **Node.js 20 or newer** from <https://nodejs.org> (the "LTS" button).
2. Download this repository (on GitHub: **Code → Download ZIP**) and unzip it.
3. In the folder, copy `.env.example` to a new file named `.env` and paste in your two Supabase values.
4. Open a terminal in the folder and run:

   ```bash
   npm install
   ```

   ```bash
   npm run dev
   ```

5. Open the link it prints (usually <http://localhost:5173>). To see it on your phone, the phone must be on the
   same Wi-Fi. Run `npm run dev -- --host` and open the "Network" link it prints.

---

## How the requirements are built

### Functional requirements

| ID | What it does | Where |
|---|---|---|
| FR-01 | Client sees the trainer's available times | `ChooseTrainerDay.jsx`, `AvailableTimes.jsx` |
| FR-02 | Client books a free time directly | `AvailableTimes.jsx` → database function `book_session` |
| FR-03 | The booked time is no longer offered: `available_times.is_booked` becomes true (the row is kept, and the session points to it through `sessions.time_id`) | `book_session` (in the same safe step as the booking). Client and Secretary screens list only `is_booked = false` |
| FR-04 | Trainer adds or removes his available times per day | `MyAvailableTimes.jsx`. Booked times are shown as *Booked* and cannot be removed. The database refuses past or overlapping times |
| FR-05 | Client sees the sessions remaining in his package (and can buy one when he has none) | `ClientHome.jsx` → `buy_package` |
| FR-06 | Ending a session deducts one session from the package | `SessionDetails.jsx` → `end_session`. Trainer Home lists past sessions not ended yet |
| FR-07 | Trainer records payment: amount, date, Cash/CliQ, client | `RecordPayment.jsx` → `record_payment` |
| FR-08 | Manager sees ended sessions with no payment recorded | `UnpaidSessions.jsx` |
| FR-09 | Trainer is notified when a client cancels | `cancel_session` creates the notification. Shown in `Notifications.jsx` |
| FR-10 | Reminder 1 hour before the session | `run_scheduled_jobs`. Shown in `Notifications.jsx` |
| FR-11 | Reminder 24 hours before, if booked more than 24 hours before | `run_scheduled_jobs`. Shown in `Notifications.jsx` |
| FR-12 | Secretary books for a client who called or sent a WhatsApp message | `BookForClient.jsx`, then the same booking flow |
| FR-13 | Client cancels a booked session | `MySessions.jsx` → `cancel_session` |
| FR-14 | Cancelling less than 24 hours before counts as used: package −1, or an unpaid payment for the session price | `cancel_session`. The warning is in `MySessions.jsx` |
| FR-15 | A package ends 2 months after the purchase date | `packages.expiry_date` (calculated) and `run_scheduled_jobs` sets `active = false` |
| FR-18 | A user views and corrects his own personal data (full name and phone; email and role are read-only), with the same rules as Sign up | `Settings.jsx` → database function `update_my_profile`, which changes only `full_name` and `phone` of the caller's own row. Direct updates of `users` stay Manager-only (RLS), so nobody can change his own role or data consent |
| FR-19 | Manager adds or removes a Trainer or Secretary account | `UsersRoles.jsx`: the Manager makes a user a Trainer or Secretary by changing his role, and removes it by changing the role back to Client. Accounts are not deleted, so their old sessions and payments stay correct |
| FR-21 | Manager sees all bookings and recorded payments in one place | `AllBookings.jsx` (route `/bookings`): every session, newest first, with date and time, client, trainer, status and payment (*Paid* or *Unpaid* + amount, or *No payment*), and a status filter. Opened from the Dashboard (*Today*, *Upcoming* and the *All bookings* button) |

### Non-functional requirements

| ID | How |
|---|---|
| NFR-01 | Booking takes 5 taps: trainer → day (days with free times have a green dot) → *Show available times* → time → *Book*. This takes well under 2 minutes |
| NFR-02 | **Row Level Security** in the database (`setup.sql` part 6). A trainer's queries only return his own sessions and his own clients' users, packages and payments, whatever the screens ask for. This is tested in `supabase/tests/test.sql` |
| NFR-03 | The sign-up button stays disabled until the consent box is ticked, **and** the database refuses any sign-up without consent (`handle_new_user`) |
| NFR-04 | English/Arabic switch on the Welcome, Log in, Sign up and Account settings screens. Arabic switches the page to right-to-left |
| NFR-05 | It's a normal website that works on any phone browser |

### Session life (FSM)

`status` is exactly one of **Booked, Ended, Cancelled, Late Cancelled**. The screens can't change it
directly. Only these database functions can:

| Transition | Function | Rule |
|---|---|---|
| (new) → Booked | `book_session` | By a Client (FR-02) or the Secretary (FR-12). `booked_by` = Client or Secretary |
| Booked → Ended | `end_session` | Only the session's own trainer, and only from its start time. With a package: remaining − 1 (FR-06) |
| Booked → Cancelled | `cancel_session` | The client cancels with 24 hours or more left. Nothing is deducted. The trainer is notified (FR-09). The time becomes available again (new free row) |
| Booked → Late Cancelled | `cancel_session` | Less than 24 hours left. With a package: remaining − 1. Without one: an unpaid payment for the session price. The trainer is notified (FR-14, FR-09). The time becomes available again if it is still in the future |
| Ended / Cancelled / Late Cancelled | none | Final: ending or cancelling them again is refused |

### Booking flowchart

| Step | In the app |
|---|---|
| 1 | Trainer adds times in **My available times** |
| 2–3 | Client (or the Secretary, after choosing the client) chooses the trainer and the day |
| 4 | If the day has no times: *"No available times on this day"*, and the user stays on the day choice |
| 5 | **Available times** screen: choose a time, press **Book** |
| 6 | `book_session` sets `is_booked = true` **only if it is still false**, in one database statement, and books in the same transaction. If two people press Book at the same moment, the second one waits, finds `is_booked = true` and sees *"This time is not available"*, and the list reloads. Two more guards: `sessions.time_id` is UNIQUE (one time, one session), and a trainer cannot have two active sessions at the same moment. Tested with 2 and with 10 simultaneous connections: exactly one booking succeeded each time |
| 7 | The time is marked `is_booked = true` (FR-03), the session is created as **Booked** with `time_id` pointing to that time, and the confirmation is shown |

### Notifications and reminders: what was built

Real push notifications or SMS need paid services and phone permissions, so FR-09, FR-10 and FR-11 are shown
in an **in-app Notifications screen**, for the Client and the Trainer.

- **FR-09** is created at the moment the client cancels.
- **FR-10 and FR-11** are created by the database function `run_scheduled_jobs()`. It runs every 5 minutes
  through Supabase's scheduler (`pg_cron`, job name `fitpro-jobs`), and also every time a Home or Notifications
  screen opens. So a reminder appears as soon as it is due, even if the scheduler is off. The user sees it the
  next time they open the app. Nothing is sent to the phone.

### Database tables (match the final ERD)

| ERD entity | Table | Columns |
|---|---|---|
| User | `users` | id (= user_id), full_name, email, phone, role (Client / Trainer / Secretary / Manager), data_consent |
| Available_Time | `available_times` | id (= time_id), trainer_id → users, date, start_time, end_time, is_booked |
| Session | `sessions` | id (= session_id), client_id → users, trainer_id → users, time_id → available_times (**unique**, required), package_id → packages, date_time, booked_by (Client / Secretary), booked_at, status |
| Package | `packages` | id (= package_id), client_id → users, total_sessions, remaining_sessions, purchase_date, expiry_date (= purchase_date + 2 months), active |
| Payment | `payments` | id (= payment_id), session_id → sessions (**unique**), amount (JOD), date, method (Cash / CliQ), paid (true / false) |

The ERD relationships are kept: a User **offers** Available_Times, **books** and **runs** Sessions and **owns**
Packages; an Available_Time is **booked in** at most one Session (`sessions.time_id` is unique); a Package
**covers** Sessions; a Session **has** zero or one Payment (`payments.session_id` is unique). A payment has no client column: its client is
`payments.session_id → sessions.client_id`.

In the database each primary key column is called `id`. The ERD calls it `user_id`, `time_id`, `session_id`,
`package_id` and `payment_id`. The foreign keys use the ERD names.

**Added during implementation (not in the ERD or the DFD):**

| Table | Why |
|---|---|
| `notifications` (id, user_id, session_id, type, created_at) | Added during implementation for FR-09, FR-10 and FR-11, because the DFD has no data store for notifications |
| `app_settings` (session_price_jod) | Holds the demo session price used by FR-14 (12 JOD, from the Lab 03 interview, see above) |

Supabase also has its own login tables in the separate `auth` schema (for example `auth.users`, which stores
passwords). They are part of the Supabase service, not of this design. `users.id` points to `auth.users.id`.

### Decisions to know about

- Sign-up always creates a **Client**. Only the Manager can change roles (**Users and roles** screen). This is
  enforced by the database.
- Cancelling a future session makes its time **available again**: `cancel_session` keeps the old time row
  (still `is_booked = true` and linked to the cancelled session, so each time has at most one session, as in
  the ERD) and adds a **new** free row with the same trainer, date, start and end. Another client can book it.
  The deduction rules (FR-14) and the trainer notification (FR-09) do not change.
- Sign-up checks (in the screen **and** in the database): full name of at least 2 letters, Arabic or English
  letters and spaces only; an email like `name@example.com`; a Jordanian mobile number of 10 digits starting
  with 077, 078 or 079. The password (at least 8 characters, with a letter and a number) is checked by the
  screen and by Supabase Auth (Step 3).
- A client with no usable package (none, used up or expired) can **buy** one on Client Home: 4 sessions
  (45 JOD) or 8 sessions (85 JOD). The prices are shown only; no payment record is created. The database
  (`buy_package`) allows only Clients, only 4 or 8, and refuses if a usable package already exists. The
  package ends 2 months after the purchase date (FR-15).
- A trainer's Home lists **past sessions not ended yet** (Booked sessions from before today). He can still
  end them; `end_session` has no time limit after the start.
- Booked times cannot be deleted. Only `book_session` can set `is_booked`.
- All times are shown in Amman time.

---

## Screens and the report table

| Screen | Role | FR IDs | DFD process | FSM state(s) it changes |
|---|---|---|---|---|
| Welcome | All | – (NFR-04, NFR-05) | – | – |
| Sign up (with consent box) | New user → Client | – (NFR-03) | – | – |
| Log in | All | – | – | – |
| Account settings (correct name and phone, language switch) | All | FR-18 (NFR-04) | – | – |
| Log out (in Account settings) | All | – | – | – |
| Client Home (Buy a package) | Client | FR-05, FR-15 | 3.0 Track package sessions | – |
| Choose trainer and day | Client, Secretary | FR-01, FR-02, FR-12 | 1.0 Book session | – |
| Available times | Client, Secretary | FR-01, FR-02, FR-03, FR-12 | 1.0 Book session | (new) → Booked |
| Booking confirmation | Client, Secretary | FR-02, FR-12 | 1.0 Book session | – (shows Booked) |
| My sessions (Cancel) | Client | FR-13, FR-14, FR-09 | 2.0 Handle cancellations and reminders; 3.0 Track package sessions; 4.0 Record payments (unpaid payment, FR-14) | Booked → Cancelled; Booked → Late Cancelled |
| Notifications (Client) | Client | FR-10, FR-11 | 2.0 Handle cancellations and reminders | – |
| Trainer Home (today's sessions, past sessions not ended yet) | Trainer | FR-06 (NFR-02) | 1.0 Book session (reads) | – |
| My available times | Trainer | FR-04, FR-03 | 1.0 Book session | – |
| Session details (End session) | Trainer | FR-06 | 3.0 Track package sessions | Booked → Ended |
| Record payment form | Trainer | FR-07 | 4.0 Record payments | – |
| Notifications (cancellations) | Trainer | FR-09 | 2.0 Handle cancellations and reminders | – |
| Secretary Home | Secretary | FR-12 | 1.0 Book session | – |
| Book for a client (choose the client) | Secretary | FR-12 | 1.0 Book session | – (then the booking flow above) |
| Manager Dashboard | Manager | FR-08, FR-15 (summary) | 3.0 Track package sessions; 4.0 Record payments | – |
| Sessions without payment | Manager | FR-08 | 4.0 Record payments | – |
| Users and roles | Manager | FR-19 (Users data store rule) | – | – |
| Packages (expired shown) | Manager | FR-15 | 3.0 Track package sessions | – |
| Payments list | Manager | FR-07, FR-14 | 4.0 Record payments | – |
| All bookings | Manager | FR-21 | 1.0 Book session (reads); 4.0 Record payments (reads) | – |

---

## A 5-minute demo script

1. **Client** (`sara@fitpro-demo.com`): Home shows *5 / 8* sessions. Go to **Book** → Ahmad → the next Sunday
   (green dot) → *Show available times*. Only 4 PM and 6 PM appear. Book 4 PM and see the confirmation.
2. Choose a day with no dot → *"No available times on this day"*.
3. **My sessions** → cancel the Sunday 5 PM session → *Cancelled*, with nothing deducted.
4. **Trainer** (`ahmad@fitpro-demo.com`): **Notifications** shows Sara's cancellation. **Home** → today's session
   → **End session** → the package goes 5 → 4 → **Record payment** (CliQ).
5. **Secretary**: **Book for a client** → Omar → Sunday 6 PM → booked by *Secretary*.
6. **Manager**: **Unpaid** shows Omar's ended session. **Packages** shows Omar's expired package.
   **Users** lets you change a role.
7. Press the gear icon → **العربية** to see the right-to-left Arabic layout.

---

## Project structure

```
supabase/setup.sql          the whole database: tables, rules, functions, sample data
supabase/tests/             automated database tests (for developers)
src/App.jsx                 list of screens and which role may open each one
src/lib/                    Supabase connection, log-in, translations (en/ar), date formats
src/components/ui.jsx       shared parts: top bar, bottom menu, cards, badges
src/screens/shared|client|trainer|secretary|manager/   one file per screen
```

### For developers: database tests

`supabase/tests/test.sql` (119 checks) checks the ERD rules (`time_id` required and unique, no `payments.client_id`), sign-up validation, `buy_package`, freed times after a cancel, the security rules (NFR-02, NFR-03), every FSM transition, booking, FR-03,
FR-04 and FR-06 to FR-15 against a **local** PostgreSQL. It must never run on the real Supabase project.

```bash
createdb fitpro && psql -d fitpro -f supabase/tests/local_auth_stub.sql -f supabase/setup.sql -f supabase/tests/test.sql
```

The last line it prints should be `ALL TESTS PASSED`.
