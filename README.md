# [TRAINER NAME].fit

Personal fitness trainer website with a members-only area (diet tracking, progress photos, video library, plans) and an admin panel. Files (progress photos, meal photos, plan PDFs, training videos) are stored in **Google Drive**, streamed privately through a Supabase edge function.

## Stack

- React + Vite + TypeScript + Tailwind CSS (light theme, lime accent)
- Supabase: database, auth, edge functions
- Google Drive: file storage (private, permission-checked streaming)

## Setup

### 1. Google Cloud service account (one-time)

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and create a project (or pick an existing one).
2. Enable the **Google Drive API**: APIs & Services → Library → search "Google Drive API" → Enable.
3. Create the service account: APIs & Services → Credentials → Create Credentials → **Service account**. Give it any name (e.g. `trainer-app`) and skip the optional role/step screens.
4. Create a key: open the service account → Keys → Add Key → **Create new key** → JSON. A `.json` file downloads — this is the service account's private key. Keep it secret.
5. Create the Drive root folder: open [drive.google.com](https://drive.google.com) and create a folder (e.g. `Trainer App`). It will hold `Customers/` and `Videos/` automatically.
6. Share the root folder with the service account: right-click the folder → Share → add the service account's email (it ends with `@<project-id>.iam.gserviceaccount.com`, found in the downloaded JSON as `client_email`) with **Editor** access.

### 2. Supabase secrets

Set these two secrets (Supabase Dashboard → Edge Functions → Secrets, or the `supabase` CLI on your own machine):

- `GOOGLE_SERVICE_ACCOUNT_JSON` — the **entire contents** of the downloaded JSON key file, pasted as-is.
- `GOOGLE_DRIVE_ROOT_FOLDER_ID` — the ID of the root folder. In the folder's Drive URL `https://drive.google.com/drive/folders/<THIS_PART>`, copy that last part.

### 3. New Supabase project

1. Create the project, then put its URL and anon (publishable) key in `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Run every file in `supabase/migrations/` in filename order (SQL editor, or `supabase db push`).
3. Deploy the three edge functions: `create-customer`, `drive-upload`, `drive-file`.
4. Authentication → URL Configuration: set the Site URL to the website address and add `<site>/diet` to the redirect URLs.
5. Sign up on the website, confirm the email, then make that account the admin in the SQL editor:

   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
   ```

### 4. Run

```bash
npm install
```

```bash
npm run dev
```

## How storage works

- `drive-upload` (edge function): receives a file from the app, signs a service-account JWT, creates any missing Drive folders under the root, uploads the file, and returns the Drive **file ID** which is stored in the database.
  - Folder layout: `Root / Customers / "<customer name> - <customer id>" / Progress Photos | Meal Photos | Plans`, and `Root / Videos`.
- `drive-file` (edge function): streams a file after checking the logged-in user's permission (admins can read everything; customers only files inside their own folder). Files are never made public and never leave the app unauthenticated.
- The database stores only Drive file IDs — no Supabase Storage buckets are used for these files.

## Google Drive folder structure

```
Root folder (GOOGLE_DRIVE_ROOT_FOLDER_ID)
├── Customers/
│   └── Priya Sharma - 7c9e...uuid/
│       ├── Progress Photos/
│       ├── Meal Photos/
│       └── Plans/
└── Videos/
```

Folders are created automatically on first upload.
