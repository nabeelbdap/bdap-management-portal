# BDAP Management Portal

A responsive English-language portal for Blood Donors Across Pakistan, built with Next.js and Supabase.

## Modules in this starter
- Supabase email/password sign-in (accounts are created by an administrator in Supabase Auth)
- Dashboard totals and recent activity
- Welfare case registration (creates a beneficiary record and links it to the case)
- Donation register
- Volunteer directory
- Blood donor directory
- Blood requests
- Projects and campaigns
- Team roles remain managed in Supabase for this first milestone

## IMPORTANT: Existing BDAP database
This project is configured for the existing BDAP Supabase database with these 10 tables: `profiles`, `volunteers`, `blood_donors`, `blood_requests`, `beneficiaries`, `welfare_cases`, `projects`, `donations`, `expenses`, and `activity_logs`.

**Do not run an old schema file or create the tables again.** The database has already been created and the portal code uses its existing column names.

## Supabase environment variables
In Vercel Project Settings → Environment Variables, add:
- `NEXT_PUBLIC_SUPABASE_URL` = your Supabase Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase Publishable key (`sb_publishable_...`)

The publishable key is intended for browser use. Never use or expose a Supabase secret/service-role key in this app.

## Deploy using GitHub and Vercel
1. Upload all files and folders in this project to the root of your private GitHub repository.
2. In Vercel, choose Add New → Project and import `bdap-management-portal` from GitHub.
3. Add the two Supabase environment variables listed above before deploying.
4. Keep the framework preset as Next.js and click Deploy.

## Security and operational cautions
- Supabase Row Level Security must remain enabled. The existing database policies currently allow administrative/manager operations; confirm access for each intended role before inviting team members.
- Do not enter highly sensitive patient details, identity documents, bank account information, or medical records until access controls, privacy/retention practices, backups, and audit logging have been reviewed.
- This is an initial MVP, not a fully audited production system. Free hosting/database tiers have usage limits and provider terms can change.
