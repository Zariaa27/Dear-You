# Our Space — Private Couple's PWA

A private, mobile-first Progressive Web App built as a digital reply to a handwritten letter.

## Setup (5 Minutes)

1. **Install dependencies & run locally:**
   ```bash
   npm install
   cp .env.example .env.local
   npm run dev
   ```
   *(Without `.env.local` filled in, the app runs in **Demo Preview Mode** so you can test the stationery UI, gallery, and voice recorder immediately.)*

2. **Configure Supabase:**
   - Create a free project at [supabase.com](https://supabase.com).
   - Run `supabase/migrations/001_init.sql` in the Supabase SQL Editor.
   - Insert your two email addresses into `public.allowed_partners`:
     ```sql
     insert into public.allowed_partners (email, display_name)
     values ('you@example.com', 'Your Name'), ('her@example.com', 'Her Name');
     ```
   - Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_ALLOWED_EMAILS` to `.env.local`.

3. **Deploy & Add to Her iPhone Home Screen (Free, No Apple Developer Fee):**
   - Deploy to Vercel (`vercel --prod`), adding the same environment variables.
   - `vercel.json` automatically pings `/api/health` every 4 days so Supabase Free tier never pauses after 7 days of inactivity.
   - On her iPhone, open the deployed URL in **Safari**, tap **Share → Add to Home Screen**.
