# ClassRescue — AI-Powered Intelligent Timetable Rescue System

ClassRescue helps college timetable coordinators automatically resolve unexpected timetable disruptions using natural-language understanding (GLM API from Z.ai), a deterministic 3-way clash validation engine, atomic Supabase PostgreSQL updates, and instant student announcement generation.

## Architecture

- **Frontend:** React, TypeScript, Tailwind CSS v4, Lucide Icons (following the ClassRescue Stitch Design System)
- **Backend:** Vercel Serverless Functions (`api/parse-disruption.ts`, `api/apply-change.ts`)
- **AI:** GLM API (`ZAI_API_KEY` kept strictly server-side)
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS), and atomic `apply_schedule_change` RPC

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   ZAI_API_KEY=your-zai-glm-api-key
   ZAI_BASE_URL=https://open.bigmodel.cn/api/paas/v4
   ZAI_MODEL=glm-4-flash
   ```
   > **Note:** If Supabase or GLM credentials are not yet configured, ClassRescue runs in a clearly labeled **Demo Mode** using the official hackathon sample data so you can test the UI and deterministic scheduling engine immediately.

3. **Run the deterministic scheduling engine tests:**
   ```bash
   npm run test:engine
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

## Supabase Setup

1. Create a new Supabase project.
2. Open the **SQL Editor** and run `supabase/migrations/001_initial_schema.sql` to create all 6 tables (`profiles`, `teachers`, `rooms`, `timetable`, `disruptions`, `schedule_changes`), RLS policies, and the `apply_schedule_change` RPC.
3. Run `supabase/seed.sql` in the SQL Editor to load the official hackathon sample timetable and resource availability.

## Vercel Deployment

1. Push this repository to GitHub.
2. Import the project into Vercel.
3. Add all environment variables from `.env.example` in Vercel Project Settings -> Environment Variables.
4. Deploy. `vercel.json` routes `/api/*` to the serverless functions and all other routes to the React SPA.
