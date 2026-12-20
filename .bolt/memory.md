# Project memory

## Product intent & audience

- Personal fitness trainer marketing site (Vite + React + TS + Tailwind + react-router).
- Audience: prospective clients browsing services, videos, testimonials; booking/enquiring is the primary CTA.
- Single-trainer brand pattern: bracketed logo "[TRAINER NAME].fit" — name intentionally placeholder.
- Home page is the full landing experience: header nav, hero + stats, Services, Free preview videos, Testimonials, Before/After, Social, Contact, FAQ, footer.
- Non-home marketing pages (Services, Testimonials, Contact, Login routes) remain simple placeholders; real content lives on Home.
- Members-only area has functional tabs: **Videos** (gated video library) and **Plans** (personal diet/workout PDFs), plus progress photo / meal photo tracking (ProgressPage, PhotoCompare).
- Admin capabilities: manage videos + categories (Dashboard → Videos page), plan upload/delete, customer management.

## Brand personality & voice

- Energetic, direct, motivational: tagline "Train smarter. Eat right. See the change."
- ".fit" TLD as brand suffix in bracketed logo style.

## Visual design & UX direction

- Light theme palette (Tailwind tokens): `bg` #F5F6F0, `card` #FFFFFF, `ink` #141610, `muted` #5C6054. `lime` #C6F432 is for fills only, with `onlime` text; use `accent` #4A6B00 for lime-coloured text and borders.
- Typography: Space Grotesk (headings), Inter (body), via Google Fonts.
- Rounded cards (20px), pill buttons, floating hero stats card over/next to trainer photo.
- Section card patterns: icon+price service cards, YouTube embeds with category tags, star-rated testimonial cards plus wide video-testimonial card, Before/After image pairs with badges, social link cards, FAQ accordion.
- Customer area matches the light lime design: category tabs for the video library, video grid with thumbnails + durations, provider-aware player modal (YouTube/Vimeo/public Drive links, plus private Drive file streaming), empty state "No videos yet"; Plans page split into diet and workout sections.
- Mobile-first, fully responsive; hamburger menu on mobile.
- Header: logo + nav links + "Member Login" + "Book Free Consultation" CTAs.
- Footer: copyright, city, phone, email, YouTube + Instagram icons (lucide-react).
- Enquire buttons smooth-scroll to the contact section.

## Decisions, constraints & rationale

- All copy centralized in `src/content/siteContent.ts` (prices, YouTube IDs, testimonials, FAQs, social links, WhatsApp number) — keep new text there.
- Contact form is front-end only: shows a success message on submit, no backend. WhatsApp button uses a wa.me link built from content data.
- Transformation images and stats are placeholders pending real assets.
- Only react-router-dom beyond template defaults; lucide-react icons only; `@/` path alias per global instructions.
- Supabase for data + auth + edge functions:
  - `video_categories`, `videos`, `customer_categories`, `plans` tables with RLS (customers read only assigned categories / own plans; admins manage all).
  - File storage migrated from Supabase Storage to **Google Drive** via edge functions:
    - `drive-upload`: authenticates with a Google Cloud service account, auto-creates folder structure `Root / Customers / <customer name - id> / Progress Photos, Meal Photos, Plans` and `Root / Videos`, uploads file, returns Drive file ID which is saved in the DB.
    - `drive-file`: permission-checked streaming proxy (admins see all, customers only their own); files are never public. All image/video/PDF display URLs go through it.
  - Credentials live in Supabase secrets (`GOOGLE_SERVICE_ACCOUNT_JSON`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`) — never in code; **not yet set by the client** (uploads show a "not configured" message until then). Setup steps documented in README.md (service account creation, Drive API enablement, sharing root folder with the service account email).
  - Legacy files uploaded to Supabase Storage before the migration remain there; all new uploads go to Drive.
- Admin can add videos as external links (YouTube/Vimeo/Drive) or upload files directly to Drive; uploaded videos stream privately via `drive-file`; thumbnail logic avoids YouTube-thumb guessing for private Drive videos.
- `videoUtils` normalizes provider URLs including private Drive file IDs; dynamic imports in videos page kept static for consistency.
- Never store credentials, tokens, or keys in code or memory; auth/session handling isolated to the members area.

## Open questions & assumptions

- Real trainer name, city, phone, email, social URLs, prices, YouTube video IDs, and WhatsApp number not provided — placeholders in siteContent.ts await client input.
- Drive secrets (`GOOGLE_SERVICE_ACCOUNT_JSON`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`) pending client setup per README; uploads blocked until configured.
- Migration of pre-existing Supabase Storage files to Drive not yet handled — legacy files still served from Storage.
- Admin enquiries page and Excel/CSV exports (enquiries, customers) are built.
- Profiles are created by the `handle_new_user` trigger; the app never inserts them. In RLS policies use `public.is_admin()`; never query `profiles` from a `profiles` policy (infinite recursion).
- Member Login auth mechanism assumed to be Supabase auth for RLS and `drive-file` permission checks.
- Whether Home preview videos should later link into the gated library is undecided.
- Home page sections could later be split into routed pages; assumed Home is the canonical content surface for now.