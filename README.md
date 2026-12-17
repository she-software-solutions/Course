# She Learn — Online Course Platform by She Software Solutions

A professional online video-learning platform (in the spirit of Great Learning / Udemy) for **[She Software Solutions](https://www.shesoftwaresolutions.com)** — a women-led technology company from Tamil Nadu. It is built entirely with **Next.js 16** (frontend + backend), **PostgreSQL + Prisma**, **Auth.js** and **Razorpay**.

The brand styling (signature pink `#ff69b4`, deep plum neutrals, Cinzel + Geist typography, official logos) and the contact details come from the company website.

---

## Features

### Roles and access

| Role | Can access | Can do |
| --- | --- | --- |
| **Learner** | `/dashboard`, `/learn/*` | Enroll (free or paid), watch lessons, track progress, take quizzes, submit assignments, ask questions, review courses, earn certificates, apply for internships, register for events |
| **Tutor** | Learner areas + `/tutor/*` | Create and edit courses (sections, video lessons, quizzes, assignments), submit courses for review, grade submissions, answer Q&A, see students and revenue |
| **Admin** | Everything + `/admin/*` | Approve or reject courses, feature or unpublish them, manage users and roles, categories, payments, internships and applications, events and registrations, and contact messages |

Access is enforced in three layers:

1. The Next.js 16 `proxy` (formerly middleware) checks the role for each area.
2. Every page checks again with `requireUser`.
3. Every server action and API route checks again, including course ownership.

Deactivated users are signed out within a minute.

### Learner experience
- Course catalog with search, category, level, price filters and sorting
- Course pages with curriculum, preview video, instructor bio, ratings and reviews, and discount pricing
- A distraction-free **course player**: YouTube/Vimeo embeds, a curriculum sidebar with progress, mark-complete-and-continue, prev/next, and per-lesson **Q&A**
- **Quizzes** with auto-grading, pass marks, explanations and retakes
- **Assignments** submitted as a link or text, with mentor feedback and resubmission
- **Certificates** issued automatically once every lesson is done and every quiz is passed. Each has a printable/PDF layout, a public verification page (`/verify`) and an "Add to LinkedIn" button
- Dashboard with continue-learning cards, stats, purchases, internship applications and events

### Enrollment validity and refunds
- Every enrollment (free or paid) is valid for **1 year**. After that the player is locked; progress and certificates are kept, and the learner can renew by enrolling again. The validity period is `ENROLLMENT_VALIDITY_DAYS` in `src/lib/learning.ts`.
- **No refunds once enrolled.** The policy is shown next to the Buy button and on `/legal/refunds`. As required by RBI and consumer-protection rules, it still covers duplicate charges, failed transactions and courses that can't be delivered, and it names a grievance officer.

### Payments (Razorpay)
- Checkout with UPI, cards and netbanking (`/api/payments/order` → Razorpay Checkout → `/api/payments/verify` with HMAC signature verification)
- A webhook at `/api/webhooks/razorpay` enrolls the learner even if the browser closes mid-payment
- **Dev mode:** without Razorpay keys in a non-production build, checkout is simulated so the whole flow can be tested. In production, missing keys disable paid checkout.

---

### Email and password reset
- **Forgot password:** `/forgot-password` emails a single-use link that expires after 60 minutes (at most 5 requests per hour per account). The page gives the same answer whether or not the email has an account, so it can't be used to discover who is registered. Only a hash of each link's token is stored. Resetting or changing a password signs the account out on all other devices within a minute.
- **Emails sent automatically** (branded HTML with a plain-text version):

  | Who | When |
  | --- | --- |
  | Learner | Welcome after sign-up · enrollment confirmation with payment receipt · certificate earned · assignment graded or sent back · reply to their question · access ending in 7 days · password reset / password changed · internship application received and status updates · event registration with join link · contact-form auto-reply |
  | Tutor | New question on their course · course approved or changes requested · promoted to Tutor |
  | Admin | Course submitted for review · new internship application · contact-form message (reply-to set to the sender) |

- Email goes through **SMTP**, so any provider works: Google Workspace/Gmail, Zoho Mail, Hostinger, Brevo or Resend. Without SMTP settings, development prints each email in the terminal instead. **Admin → Overview** shows whether email is set up and can send a test email.
- The "access ending soon" reminder runs daily at 09:07 IST through Vercel Cron (`vercel.json` → `/api/cron/expiry-reminders`), protected by `CRON_SECRET`.

## Getting started

### Prerequisites
- Node.js 20.9+ (tested with Node 22)
- A PostgreSQL 14+ database: hosted on [Neon](https://neon.tech) (recommended) or [Supabase](https://supabase.com), or installed locally. See [Database](#database) below.

### Setup

```bash
npm install
cp .env.example .env                 # then fill in the values (see Database below)
npx prisma migrate deploy            # create tables
npm run db:seed                      # admin, categories, one demo course, internships
npm run dev                          # http://localhost:3000
```

### Database

Set `DATABASE_URL` in `.env` using one of these options.

**Option 1 (recommended): free hosted PostgreSQL on Neon**

1. Sign up at [neon.tech](https://neon.tech) and create a project. Pick the **Singapore** region, the closest to India.
2. On the project dashboard, click **Connect** and copy the connection string. Make sure it ends with `?sslmode=require`.
3. Paste it into `.env`:

   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
   ```

Tip: Neon [database branches](https://neon.tech/docs/introduction/branching) let you keep development data separate from production. Use a `dev` branch's connection string locally and the main branch's in production.

**Option 2: PostgreSQL installed on your computer**

1. Download and install PostgreSQL from [postgresql.org/download](https://www.postgresql.org/download/). The installer includes pgAdmin and asks you to set a password for the `postgres` user.
2. In pgAdmin, right-click **Databases → Create → Database…** and create a database named `she_courses`.
3. Put this in `.env`, replacing `YOUR_PASSWORD`:

   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/she_courses"
   ```

   If the password contains special characters such as `@`, `#`, `:`, `/` or `%`, URL-encode them (for example, `@` becomes `%40` and `#` becomes `%23`).

If you already use Docker, `docker compose up -d` starts a local database from the included `docker-compose.yml` instead (optional).

### Demo accounts (from the seed)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@shesoftwaresolutions.com` | `Admin@12345` |
| Tutor (owns the demo course) | `tutor@example.com` | `Tutor@12345` |
| Learner | `learner@example.com` | `Learner@12345` |

> **Before going live, change the admin password** under Profile & settings. For a production database, seed only the admin and categories with `SEED_DEMO=false npm run db:seed`.

### Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `AUTH_SECRET` | ✅ | Any long random string. Generate one with `openssl rand -base64 32`, or on Windows without openssl: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `AUTH_URL`, `NEXT_PUBLIC_APP_URL` | ✅ | The public URL of the site; used in certificate verification links and in every link and logo inside emails |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | optional | Enables "Continue with Google". Callback URL: `<APP_URL>/api/auth/callback/google` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | for paid courses | From Razorpay Dashboard → API Keys (start with `rzp_test_` keys) |
| `RAZORPAY_WEBHOOK_SECRET` | recommended | Dashboard → Webhooks → URL `<APP_URL>/api/webhooks/razorpay`, events `payment.captured`, `order.paid`, `payment.failed` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | for email | Your mail provider's SMTP settings. Examples are in `.env.example` |
| `EMAIL_FROM` | for email | Sender, e.g. `She Learn <no-reply@shesoftwaresolutions.com>`. Use an address on a domain your provider is allowed to send for |
| `ADMIN_NOTIFY_EMAIL` | optional | Inbox for admin notifications. Defaults to `contact@shesoftwaresolutions.com`; all admins are also notified |
| `CRON_SECRET` | for reminders | Any long random string. Vercel sends it automatically to the cron job |

---

## Deployment (recommended: Vercel + Neon)

1. Create a Postgres database on Neon or Supabase and copy its connection string.
2. Import this repository into Vercel and add the environment variables above.
3. Vercel automatically uses the `vercel-build` script, which runs `prisma generate`, then `prisma migrate deploy` (applies database migrations), then `next build`.
4. Seed the admin: `SEED_DEMO=false npm run db:seed`.
5. Configure the Razorpay webhook and the Google OAuth redirect URI with your domain.

Any Node host works too (`npm run build && npm start`): Render, Railway, AWS, or a VPS.

---

## Project structure

```
prisma/
  schema.prisma        data model (users/roles, courses, sections, lessons, quizzes,
                       assignments, enrollments, progress, payments, reviews, Q&A,
                       certificates, internships, events, contact messages)
  seed.ts              admin, categories, demo courses, internships and events
src/
  proxy.ts             role-based route protection
  app/
    (site)/            public pages: home, catalog, course, auth, internships, events, about, contact…
    dashboard/         learner area
    learn/[slug]/      course player (lessons, quizzes, assignments, Q&A)
    tutor/             tutor studio (course builder, quiz editor, submissions, Q&A inbox, students)
    admin/             admin console
    certificates/      printable and verifiable certificates
    actions/           server actions (auth, enroll, learning, tutor, admin, public, profile)
    api/               Auth.js, Razorpay order/verify, Razorpay webhook
  components/          UI primitives, layout, course, learning and dashboard components
  lib/                 db, auth, session guards, catalog/learning queries, Razorpay, utils
```

## Customisation notes
- **Brand:** colours live in `src/app/globals.css` (`--brand`, `--primary`, `--ink`). Company details are in `src/lib/site.ts`. Logos are in `public/brand/`.
- **Videos:** lessons use YouTube or Vimeo links (unlisted videos work). The demo course uses public freeCodeCamp videos as placeholders.
- **Demo content:** the seed adds one demo course owned by "Demo Tutor". Real tutors sign up, are promoted to Tutor by an admin under Users & roles, and publish their own courses. Unpublish the demo course from Admin → Courses when it's no longer needed.
- **Legal pages:** `/legal/terms`, `/legal/privacy` and `/legal/refunds` reflect the no-refund, 1-year-validity policy. Add the grievance officer's name, and have a lawyer review the pages before launch.
- **Testimonials** on the homepage are the public Google reviews shown on shesoftwaresolutions.com.
