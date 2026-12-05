# PENNY — Personal Finance App

A responsive, dark-mode personal finance dashboard for PKR with a real Supabase database.

## Included

- Email/password sign-up and sign-in
- Private user accounts
- Income and expense transactions
- Categories and payment methods (Cash, Bank, Easypaisa, JazzCash, cards)
- Weekly and monthly budget limits
- Savings goal
- Spending-by-category dashboard and insights
- Edit/delete transactions
- CSV export
- Responsive desktop and mobile layouts
- Supabase Row Level Security policies

## 1. Create your database

1. Create a project at https://supabase.com/dashboard.
2. Open **SQL Editor** in your Supabase project.
3. Open `supabase/schema.sql` from this project, copy its full contents, and run it.
4. In **Project Settings → API**, copy the Project URL and anon/public key.

The SQL creates the tables, indexes, default preferences, and row-level security policies. Do not disable RLS.

## 2. Configure the app

Copy `.env.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Use the Supabase **anon/public** key only. Never put a `service_role` key in a browser app or commit secrets to Git.

## 3. Run locally

Requires Node.js 20.9+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

For a production build:

```bash
npm run build
npm start
```

## 4. Deploy

1. Push this folder to a private GitHub repository.
2. Import the repository into https://vercel.com.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to Vercel Environment Variables.
4. Deploy.
5. In Supabase → Authentication → URL Configuration, set the Site URL to your deployed Vercel URL and add that URL to Redirect URLs.

## Privacy and security

- Transaction and preference rows are scoped to `auth.uid()` with Row Level Security.
- Each user can read, insert, update and delete only their own records.
- Supabase handles authentication; passwords are not stored by this app.
- The app does not connect to bank accounts or automatically read SMS messages.
- Export your transactions regularly using the CSV export.

## Important

This is a deployable starter project, not an already-hosted live service. You must connect your own Supabase project and deploy it before it can store data permanently. No database credentials are included.
