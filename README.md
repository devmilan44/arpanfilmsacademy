# ARPAN FILMS ACADEMY: Website & Admin Studio

This repository holds the public website and the admin dashboard for ARPAN FILMS ACADEMY, a hands-on video editing academy. Both run as one Next.js app and share one MongoDB Atlas database.

**Stack:** Next.js 16 (App Router, Cache Components, Turbopack), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Lucide, MongoDB with Mongoose, Cloudinary, Cloudflare Turnstile and the WhatsApp Cloud API.

---

## Quick start

```bash
npm install
cp .env.example .env.local      # fill in the values (see below)
npm run seed                    # creates the first admin, the 2 courses and default settings
npm run dev                     # http://localhost:3000   ·   admin: /admin
```

Production:

```bash
npm run build && npm start
```

## Environment

All secrets are read on the server only. Only variables that start with `NEXT_PUBLIC_` reach the browser.

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | ✅ | MongoDB Atlas connection string |
| `AUTH_SECRET` | ✅ | ≥ 32 random characters. It signs admin sessions. |
| `NEXT_PUBLIC_SITE_URL` | ✅ | Public URL. Used for SEO, the sitemap and the review link. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | for seeding | The first admin account (`npm run seed`) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | ✅ for uploads | Review videos and photos, plus admin images |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | recommended | CAPTCHA on the inquiry and review forms |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_NOTIFY_TO` | optional | Inquiry alerts through the WhatsApp Cloud API |
| `WHATSAPP_TEMPLATE_NAME`, `WHATSAPP_TEMPLATE_LANG`, `WHATSAPP_API_VERSION` | optional | The approved template used for those alerts |

To reset the admin password, change `ADMIN_PASSWORD` and run `npm run seed -- --reset-password`.

### WhatsApp notes

- Meta only delivers business-initiated messages that use an **approved template**. Create one with five body variables: `{{1}}` name, `{{2}}` mobile, `{{3}}` course, `{{4}}` preferred time, `{{5}}` message. Then set `WHATSAPP_TEMPLATE_NAME`.
- If the API is not configured, or a send fails, the inquiry is still saved. The visitor also gets a **click-to-chat** button with their details prefilled, so they choose whether to send it. The inquiry form tells visitors how their details are used, they must tick a consent box, and `/privacy` explains the details.

---

## What's inside

### Public website

- **Hero:** shows the editable heading and description, the two courses, and two buttons: *Enquire Now* and *Watch Our Reels*. An optional background video or image can be set by the admin. Without one, a designed "editing timeline" vignette is shown.
- **Courses:** course cards are managed in the admin. Each card has an *Enquire Now* button that preselects its course. The full list is also at `/courses`.
- **Instagram reels carousel:** loaded from MongoDB in the order the admin sets. It supports swipe, arrow buttons and the keyboard. Tapping a reel opens Instagram's official embed, with an *Open on Instagram* fallback. Instagram gives no reliable thumbnails, so the admin can upload a cover for each reel. Without one, a branded placeholder is shown.
- **Student success stories:** only reviews that are **approved and have publishing consent** are shown. They appear as video testimonials, with a lazy-loading player in which only one video plays at a time, plus the student's skill journey and written feedback.
- **Why choose us**, a **final call to action**, a **footer** (with social links, contact details and address from the admin), and a floating WhatsApp button.
- **Inquiry popup:** opens once for first-time visitors (the delay and on/off switch are set in Settings). The form validates on the client and the server, shows a loading state, blocks double submits, and catches duplicates within 24 hours.
- **SEO:** metadata API, Open Graph image, `sitemap.xml`, `robots.txt`, JSON-LD (`EducationalOrganization` + `Course`) and semantic HTML. Public pages are prerendered and cached.

### Student review submission: `/submit-review`

There is **one common public link** and no accounts or tokens. Students fill in their details and skill levels, upload a video (up to 2 minutes) and an optional photo, and give consent.

1. The browser checks the file type and size, and reads the video duration, before uploading.
2. Files upload **directly to Cloudinary** with a short-lived signature from `/api/uploads/sign`. The API secret never reaches the browser, and the signature restricts the folder and allowed formats.
3. When the form is submitted, the server **re-checks each asset** through the Cloudinary Admin API (folder, format, size and duration). Invalid files are deleted. The review is then saved as **Pending**.
4. If the mobile number matches an existing student, the review is linked to that student automatically. Students never need a record for this to work.

### Admin Studio: `/admin`

| Section | Features |
|---|---|
| Dashboard | Six stat cards, a 14-day inquiries chart, inquiries by course, the status pipeline, latest inquiries, pending reviews, and the review link with a copy button |
| Inquiries | Search by name or mobile, filter by course and status, inline status changes (New, Contacted, Converted, Not Interested), a details view with notes, WhatsApp contact, delete, pagination |
| Student reviews | Tabs by status, a video preview, approve/reject, feature/unfeature, add and edit (with uploads), delete (removes the Cloudinary files too), drag-and-drop ordering of approved reviews |
| Students | Add, edit, delete and view profiles. Assign a course, manage status, copy or share the review link on WhatsApp, and see whether each student has submitted a review |
| Instagram reels | Add, edit and delete reels, set a title, description and cover, turn reels on or off, drag-and-drop ordering (works with mouse, touch and keyboard) |
| Courses | Add, edit, delete, show or hide, and reorder courses. Edit highlights, duration and image |
| Social links | Instagram, YouTube, Facebook, WhatsApp and up to 8 extra links |
| Website settings | Academy name, logo, hero text and media, contact details, address and map link, footer text, inquiry popup |

Saving in the admin updates the public site **immediately**, because each change invalidates the matching cache tag with `updateTag`.

---

## Security

- Admin passwords are hashed with **bcrypt (cost 12)**. Sessions are **HS256 JWTs** in an `httpOnly`, `SameSite=Lax` cookie that is `Secure` in production and lasts 7 days.
- `proxy.ts` redirects signed-out visitors away from `/admin/*`. Every admin page, server action and admin upload signature **also re-checks the session against the database**.
- **Login protection:** login attempts are rate-limited per IP and per email, and failed checks take the same time whether or not the email exists.
- **Public forms** have:
  - Zod validation on the server, with inputs cleaned and length-limited
  - Rate limits per IP (5 inquiries per 10 minutes, 3 reviews per hour, 12 upload signatures per hour)
  - A same-origin check
  - A honeypot field and a minimum fill time
  - Optional Turnstile CAPTCHA
  - Duplicate checks (the same mobile and course within 24 hours for inquiries, one pending review per mobile, and no video reused across reviews)
- **Uploads** use signed requests limited to one folder and a list of formats, then a server-side re-check of type, size and duration. Admin image URLs must belong to your own Cloudinary account.
- **Privacy:** raw IP addresses are never stored, only a salted hash. Mobile numbers are never sent to the public site.
- **Headers:** security headers (HSTS, `nosniff`, frame options, referrer and permissions policies) are set, and `/admin` is marked `noindex`.

> **Rate limiting on serverless:** the built-in limiter keeps its counts in memory. That is fine on one server (for example a VPS or Render). On Vercel or another serverless host, each instance keeps its own counters, so turn on Turnstile and consider moving `lib/rate-limit.ts` to Upstash Redis.

## Project structure

```
app/
  (site)/                 public pages: home, courses, submit-review, privacy
  admin/login             sign-in
  admin/(panel)/          dashboard, inquiries, reviews, students, reels, courses, social, settings
  api/inquiries           POST: public inquiry
  api/reviews             POST: public review submission
  api/uploads/sign        POST: Cloudinary upload signature
  sitemap.ts, robots.ts, opengraph-image.tsx
components/
  home/ forms/ layout/ admin/ ui/ icons/
hooks/                    useCloudinaryUpload, useFirstVisit
lib/
  actions/                admin server actions (auth, courses, reels, reviews, inquiries, students, settings)
  data/                   public.ts (cached reads), admin.ts (admin reads), mappers.ts
  auth.ts session.ts mongodb.ts cloudinary.ts whatsapp.ts captcha.ts rate-limit.ts validation.ts
models/                   Admin, Course, Inquiry, InstagramReel, Student, StudentReview, WebsiteSettings
proxy.ts                  admin route gate
scripts/seed.ts
```

### Data model

- `WebsiteSettings` is a single document (`key: "site"`) that holds the brand, hero, contact, social and popup settings.
- `Course` has a unique `slug` and an `order` field. Inquiries and reviews store a copy of the course title at the time they were made, so their history survives later edits.
- `StudentReview` holds the student's details and skill levels, plus the video and photo files with their metadata. It also stores the `status`, the `featured` flag, the `order`, and consent with a timestamp. A link to a `student` is optional.
- `Inquiry` stores the inquiry details, its status, notes, the consent timestamp, and whether the WhatsApp alert was delivered.
- The collections are indexed for the queries the app runs (status with order, created date, mobile, and course).

There is **no `ReviewSubmissionTokens` collection** on purpose. The brief requires one shared review link with no per-student tokens.

## Sample data

`npm run seed` creates the admin account, the two real courses and default settings. It **does not create reviews, inquiries, students or reels**, so the site never shows fake testimonials. Until real reviews are approved, the stories section shows a tasteful empty state with a "Share your story" link.

## Deployment checklist

1. Create a MongoDB Atlas cluster and allow your host's IP addresses.
2. Set every environment variable on the host. Set `NEXT_PUBLIC_SITE_URL` to the final domain.
3. Run `npm run seed` once against the production database.
4. In Cloudinary, under *Settings → Security*, consider turning on "Strict transformations".
5. Create the Turnstile widget for your domain and set its keys.
6. Optionally, set up the WhatsApp Cloud API and submit the inquiry template for approval.
